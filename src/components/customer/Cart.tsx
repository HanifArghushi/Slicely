'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguageStore } from '@/store/languageStore'
import { useCartStore } from '@/store/cartStore'
import { CartItem } from './CartItem'
import { Button } from '@/components/ui'

interface CartProps {
  isOpen: boolean
  onClose: () => void
}

const translations = {
  fi: {
    cart: 'Ostoskori',
    empty: 'Ostoskorisi on tyhjä',
    subtotal: 'Välisumma',
    discount: 'Alennus',
    total: 'Yhteensä',
    checkout: 'Siirry kassalle',
    clear: 'Tyhjennä ostoskori',
  },
  en: {
    cart: 'Shopping Cart',
    empty: 'Your cart is empty',
    subtotal: 'Subtotal',
    discount: 'Discount',
    total: 'Total',
    checkout: 'Proceed to Checkout',
    clear: 'Clear cart',
  },
}

export function Cart({ isOpen, onClose }: CartProps) {
  const { language } = useLanguageStore()
  const t = translations[language]
  const { items, getSubtotal, getDiscountAmount, getTotal, isDiscountApplicable, activeDiscount, fetchActiveDiscount } = useCartStore()
  const router = useRouter()

  //we should fetch active discount on mount
  useEffect(() => {
    fetchActiveDiscount()
  }, [fetchActiveDiscount])

  // prevent body scroll when cart is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  // we can close the cart on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose])

  if (!isOpen) return null

  const subtotal = getSubtotal()
  const discountAmount = getDiscountAmount()
  const total = getTotal()
  const isEmpty = items.length === 0
  const discountApplicable = isDiscountApplicable()
  const discountName = activeDiscount ? (language === 'fi' ? activeDiscount.nameFi : activeDiscount.nameEn) : ''

  const handleCheckout = () => {
    onClose()
    router.push('/checkout')
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50"
        onClick={onClose}
      />
      
      {/* Slide out Panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            {language === 'fi' ? 'Ostoskori' : 'Shopping Cart'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-grow overflow-y-auto p-4">
          {isEmpty ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p className="text-gray-500">
                {language === 'fi' ? 'Ostoskorisi on tyhjä' : 'Your cart is empty'}
              </p>
            </div>
          ) : (
            <div>
              {items.map((item) => (
                <CartItem key={item.cartItemId} item={item} />
              ))}
            </div>
          )}
        </div>

        {/* Footer with Totals */}
        {!isEmpty && (
          <div className="border-t border-gray-200 p-4 space-y-4">
            {/* Subtotal */}
            <div className="flex justify-between text-base">
              <span className="text-gray-600">{t.subtotal}</span>
              <span className="text-gray-900">€{subtotal.toFixed(2)}</span>
            </div>

            {/*discount*/}
            {activeDiscount && discountApplicable && (
              <div className="flex justify-between text-base text-green-600">
                <span>{t.discount} ({discountName} -{activeDiscount.percentage}%)</span>
                <span>-€{discountAmount.toFixed(2)}</span>
              </div>
            )}
            
            {/*total*/}
            <div className="flex justify-between text-lg border-t pt-2">
              <span className="font-medium text-gray-700">{t.total}</span>
              <span className="font-bold text-gray-900">€{total.toFixed(2)}</span>
            </div>
            
            {/* Checkout Button */}
            <Button
              onClick={handleCheckout}
              variant="primary"
              size="lg"
              className="w-full"
            >
              {t.checkout}
            </Button>
          </div>
        )}
      </div>
    </>
  )
}
