'use client'

import Image from 'next/image'
import { MenuItemFromAPI } from '@/types/api'
import { useLanguageStore } from '@/store/languageStore'
import { getMenuItemImage } from '@/data/menuImages'

interface MenuCardProps {
  item: MenuItemFromAPI
  onClick: () => void
}

export function MenuCard({ item, onClick }: MenuCardProps) {
  const { language } = useLanguageStore()

  const name = language === 'fi' ? item.nameFi : item.nameEn
  const contents = language === 'fi' ? item.contentsFi : item.contentsEn
  
  // get image from code mapping (see src/data/menuImages.ts)
  const imageUrl = getMenuItemImage(item.itemId)

  // Check for quantity_options in specialLogic
  const quantityOptions = item.specialLogic?.quantity_options as { quantity: number; price: number }[] | undefined
  // Check for size_options in specialLogic (like Sharing Platter)
  const sizeOptions = item.specialLogic?.size_options as { id: string; price: number }[] | undefined

  // Get display price
  const getDisplayPrice = (): string => {
    // Handle quantity_options (like Buffalo Wings)
    if (quantityOptions && quantityOptions.length > 0) {
      const prices = quantityOptions.map(opt => opt.price)
      const minPrice = Math.min(...prices)
      return language === 'fi' 
        ? `alk. €${minPrice.toFixed(2)}`
        : `from €${minPrice.toFixed(2)}`
    }

    // Handle size_options (like Sharing Platter)
    if (sizeOptions && sizeOptions.length > 0) {
      const prices = sizeOptions.map(opt => opt.price)
      const minPrice = Math.min(...prices)
      return language === 'fi' 
        ? `alk. €${minPrice.toFixed(2)}`
        : `from €${minPrice.toFixed(2)}`
    }

    const prices = item.prices

    // Single fixed price
    if (prices.default !== undefined) {
      return `€${prices.default.toFixed(2)}`
    }
    
    // Multiple sizes (pizzas with normal/family, drinks with small/medium/large)
    const priceValues = Object.values(prices).filter((v): v is number => typeof v === 'number')
    
    if (priceValues.length > 1) {
      // Show lowest price with "from" prefix
      const minPrice = Math.min(...priceValues)
      return language === 'fi' 
        ? `alk. €${minPrice.toFixed(2)}`
        : `from €${minPrice.toFixed(2)}`
    }
    
    // Single size available
    if (priceValues.length === 1) {
      return `€${priceValues[0].toFixed(2)}`
    }
    
    return ''
  }

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden cursor-pointer hover:shadow-md hover:border-red-300 transition-all"
    >
      <div className="flex">
        {/* food image */}
        <div className="flex-shrink-0 w-24 h-24 sm:w-28 sm:h-28 bg-white relative">
          {imageUrl ? (
            <Image 
              src={imageUrl} 
              alt={name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 96px, 112px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>

        {/* content */}
        <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between min-w-0">
          <div>
            <h3 className="font-semibold text-gray-900 text-base leading-tight">{name}</h3>
            {contents && (
              <p className="text-gray-600 text-sm mt-1 line-clamp-2">{contents}</p>
            )}
          </div>
          
          <div className="flex items-end justify-end mt-2">
            <span className="text-base font-bold text-red-600 whitespace-nowrap">{getDisplayPrice()}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
