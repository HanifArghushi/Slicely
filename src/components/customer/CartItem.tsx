'use client'

import { useLanguageStore } from '@/store/languageStore'
import { useCartStore, CartItem as CartItemType } from '@/store/cartStore'

interface CartItemProps {
  item: CartItemType
}

export function CartItem({ item }: CartItemProps) {
  const { language } = useLanguageStore()
  const { updateQuantity, removeItem } = useCartStore()

  const name = language === 'fi' ? item.name.fi : item.name.en
  
  // Build description of selected options
  const getOptionsDescription = (): string[] => {
    const options: string[] = []
    
    if (item.size) {
      const sizeName = language === 'fi' ? item.size.name.fi : item.size.name.en
      options.push(sizeName)
    }
    
    if (item.quantityOption) {
      options.push(`${item.quantityOption.quantity} ${language === 'fi' ? 'kpl' : 'pcs'}`)
    }
    
    if (item.sizeSelection) {
      const sizeName = language === 'fi' ? item.sizeSelection.name.fi : item.sizeSelection.name.en
      options.push(sizeName)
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
      const sideName = language === 'fi' ? item.side.name.fi : item.side.name.en
      options.push(`+ ${sideName}`)
    }
    
    return options
  }

  const options = getOptionsDescription()

  // Check if we have toppings/spices to display as lists
  const hasSelectedToppings = item.selectedToppings && item.selectedToppings.length > 0
  const hasExtraToppings = item.extraToppings && item.extraToppings.length > 0
  const hasSpices = item.spices && item.spices.length > 0

  return (
    <div className="flex gap-3 py-4 border-b border-gray-100">
      <div className="flex-grow min-w-0">
        <h4 className="font-medium text-gray-900 truncate">{name}</h4>
        {options.length > 0 && (
          <p className="text-sm text-gray-500 mt-0.5">{options.join(' • ')}</p>
        )}
        
        {/* selected Toppings as horizontal list so it take less space */}
        {hasSelectedToppings && (
          <div className="mt-1">
            <span className="text-sm text-gray-600 font-medium">
              {language === 'fi' ? 'Täytteet: ' : 'Toppings: '}
            </span>
            <span className="text-sm text-gray-500">
              {item.selectedToppings!.map((topping, index) => (
                <span key={index}>
                  {index + 1}. {topping}{index < item.selectedToppings!.length - 1 ? ' · ' : ''}
                </span>
              ))}
            </span>
          </div>
        )}
        
        {/* extra Toppings as horizontal list as well */}
        {hasExtraToppings && (
          <div className="mt-1">
            <span className="text-sm text-gray-600 font-medium">
              {language === 'fi' ? 'Lisätäytteet: ' : 'Extra: '}
            </span>
            <span className="text-sm text-gray-500">
              {item.extraToppings!.map((topping, index) => (
                <span key={index}>
                  {index + 1}. {topping}{index < item.extraToppings!.length - 1 ? ' · ' : ''}
                </span>
              ))}
            </span>
          </div>
        )}
        
        {/* spices (free) */}
        {hasSpices && (
          <div className="mt-1">
            <p className="text-sm text-gray-600 font-medium">
              {language === 'fi' ? 'Mausteet:' : 'Spices:'}
            </p>
            <p className="text-sm text-gray-500 ml-1">
              {item.spices!.join(', ')}
            </p>
          </div>
        )}
        
        {item.specialInstructions && (
          <p className="text-sm text-gray-400 italic mt-1">&quot;{item.specialInstructions}&quot;</p>
        )}
        <p className="text-red-600 font-semibold mt-1">€{item.unitPrice.toFixed(2)}</p>
      </div>
      
      <div className="flex flex-col items-end gap-2">
        {/* Quantity Controls */}
        <div className="flex items-center border border-gray-200 rounded-lg">
          <button
            onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
            className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-l-lg"
            aria-label={language === 'fi' ? 'Vähennä' : 'Decrease'}
          >
            −
          </button>
          <span className="w-8 h-8 flex items-center justify-center text-sm font-medium border-x border-gray-200">{item.quantity}</span>
          <button
            onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
            className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-r-lg"
            aria-label={language === 'fi' ? 'Lisää' : 'Increase'}
          >
            +
          </button>
        </div>
        
        {/* Remove Button */}
        <button
          onClick={() => removeItem(item.cartItemId)}
          className="text-sm text-gray-400 hover:text-red-600"
        >
          {language === 'fi' ? 'Poista' : 'Remove'}
        </button>
      </div>
    </div>
  )
}
