'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguageStore } from '@/store/languageStore'
import { useCartStore } from '@/store/cartStore'
import { useActiveOrderStore } from '@/store/activeOrderStore'
import { Button } from '@/components/ui'
import { TriangleAlert } from "lucide-react"
import { PRE_ORDER_MAX_DAYS, formatRestaurantDate, restaurantDateOf } from "@/lib/time"

export default function CheckoutPage() {
  const { language } = useLanguageStore()
  const { items, getSubtotal, getDiscountAmount, getTotal, isDiscountApplicable, activeDiscount, clearCart, fetchActiveDiscount } = useCartStore()
  const { setActiveOrder } = useActiveOrderStore()
  const router = useRouter()
  
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [specialInstructions, setSpecialInstructions] = useState('')
  const [isPreOrder, setIsPreOrder] = useState(false)
  const [preOrderDate, setPreOrderDate] = useState('')
  const [preOrderTime, setPreOrderTime] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  // honeypot field, hidden from users, bots will fill it
  const [honeypot, setHoneypot] = useState('')

  // handle hydration
  useEffect(() => {
    setMounted(true)
    fetchActiveDiscount()
  }, [fetchActiveDiscount])

  // redirect if cart is empty (it should be done only after mounting, and not after order complete)
  useEffect(() => {
    if (mounted && items.length === 0 && !orderComplete) {
      router.push('/')
    }
  }, [mounted, items.length, router, orderComplete])

  const subtotal = getSubtotal()
  const discountAmount = getDiscountAmount()
  const total = getTotal()
  const discountApplicable = isDiscountApplicable()
  const discountName = activeDiscount ? (language === 'fi' ? activeDiscount.nameFi : activeDiscount.nameEn) : ''

  // pickup dates are restaurant dates (Europe/Helsinki), from today up to PRE_ORDER_MAX_DAYS ahead;
  // the order API checks the same limits
  const restaurantToday = restaurantDateOf()
  const minDate = formatRestaurantDate(restaurantToday)
  const maxDate = formatRestaurantDate(restaurantToday, PRE_ORDER_MAX_DAYS)
  
  // validate pre-order date/time
  const isPreOrderValid = !isPreOrder || (preOrderDate && preOrderTime)
  
  const isFormValid = customerName.trim().length >= 2 && customerPhone.trim().length >= 6 && 
    (customerEmail.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) &&
    isPreOrderValid

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isFormValid) return

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim() || null,
          customerPhone: customerPhone.trim(),
          items: items,
          subtotal,
          total,
          discountId: discountApplicable && activeDiscount ? activeDiscount.id : null,
          discountName: discountApplicable && activeDiscount ? discountName : null,
          discountPercent: discountApplicable && activeDiscount ? activeDiscount.percentage : null,
          discountAmount: discountApplicable ? discountAmount : null,
          specialInstructions: specialInstructions.trim() || null,
          isPreOrder,
          preOrderDateTime: isPreOrder ? `${preOrderDate}T${preOrderTime}` : null,
          language,
          website: honeypot, // honeypot field for bot detection
        }),
      })

      if (!response.ok) {
        // show the server's bilingual message when it sends one
        // (rate limit, unavailable item, prices changed)
        const data = await response.json().catch(() => null)
        const message = language === "fi" ? data?.errorFi : data?.error
        if (message) {
          throw new Error(message)
        }
        throw new Error('Failed to create order')
      }

      const order = await response.json()
      setOrderComplete(true)
      setActiveOrder(order.id, order.orderNumber)
      clearCart()
      router.push(`/confirmation/${order.id}`)
    } catch (err) {
      // Show specific error message if available (for example, rate limit)
      if (err instanceof Error && err.message !== 'Failed to create order') {
        setError(err.message)
      } else {
        setError(language === 'fi' 
          ? 'Tilauksen lähettäminen epäonnistui. Yritä uudelleen.' 
          : 'Failed to submit order. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // show loading or nothing while checking cart
  if (!mounted || items.length === 0) {
    return null
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4">
        {language === 'fi' ? 'Kassa' : 'Checkout'}
      </h1>

      <div className="grid lg:grid-cols-5 gap-4 sm:gap-6">
        {/* Left Column, Order Summary (it has been set to 2/5 width on large screens) */}
        <div className="lg:col-span-2">
          <div className="bg-gray-50 rounded-lg p-4 sticky top-4">
            <h2 className="font-semibold text-gray-900 mb-3 text-sm uppercase tracking-wide">
              {language === 'fi' ? 'Tilauksesi' : 'Your Order'}
            </h2>
            <div className="space-y-3 max-h-[50vh] overflow-y-auto">
              {items.map((item) => {
                const name = language === 'fi' ? item.name.fi : item.name.en
                
                // build options description
                const options: string[] = []
                if (item.size) {
                  options.push(language === 'fi' ? item.size.name.fi : item.size.name.en)
                }
                if (item.quantityOption) {
                  options.push(`${item.quantityOption.quantity} ${language === 'fi' ? 'kpl' : 'pcs'}`)
                }
                if (item.sizeSelection) {
                  options.push(language === 'fi' ? item.sizeSelection.name.fi : item.sizeSelection.name.en)
                }
                if (item.glutenFree) {
                  options.push(language === 'fi' ? 'Gluteeniton' : 'Gluten-free')
                }
                if (item.extraMeat) {
                  options.push(language === 'fi' ? 'Extra liha' : 'Extra meat')
                }
                if (item.isMeal && item.mealDrink) {
                  options.push(`${language === 'fi' ? 'Ateria' : 'Meal'}: ${item.mealDrink} (0.33L)`)
                }
                if (item.side) {
                  options.push(`+ ${language === 'fi' ? item.side.name.fi : item.side.name.en}`)
                }
                
                const hasSelectedToppings = item.selectedToppings && item.selectedToppings.length > 0
                const hasExtraToppings = item.extraToppings && item.extraToppings.length > 0
                const hasSpices = item.spices && item.spices.length > 0
                
                return (
                  <div key={item.cartItemId} className="border-b border-gray-200 pb-2 last:border-b-0 last:pb-0">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-900 font-medium">
                        {item.quantity}x {name}
                      </span>
                      <span className="text-gray-900 font-medium">
                        €{item.totalPrice.toFixed(2)}
                      </span>
                    </div>
                    
                    {options.length > 0 && (
                      <p className="text-xs text-gray-500 mt-0.5">{options.join(' • ')}</p>
                    )}
                    
                    {hasSelectedToppings && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.selectedToppings!.map((t, i) => `${i + 1}. ${t}`).join(' · ')}
                      </p>
                    )}
                    
                    {hasExtraToppings && (
                      <p className="text-xs text-green-600 mt-0.5">
                        + {item.extraToppings!.join(', ')}
                      </p>
                    )}
                    
                    {hasSpices && (
                      <p className="text-xs text-orange-600 mt-0.5">
                         {item.spices!.join(', ')}
                      </p>
                    )}
                    
                    {item.specialInstructions && (
                      <p className="text-xs text-gray-400 italic mt-0.5">&quot;{item.specialInstructions}&quot;</p>
                    )}
                  </div>
                )
              })}
            </div>
            
            {/*totals*/}
            <div className="border-t border-gray-300 mt-3 pt-3 space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>{language === 'fi' ? 'Välisumma' : 'Subtotal'}</span>
                <span>€{subtotal.toFixed(2)}</span>
              </div>
              
              {activeDiscount && discountApplicable && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>{language === 'fi' ? 'Alennus' : 'Discount'} ({discountName} -{activeDiscount.percentage}%)</span>
                  <span>-€{discountAmount.toFixed(2)}</span>
                </div>
              )}
              
              <div className="flex justify-between items-center pt-1">
                <span className="font-semibold text-gray-900">
                  {language === 'fi' ? 'Yhteensä' : 'Total'}
                </span>
                <span className="font-bold text-xl text-red-600">
                  €{total.toFixed(2)}
                </span>
              </div>
            </div>
            
            {/* Payment Notice - compact */}
            <p className="text-xs text-gray-500 mt-2 text-center">
              {language === 'fi' ? 'Maksu noudettaessa' : 'Pay at pickup'}
            </p>
          </div>
        </div>

        {/* Right Column, Customer Form (it has been set to 3/5 width on large screens) */}
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* honeypot field, hidden from users, bots will fill it */}
            <div className="absolute -left-[9999px]" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input
                type="text"
                id="website"
                name="website"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>
            
            {/* Demo notice: visitors must not enter real personal data */}
            <div
              role="note"
              className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
            >
              <TriangleAlert className="w-5 h-5 flex-shrink-0 text-amber-600" aria-hidden="true" />
              <p>
                {language === "fi"
                  ? "Tämä on demo. Älä syötä oikeita henkilötietoja. Kaikki tiedot poistetaan päivittäin."
                  : "This is a demo. Do not enter real personal details. All data is deleted daily."}
              </p>
            </div>

            {/* Contact Info Section */}
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h2 className="font-semibold text-gray-900 mb-3 text-sm uppercase tracking-wide">
                {language === 'fi' ? 'Yhteystiedot' : 'Contact'}
              </h2>
              
              <div className="grid sm:grid-cols-2 gap-3">
                {/* name */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    {language === 'fi' ? 'Nimi' : 'Name'} *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={language === 'fi' ? 'Nimesi' : 'Your name'}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    required
                    minLength={2}
                  />
                </div>
                
                {/* phone */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    {language === 'fi' ? 'Puhelin' : 'Phone'} *
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="040 123 4567"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    required
                    minLength={6}
                  />
                </div>
              </div>
              
              {/* Email, full width */}
              <div className="mt-3">
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {language === 'fi' ? 'Sähköposti' : 'Email'}
                  <span className="text-gray-400 font-normal ml-1">
                    ({language === 'fi' ? 'valinnainen' : 'optional'})
                  </span>
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder={language === 'fi' ? 'esimerkki@email.com' : 'example@email.com'}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              {/* Special Instructions, compact */}
              <div className="mt-3">
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {language === 'fi' ? 'Lisätiedot' : 'Notes'}
                  <span className="text-gray-400 font-normal ml-1">
                    ({language === 'fi' ? 'valinnainen' : 'optional'})
                  </span>
                </label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder={language === 'fi' 
                    ? 'Allergiat, erityistoiveet...' 
                    : 'Allergies, special requests...'}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                  rows={2}
                  maxLength={500}
                />
              </div>
            </div>

            {/* Pickup time section: stacked two-button picker.
                Replaces the older checkbox UI which customers mistook for a
                terms-of-service tick. Standard is the default; Schedule
                reveals the date/time pickers below. */}
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h2 className="font-semibold text-gray-900 mb-3 text-sm uppercase tracking-wide">
                {language === 'fi' ? 'Noutoaika' : 'Pickup'}
              </h2>

              <div className="space-y-2">
                {/* Standard (immediate) — selected by default */}
                <button
                  type="button"
                  onClick={() => {
                    setIsPreOrder(false)
                    setPreOrderDate('')
                    setPreOrderTime('')
                  }}
                  aria-pressed={!isPreOrder}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 transition-colors text-left ${
                    !isPreOrder
                      ? 'bg-red-50 border-red-500'
                      : 'bg-white border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <svg
                    className={`w-5 h-5 flex-shrink-0 ${!isPreOrder ? 'text-red-500' : 'text-gray-400'}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="flex-1">
                    <div className={`text-sm font-semibold ${!isPreOrder ? 'text-red-700' : 'text-gray-700'}`}>
                      {language === 'fi' ? 'Normaali' : 'Standard'}
                    </div>
                    <div className={`text-xs ${!isPreOrder ? 'text-red-600' : 'text-gray-500'}`}>
                      {language === 'fi' ? 'Nouto heti' : 'Pick up now'}
                    </div>
                  </div>
                  {!isPreOrder && (
                    <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>

                {/* Schedule (pre-order) */}
                <button
                  type="button"
                  onClick={() => setIsPreOrder(true)}
                  aria-pressed={isPreOrder}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 transition-colors text-left ${
                    isPreOrder
                      ? 'bg-indigo-50 border-indigo-500'
                      : 'bg-white border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <svg
                    className={`w-5 h-5 flex-shrink-0 ${isPreOrder ? 'text-indigo-500' : 'text-gray-400'}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <div className="flex-1">
                    <div className={`text-sm font-semibold ${isPreOrder ? 'text-indigo-700' : 'text-gray-700'}`}>
                      {language === 'fi' ? 'Ajasta' : 'Schedule'}
                    </div>
                    <div className={`text-xs ${isPreOrder ? 'text-indigo-600' : 'text-gray-500'}`}>
                      {language === 'fi' ? 'Myöhemmäksi' : 'For later'}
                    </div>
                  </div>
                  {isPreOrder && (
                    <svg className="w-5 h-5 text-indigo-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Pre-order date/time pickers appear only when Schedule is selected */}
              {isPreOrder && (
                <div className="mt-3 flex flex-col xs:flex-row gap-2">
                  <input
                    type="date"
                    value={preOrderDate}
                    onChange={(e) => setPreOrderDate(e.target.value)}
                    min={minDate}
                    max={maxDate}
                    className="flex-1 px-2 py-1.5 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white"
                    required={isPreOrder}
                  />
                  <input
                    type="time"
                    value={preOrderTime}
                    onChange={(e) => setPreOrderTime(e.target.value)}
                    min="11:00"
                    max="21:00"
                    className="w-28 px-2 py-1.5 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white"
                    required={isPreOrder}
                  />
                </div>
              )}
            </div>

            {/* error message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* pre-order summary, only show if complete */}
            {isPreOrder && preOrderDate && preOrderTime && (
              <div className="bg-indigo-100 text-indigo-800 px-3 py-2 rounded-lg text-sm flex items-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>
                  {language === 'fi' ? 'Nouto' : 'Pickup'}: {new Date(`${preOrderDate}T${preOrderTime}`).toLocaleDateString(language === 'fi' ? 'fi-FI' : 'en-GB', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })} {language === 'fi' ? 'klo' : 'at'} {preOrderTime}
                </span>
              </div>
            )}

            {/* submit button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={!isFormValid || isSubmitting}
            >
              {isSubmitting 
                ? (language === 'fi' ? 'Lähetetään...' : 'Submitting...') 
                : (language === 'fi' ? 'Lähetä tilaus' : 'Place Order')}
            </Button>

            {/* back link */}
            <button
              type="button"
              onClick={() => router.back()}
              className="w-full text-center text-gray-500 hover:text-gray-700 text-sm"
            >
              {language === 'fi' ? '← Takaisin' : '← Back'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
