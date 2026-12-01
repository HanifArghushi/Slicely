'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useActiveOrderStore } from '@/store/activeOrderStore'
import { useLanguageStore } from '@/store/languageStore'

interface OrderStatus {
  status: string
  orderNumber: number
}

const statusLabels = {
  PENDING: { fi: 'Odottaa vahvistusta', en: 'Waiting for confirmation' },
  ACCEPTED: { fi: 'Valmistellaan', en: 'Preparing' },
  READY: { fi: 'Valmis noudettavaksi!', en: 'Ready for pickup!' },
}

const statusColors = {
  PENDING: 'bg-yellow-500',
  ACCEPTED: 'bg-blue-500',
  READY: 'bg-green-500 animate-pulse',
}

export function ActiveOrderBanner() {
  const { language } = useLanguageStore()
  const { orderId, orderNumber: _orderNumber, clearActiveOrder } = useActiveOrderStore()
  const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null)
  const [mounted, setMounted] = useState(false)

  /* eslint-disable react-hooks/set-state-in-effect -- SSR hydration pattern */
  useEffect(() => {
    setMounted(true)
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  // fetch order status and check if still active 
  useEffect(() => {
    if (!orderId) return

    const checkOrder = async () => {
      // don't poll if tab is not visible (this saves database requests when phone in pocket)
      if (document.hidden) return
      
      try {
        const response = await fetch(`/api/orders/${orderId}?fields=slim`)
        if (!response.ok) {
          // order not found, clear it
          clearActiveOrder()
          return
        }
        
        const order = await response.json()
        
        // also if order is completed, rejected, or cancelled, clear it
        if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(order.status)) {
          clearActiveOrder()
          return
        }
        
        setOrderStatus({
          status: order.status,
          orderNumber: order.orderNumber,
        })
      } catch {
        // error fetching, don't clear yet (might be network issue)
      }
    }

    checkOrder()
    
    // poll every 60 seconds (reduced from 30 to save database reads)
    // only polls when tab is visible so if the customer is on another tab or has phone in pocket, it won't poll
    const interval = setInterval(checkOrder, 60000)
    
    // also check when tab becomes visible again
    const handleVisibility = () => {
      if (!document.hidden) checkOrder()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [orderId, clearActiveOrder])

  // don't render until mounted (hydration)
  if (!mounted || !orderId || !orderStatus) return null

  const statusLabel = statusLabels[orderStatus.status as keyof typeof statusLabels]
  const statusColor = statusColors[orderStatus.status as keyof typeof statusColors] || 'bg-gray-500'

  return (
    <Link
      href={`/confirmation/${orderId}`}
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 bg-white rounded-lg shadow-lg border border-gray-200 p-4 z-40 hover:shadow-xl transition-shadow"
    >
      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${statusColor}`} />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 text-sm">
            {language === 'fi' ? 'Tilauksesi' : 'Your Order'} #{orderStatus.orderNumber}
          </p>
          <p className="text-xs text-gray-600">
            {statusLabel ? (language === 'fi' ? statusLabel.fi : statusLabel.en) : orderStatus.status}
          </p>
        </div>
        <div className="text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </Link>
  )
}
