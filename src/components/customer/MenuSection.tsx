'use client'

import { CategoryFromAPI, MenuItemFromAPI } from '@/types/api'
import { MenuCard } from './MenuCard'
import { useLanguageStore } from '@/store/languageStore'

interface MenuSectionProps {
  category: CategoryFromAPI
  onItemClick: (item: MenuItemFromAPI, category: CategoryFromAPI) => void
}

export function MenuSection({ category, onItemClick }: MenuSectionProps) {
  const { language } = useLanguageStore()
  const name = language === 'fi' ? category.nameFi : category.nameEn
  
  // Get base_contents if available (e.g., for burgers category)
  const baseContentsText = category.baseContents 
    ? (language === 'fi' ? category.baseContents.fi : category.baseContents.en) 
    : null

  return (
    <section id={category.categoryId} className="scroll-mt-28">
      <h2 className="text-xl font-bold text-gray-900 mb-2 pb-1 border-b border-gray-200">
        {name}
      </h2>
      {baseContentsText && (
        <p className="text-sm text-gray-600 italic mb-2 -mt-1">
          {baseContentsText}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {category.items.map((item) => (
          <MenuCard
            key={item.id}
            item={item}
            onClick={() => onItemClick(item, category)}
          />
        ))}
      </div>
    </section>
  )
}
