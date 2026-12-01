import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKitchenOrAdmin } from '@/lib/auth'
import { Prisma } from '@prisma/client'
import { statusesAllowedBefore } from '@/lib/order-status'
import { updateOrderSchema, validateRequest } from '@/lib/validations'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params
    const fields = request.nextUrl.searchParams.get('fields')

    // slim mode: only return fields needed for status checks (e.g. ActiveOrderBanner)
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      ...(fields === 'slim' && {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          prepTime: true,
          acceptedAt: true,
        },
      }),
    })

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(order)
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json(
      { error: 'Failed to fetch order' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    //check kitchen or admin authentication
    const auth = await requireKitchenOrAdmin();
    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const { orderId } = await params
    const body = await request.json()

    // validate request body with Zod
    const validation = validateRequest(updateOrderSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const { status, prepTime, rejectionReason } = validation.data

    // a standalone prep time change is "adjust time" on an order that is already in progress
    const target = status ?? (prepTime ? 'ACCEPTED' : undefined)
    if (!target) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
    }

    // moving an order into progress always needs a prep time (it drives the countdown)
    if (target === 'ACCEPTED' && !prepTime) {
      return NextResponse.json({ error: 'A preparation time is required' }, { status: 400 })
    }

    const updateData: Prisma.OrderUpdateManyMutationInput = { status: target }
    const now = new Date()
    switch (target) {
      case 'ACCEPTED':
        // also used for "adjust time": reset acceptedAt so "30 min" means 30 minutes from now,
        // matching how the kitchen staff mentally select a new time
        updateData.acceptedAt = now
        updateData.prepTime = prepTime
        break
      case 'READY':
        updateData.readyAt = now
        break
      case 'COMPLETED':
        updateData.completedAt = now
        break
      case 'REJECTED':
      case 'CANCELLED':
        // rejectedAt doubles as the "stopped at" timestamp for cancellations
        // to avoid a schema migration; rejectionReason is reused for both.
        updateData.rejectedAt = now
        if (rejectionReason) updateData.rejectionReason = rejectionReason
        break
    }

    // check and update in one statement: only orders whose current status allows the move are
    // changed, so two people clicking at once can't push an order through an invalid step
    const result = await prisma.order.updateMany({
      where: {
        id: orderId,
        status: { in: statusesAllowedBefore(target) },
        // only pre-orders are scheduled
        ...(target === 'SCHEDULED' ? { isPreOrder: true } : {}),
      },
      data: updateData,
    })

    if (result.count === 0) {
      const current = await prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true },
      })
      if (!current) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 })
      }
      return NextResponse.json(
        {
          error: `This order can't be changed from ${current.status} to ${target}. Refresh the board.`,
          errorFi: `Tilausta ei voi muuttaa tilasta ${current.status} tilaan ${target}. Päivitä näkymä.`,
          currentStatus: current.status,
        },
        { status: 409 }
      )
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } })
    return NextResponse.json(order)
  } catch (error) {
    console.error('Error updating order:', error)
    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    )
  }
}
