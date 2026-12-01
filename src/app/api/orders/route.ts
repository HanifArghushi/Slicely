import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createOrderSchema, validateRequest } from '@/lib/validations'
import { checkRateLimit, getClientIP, rateLimitMessages } from '@/lib/rate-limit'
import { requireKitchenOrAdmin } from '@/lib/auth'
import { PRE_ORDER_MAX_DAYS, parseDateOnly, parseRestaurantDateTime, restaurantDateOf, restaurantDayRange } from '@/lib/time'
import { priceOrder, PricingError } from "@/lib/pricing"

export async function POST(request: NextRequest) {
  try {
    //rate limiting check
    const clientIP = getClientIP(request)
    const rateLimit = checkRateLimit(clientIP)
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { 
          error: rateLimitMessages.en,
          errorFi: rateLimitMessages.fi,
          resetIn: rateLimit.resetIn 
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(rateLimit.resetIn),
          }
        }
      )
    }

    const body = await request.json()
    
    //validate request body with Zod
    const validation = validateRequest(createOrderSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      items,
      total: clientTotal,
      specialInstructions,
      isPreOrder,
      preOrderDateTime,
      language
    } = validation.data

    // pre-order pickup time: read as restaurant time (Europe/Helsinki), not the server's zone,
    // and only allowed from now until the end of the day 30 days ahead (same as the date picker)
    let preOrderAt: Date | null = null
    if (isPreOrder) {
      preOrderAt = preOrderDateTime ? parseRestaurantDateTime(preOrderDateTime) : null
      if (!preOrderAt) {
        return NextResponse.json(
          { error: 'Please choose a valid pickup date and time.', errorFi: 'Valitse kelvollinen noutopäivä ja -aika.' },
          { status: 400 }
        )
      }
      const today = restaurantDateOf()
      const latest = restaurantDayRange({ ...today, day: today.day + PRE_ORDER_MAX_DAYS }).end
      if (preOrderAt.getTime() < Date.now() - 60_000) {
        return NextResponse.json(
          { error: 'The pickup time has already passed. Please choose a later time.', errorFi: 'Noutoaika on jo mennyt. Valitse myöhempi aika.' },
          { status: 400 }
        )
      }
      if (preOrderAt >= latest) {
        return NextResponse.json(
          { error: `Pre-orders can be made at most ${PRE_ORDER_MAX_DAYS} days ahead.`, errorFi: `Ennakkotilauksen voi tehdä enintään ${PRE_ORDER_MAX_DAYS} päivää etukäteen.` },
          { status: 400 }
        )
      }
    }

    // recalculate every price on the server; the browser's prices are never saved
    let priced
    try {
      priced = await priceOrder(items, language)
    } catch (error) {
      if (error instanceof PricingError) {
        return NextResponse.json(
          { error: error.messageEn, errorFi: error.messageFi },
          { status: error.status }
        )
      }
      throw error
    }

    // if the customer saw a different total (e.g. a price changed while the cart was open),
    // don't place the order with a surprise amount; ask them to review the cart instead
    if (Math.abs(priced.total - clientTotal) > 0.01) {
      return NextResponse.json(
        {
          error: "Prices in your cart have changed. Please review your cart and try again.",
          errorFi: "Ostoskorin hinnat ovat muuttuneet. Tarkista ostoskori ja yritä uudelleen.",
        },
        { status: 409 }
      )
    }

    // Create order
    const order = await prisma.order.create({
      data: {
        customerName,
        customerEmail,
        customerPhone,
        items: priced.items,
        subtotal: priced.subtotal,
        total: priced.total,
        discountId: priced.discountId,
        discountName: priced.discountName,
        discountPercent: priced.discountPercent,
        discountAmount: priced.discountAmount,
        specialInstructions: specialInstructions || null,
        isPreOrder,
        preOrderDateTime: preOrderAt,
        language,
        status: 'PENDING',
      },
    })

    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    console.error('Error creating order:', error)
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // auth gate: listing all orders exposes customer PII (names, phones, items),
    // so only KITCHEN/ADMIN sessions may call this. Public order lookup still works
    // via GET /api/orders/[orderId] using the order UUID.
    const auth = await requireKitchenOrAdmin()
    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const preOrderOnly = searchParams.get('preOrderOnly') === 'true'
    const search = searchParams.get('search')
    const limit = searchParams.get('limit')

    // build where clause with optional filters
    type OrderStatus = 'PENDING' | 'ACCEPTED' | 'READY' | 'COMPLETED' | 'REJECTED' | 'SCHEDULED'
    type WhereClause = {
      status?: OrderStatus | { in: OrderStatus[] }
      createdAt?: { gte?: Date; lt?: Date }
      preOrderDateTime?: { not: null }
      orderNumber?: number
      customerName?: { contains: string; mode: 'insensitive' }
      OR?: Array<{ orderNumber?: number; customerName?: { contains: string; mode: 'insensitive' } }>
    }

    const where: WhereClause = {}

    if (status) {
      // support comma-separated statuses (e.g. status=PENDING,ACCEPTED,READY)
      const statuses = status.split(',') as OrderStatus[]
      if (statuses.length > 1) {
        where.status = { in: statuses }
      } else {
        where.status = statuses[0]
      }
    }

    // dates from the history filter are restaurant calendar days (Europe/Helsinki);
    // invalid dates are ignored
    const fromDay = dateFrom ? parseDateOnly(dateFrom) : null
    const toDay = dateTo ? parseDateOnly(dateTo) : null
    if (fromDay || toDay) {
      where.createdAt = {}
      if (fromDay) {
        where.createdAt.gte = restaurantDayRange(fromDay).start
      }
      if (toDay) {
        where.createdAt.lt = restaurantDayRange(toDay).end
      }
    }

    if (preOrderOnly) {
      where.preOrderDateTime = { not: null }
    }

    if (search) {
      // check if search is a number (order number search)
      const searchNum = parseInt(search, 10)
      if (!isNaN(searchNum)) {
        // search by order number OR customer name
        where.OR = [
          { orderNumber: searchNum },
          { customerName: { contains: search, mode: 'insensitive' } },
        ]
      } else {
        // search only by customer name
        where.customerName = { contains: search, mode: 'insensitive' }
      }
    }

    // clamp the limit query param: reject NaN/negatives (fall back to 100)
    // and cap at 200 to prevent huge queries that spike DB load and egress cost.
    const parsedLimit = parseInt(limit || '', 10)
    const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 200)
      : 100

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
    })

    return NextResponse.json(orders)
  } catch (error) {
    console.error('Error fetching orders:', error)
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    )
  }
}
