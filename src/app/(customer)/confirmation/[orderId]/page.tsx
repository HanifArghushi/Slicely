'use client'

import { useEffect, useRef, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguageStore } from '@/store/languageStore'
import { Button } from '@/components/ui'
import { Loading } from '@/components/ui'
import { useCountdown } from '@/hooks/useCountdown'
import { Phone } from 'lucide-react'
import { DEMO_CONTACT } from '@/lib/site'

interface Order {
  id: string
  orderNumber: number
  customerName: string
  customerEmail: string | null
  customerPhone: string
  items: CartItem[]
  subtotal: string
  total: string
  status: string
  prepTime: number | null
  isPreOrder: boolean
  preOrderDateTime: string | null
  specialInstructions: string | null
  createdAt: string
  acceptedAt: string | null
  readyAt: string | null
  rejectionReason: string | null
}


interface CartItem {
  cartItemId: string
  itemId: string
  name: { fi: string; en: string }
  quantity: number
  basePrice: number
  unitPrice: number
  totalPrice: number
  size?: { id: string; name: { fi: string; en: string } }
  quantityOption?: { quantity: number; price: number }
  sizeSelection?: { id: string; name: { fi: string; en: string }; price: number }
  glutenFree?: boolean
  extraMeat?: boolean
  selectedToppings?: string[]
  extraToppings?: string[]
  spices?: string[]
  isMeal?: boolean
  mealDrink?: string
  mealPriceAddition?: number
  side?: { id: string; name: { fi: string; en: string }; price: number }
  specialInstructions?: string  // per-item special instructions (for example: "no onions")
}

const statusLabels = {
  PENDING: { fi: 'Odottaa vahvistusta', en: 'Waiting for confirmation' },
  SCHEDULED: { fi: 'Vahvistettu - Odottaa noutoaikaa', en: 'Confirmed - Awaiting pickup time' },
  ACCEPTED: { fi: 'Vahvistettu - Valmistellaan', en: 'Confirmed - Preparing' },
  READY: { fi: 'Valmis noudettavaksi!', en: 'Ready for pickup!' },
  COMPLETED: { fi: 'Noudettu', en: 'Picked up' },
  REJECTED: { fi: 'Hylätty', en: 'Rejected' },
  CANCELLED: { fi: 'Peruutettu', en: 'Cancelled' },
}

const statusColors = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  SCHEDULED: 'bg-purple-100 text-purple-800',
  ACCEPTED: 'bg-blue-100 text-blue-800',
  READY: 'bg-green-100 text-green-800',
  COMPLETED: 'bg-gray-100 text-gray-800',
  REJECTED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-gray-100 text-gray-800',
}

export default function ConfirmationPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = use(params)
  const { language } = useLanguageStore()
  const router = useRouter()
  
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // fetch order and poll for updates
  // once the order reaches a final status it can't change again, so polling stops
  const isFinishedRef = useRef(false)

  useEffect(() => {
    const fetchOrder = async () => {
      if (isFinishedRef.current) return
      // don't poll if tab is not visible (this saves database reads)
      if (!isLoading && document.hidden) return
      
      try {
        const response = await fetch(`/api/orders/${orderId}`)
        if (!response.ok) {
          if (response.status === 404) {
            setError(language === 'fi' ? 'Tilausta ei löytynyt' : 'Order not found')
          } else {
            throw new Error('Failed to fetch order')
          }
          return
        }
        const data = await response.json()
        setOrder(data)
        if (["COMPLETED", "REJECTED", "CANCELLED"].includes(data.status)) {
          isFinishedRef.current = true
        }
      } catch {
        setError(language === 'fi' ? 'Virhe ladattaessa tilausta' : 'Error loading order')
      } finally {
        setIsLoading(false)
      }
    }

    fetchOrder()

    // poll every 60 seconds for status updates (only when tab visible)
    const interval = setInterval(fetchOrder, 60000)
    
    // also fetch when tab becomes visible again
    const handleVisibility = () => {
      if (!document.hidden) fetchOrder()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [orderId, language, isLoading])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loading size="lg" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => router.push('/')} variant="primary">
            {language === 'fi' ? 'Takaisin menuun' : 'Back to menu'}
          </Button>
        </div>
      </div>
    )
  }

  const statusLabel = statusLabels[order.status as keyof typeof statusLabels] || statusLabels.PENDING
  const statusColor = statusColors[order.status as keyof typeof statusColors] || statusColors.PENDING

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-6 sm:py-8">
      {/* success Header */}
      <div className="text-center mb-6 sm:mb-8">
        <div className="w-14 h-14 sm:w-16 sm:h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
          <svg className="w-7 h-7 sm:w-8 sm:h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
          {language === 'fi' ? 'Tilauksesi on vastaanotettu!' : 'Your order has been received!'}
        </h1>
        <p className="text-gray-600">
          {language === 'fi' ? 'Tilausnumero' : 'Order number'}: <span className="font-bold">#{order.orderNumber}</span>
        </p>
      </div>

      {/* status */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 mb-4 sm:mb-6">
        <h2 className="text-sm font-medium text-gray-500 mb-2">
          {language === 'fi' ? 'Tilauksen tila' : 'Order Status'}
        </h2>
        <div className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${statusColor}`}>
          {language === 'fi' ? statusLabel.fi : statusLabel.en}
        </div>

        {order.prepTime && order.status === 'ACCEPTED' && (
          <CountdownDisplay
            acceptedAt={order.acceptedAt}
            prepTime={order.prepTime}
            status={order.status}
            language={language}
          />
        )}

        {/* show the kitchen's reason for REJECTED or CANCELLED orders */}
        {(order.status === 'REJECTED' || order.status === 'CANCELLED') && order.rejectionReason && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-xs font-medium text-red-600 mb-1">
              {language === 'fi' ? 'Syy' : 'Reason'}
            </p>
            <p className="text-sm text-red-800">{order.rejectionReason}</p>
          </div>
        )}
      </div>

      {/* pre-order pickup time, prominent display */}
      {order.isPreOrder && order.preOrderDateTime && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 sm:p-6 mb-4 sm:mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-medium text-indigo-700">
                {language === 'fi' ? 'Ennakkotilaus - Nouto' : 'Pre-order - Pickup'}
              </h3>
              <p className="text-base sm:text-lg font-bold text-indigo-900">
                {new Date(order.preOrderDateTime).toLocaleDateString(language === 'fi' ? 'fi-FI' : 'en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}{' '}
                {language === 'fi' ? 'klo' : 'at'}{' '}
                {new Date(order.preOrderDateTime).toLocaleTimeString(language === 'fi' ? 'fi-FI' : 'en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* order details */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 mb-4 sm:mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">
          {language === 'fi' ? 'Tilauksen tiedot' : 'Order Details'}
        </h2>
        
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">{language === 'fi' ? 'Nimi' : 'Name'}</span>
            <span className="text-gray-900">{order.customerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">{language === 'fi' ? 'Puhelin' : 'Phone'}</span>
            <span className="text-gray-900">{order.customerPhone}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">{language === 'fi' ? 'Tilattu' : 'Ordered'}</span>
            <span className="text-gray-900">
              {new Date(order.createdAt).toLocaleTimeString(language === 'fi' ? 'fi-FI' : 'en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>

        <div className="border-t border-gray-100 my-4" />

        {/* items */}
        <div className="space-y-3">
          {order.items.map((item: CartItem, index: number) => {
            // Combine all toppings
            const allToppings = [
              ...(item.selectedToppings || []),
              ...(item.extraToppings || [])
            ]
            
            return (
              <div key={index} className="text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">
                    {item.quantity}x {language === 'fi' ? item.name.fi : item.name.en}
                  </span>
                  <span className="text-gray-900">€{Number(item.totalPrice).toFixed(2)}</span>
                </div>
                {/* item options */}
                {(item.size || item.sizeSelection || item.quantityOption || item.spices?.length || allToppings.length || item.mealDrink || item.glutenFree || item.extraMeat || item.side || item.specialInstructions) && (
                  <div className="text-xs text-gray-500 ml-4 mt-1 space-y-0.5">
                    {item.size && (
                      <p>{language === 'fi' ? item.size.name.fi : item.size.name.en}</p>
                    )}
                    {item.sizeSelection && (
                      <p>{language === 'fi' ? item.sizeSelection.name.fi : item.sizeSelection.name.en}</p>
                    )}
                    {item.quantityOption && (
                      <p>{item.quantityOption.quantity} {language === 'fi' ? 'kpl' : 'pcs'}</p>
                    )}
                    {item.glutenFree && (
                      <p>{language === 'fi' ? 'Gluteeniton' : 'Gluten-free'}</p>
                    )}
                    {item.extraMeat && (
                      <p>{language === 'fi' ? 'Tuplaliha' : 'Extra meat'}</p>
                    )}
                    {item.spices && item.spices.length > 0 && (
                      <p>{language === 'fi' ? 'Mausteet' : 'Spices'}: {item.spices.join(', ')}</p>
                    )}
                    {allToppings.length > 0 && (
                      <p>{language === 'fi' ? 'Täytteet' : 'Toppings'}: {allToppings.join(', ')}</p>
                    )}
                    {item.mealDrink && (
                      <p>{language === 'fi' ? 'Ateriajuoma' : 'Meal drink'}: {item.mealDrink}</p>
                    )}
                    {item.side && (
                      <p>{language === 'fi' ? 'Lisuke' : 'Side'}: {language === 'fi' ? item.side.name.fi : item.side.name.en}</p>
                    )}
                    {item.specialInstructions && (
                      <p className="italic text-gray-600">&quot;{item.specialInstructions}&quot;</p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* special instructions */}
        {order.specialInstructions && (
          <>
            <div className="border-t border-gray-100 my-4" />
            <div className="text-sm">
              <span className="text-gray-500">{language === 'fi' ? 'Lisätiedot' : 'Notes'}:</span>
              <p className="text-gray-700 mt-1">{order.specialInstructions}</p>
            </div>
          </>
        )}

        <div className="border-t border-gray-100 my-4" />

        <div className="flex justify-between font-semibold">
          <span>{language === 'fi' ? 'Yhteensä' : 'Total'}</span>
          <span className="text-red-600">€{Number(order.total).toFixed(2)}</span>
        </div>
      </div>

      {/* Payment Notice */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 text-center">
        <p className="text-yellow-800 text-sm">
          {language === 'fi' 
            ? 'Maksu tapahtuu noudettaessa ravintolassa' 
            : 'Payment is made at the restaurant during pickup'}
        </p>
      </div>

      {/* Location */}
      <div className="bg-gray-50 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 text-center">
        <p className="font-medium text-gray-900">Slicely</p>
        <p className="text-gray-600 text-sm">{DEMO_CONTACT.address}</p>
        <p className="text-gray-600 text-sm inline-flex items-center gap-1">
          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
          {DEMO_CONTACT.phoneDisplay}
        </p>
        <p className="text-gray-400 text-xs mt-1">
          {language === "fi"
            ? "Portfoliodemo, ei oikea ravintola."
            : "Portfolio demo, not a real restaurant."}
        </p>
      </div>

      {/* Back to Menu */}
      <Button
        onClick={() => router.push('/')}
        variant="secondary"
        size="lg"
        className="w-full"
      >
        {language === 'fi' ? 'Takaisin menuun' : 'Back to menu'}
      </Button>
    </div>
  )
}

function CountdownDisplay({ acceptedAt, prepTime, status, language }: {
  acceptedAt: string | null
  prepTime: number
  status: string
  language: string
}) {
  const countdown = useCountdown(acceptedAt, prepTime, status)

  if (!countdown.isActive) return null

  return (
    <div className="mt-3">
      <p className="text-sm text-gray-500 mb-1">
        {language === "fi" ? "Arvioitu valmistuminen" : "Estimated ready in"}
      </p>
      <div className={`text-2xl font-mono font-bold ${
        countdown.isOverdue ? "text-orange-600" : "text-blue-600"
      }`}>
        {countdown.isOverdue
          ? (language === "fi" ? "Pian valmis!" : "Almost ready!")
          : `${String(countdown.minutes).padStart(2, "0")}:${String(countdown.seconds).padStart(2, "0")}`
        }
      </div>
    </div>
  )
}
