'use client'

import { useRef, useEffect, useState, useMemo } from 'react'
import { CategoryFromAPI, MenuItemFromAPI } from '@/types/api'
import { useLanguageStore } from '@/store/languageStore'

interface CategoryNavProps {
  categories: CategoryFromAPI[]
  activeCategory: string | null
  onCategoryClick: (categoryId: string) => void
  onItemSelect?: (item: MenuItemFromAPI, category: CategoryFromAPI) => void
}

export function CategoryNav({ categories, activeCategory, onCategoryClick, onItemSelect }: CategoryNavProps) {
  const { language } = useLanguageStore()
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const searchContainerRef = useRef<HTMLDivElement>(null)
  
  //search state
  const [searchQuery, setSearchQuery] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)

  // auto scrolling to active category when it changes 
  useEffect(() => {
    if (activeCategory && scrollContainerRef.current) {
      const button = buttonRefs.current.get(activeCategory)
      if (button) {
        const container = scrollContainerRef.current
        const buttonLeft = button.offsetLeft
        const buttonWidth = button.offsetWidth
        const containerWidth = container.offsetWidth

        // calculating the center position
        const targetScroll = buttonLeft - (containerWidth / 2) + (buttonWidth / 2)

        // Smooth scroll to center the active button
        container.scrollTo({
          left: targetScroll,
          behavior: 'smooth'
        })
      }
    }
  }, [activeCategory])

  //derive search results using useMemo (no setState needed)
  const searchResults = useMemo(() => {
    if (searchQuery.trim().length < 2) {
      return []
    }

    const query = searchQuery.toLowerCase().trim()
    const matched: { item: MenuItemFromAPI; category: CategoryFromAPI }[] = []

    categories.forEach((category) => {
      category.items.forEach((item) => {
        if (
          item.nameFi.toLowerCase().includes(query) ||
          item.nameEn.toLowerCase().includes(query) ||
          item.contentsFi?.toLowerCase().includes(query) ||
          item.contentsEn?.toLowerCase().includes(query)
        ) {
          matched.push({ item, category })
        }
      })
    })

    return matched.slice(0, 6)
  }, [searchQuery, categories])

  // update searchOpen when results change
  /* eslint-disable react-hooks/set-state-in-effect -- Derived state syncing with user interaction override */
  useEffect(() => {
    setSearchOpen(searchResults.length > 0 || searchQuery.trim().length >= 2)
  }, [searchResults, searchQuery])
  /* eslint-enable react-hooks/set-state-in-effect */

  //close the search when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleSelectItem = (item: MenuItemFromAPI, category: CategoryFromAPI) => {
    if (onItemSelect) {
      onItemSelect(item, category)
    }
    setSearchQuery("")
    setSearchOpen(false)
  }

  return (
    <div className="sticky top-16 z-40 bg-white border-b border-gray-200 shadow-sm">
      <div className="px-2 sm:px-4">
        <div className="flex items-center gap-2 py-2">
          {/* categories, scrollable with fade */}
          <div className="flex-1 relative overflow-hidden">
            <div 
              ref={scrollContainerRef}
              className="overflow-x-auto scrollbar-hide"
            >
              <div className="flex space-x-2 pr-8">
                {categories.map((category) => {
                  const name = language === 'fi' ? category.nameFi : category.nameEn
                  return (
                    <button
                      key={category.id}
                      ref={(el) => {
                        if (el) {
                          buttonRefs.current.set(category.categoryId, el)
                        }
                      }}
                      onClick={() => onCategoryClick(category.categoryId)}
                      className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                        activeCategory === category.categoryId
                          ? 'bg-red-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {name}
                    </button>
                  )
                })}
              </div>
            </div>
            {/* fade gradient on right edge */}
            <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-white to-transparent pointer-events-none" />
          </div>

          {/* search, fixed at end */}
          <div ref={searchContainerRef} className="relative flex-shrink-0">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.trim().length >= 2 && setSearchOpen(true)}
                placeholder={language === "fi" ? "Etsi..." : "Search..."}
                className="w-32 sm:w-40 px-4 py-2 pl-9 bg-gray-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
              />
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(""); setSearchOpen(false) }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/*search results dropdown */}
            {searchOpen && (
              <div className="absolute top-full right-0 mt-1 w-64 bg-white rounded-lg shadow-lg border border-gray-100 overflow-hidden z-50 max-h-72 overflow-y-auto">
                {searchResults.length > 0 ? (
                  searchResults.map(({ item, category }) => {
                    const prices = Object.values(item.prices)
                    const displayPrice = prices.length > 0 ? Math.min(...prices) : null
                    
                    return (
                      <button
                        key={item.itemId}
                        onClick={() => handleSelectItem(item, category)}
                        className="w-full px-3 py-2 text-left hover:bg-gray-50 border-b border-gray-50 last:border-b-0"
                      >
                        <div className="flex justify-between items-start">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-gray-900 text-xs truncate">
                              {language === "fi" ? item.nameFi : item.nameEn}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {language === "fi" ? category.nameFi : category.nameEn}
                            </p>
                          </div>
                          {displayPrice && (
                            <span className="text-xs font-medium text-red-600 ml-2">
                              €{displayPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })
                ) : (
                  <div className="px-3 py-4 text-center text-xs text-gray-500">
                    {language === "fi" ? "Ei tuloksia" : "No results"}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
