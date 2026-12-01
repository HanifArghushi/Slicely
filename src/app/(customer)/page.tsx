'use client'

import { useState, useEffect, useCallback } from 'react'
import { CategoryNav, MenuSection, MenuItemModal } from '@/components/customer'
import { Loading } from '@/components/ui'
import { CategoryFromAPI, MenuItemFromAPI, MenuAPIResponse, SharedDataFromAPI } from '@/types/api'
import { useLanguageStore } from '@/store/languageStore'

export default function MenuPage() {
  const { language } = useLanguageStore()
  const [categories, setCategories] = useState<CategoryFromAPI[]>([])
  const [sharedData, setSharedData] = useState<SharedDataFromAPI | null>(null)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Modal state
  const [selectedItem, setSelectedItem] = useState<MenuItemFromAPI | null>(null)
  const [selectedItemCategory, setSelectedItemCategory] = useState<CategoryFromAPI | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Fetch menu data
  useEffect(() => {
    async function fetchMenu() {
      try {
        const response = await fetch('/api/menu')
        if (!response.ok) throw new Error('Failed to fetch menu')
        
        const data: MenuAPIResponse = await response.json()
        setCategories(data.categories)
        setSharedData(data.sharedData)
        
        if (data.categories.length > 0) {
          setActiveCategory(data.categories[0].categoryId)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setIsLoading(false)
      }
    }
    fetchMenu()
  }, [])

  // Handle category click
  const handleCategoryClick = useCallback((categoryId: string) => {
    setActiveCategory(categoryId)
    const element = document.getElementById(categoryId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  // Track scroll position
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200
      for (const category of categories) {
        const element = document.getElementById(category.categoryId)
        if (element) {
          const { offsetTop, offsetHeight } = element
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveCategory(category.categoryId)
            break
          }
        }
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [categories])

  // Handle item click - open modal
  const handleItemClick = (item: MenuItemFromAPI, category: CategoryFromAPI) => {
    setSelectedItem(item)
    setSelectedItemCategory(category)
    setIsModalOpen(true)
  }

  // handle modal close
  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedItem(null)
    setSelectedItemCategory(null)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loading size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg"
          >
            {language === 'fi' ? 'Yritä uudelleen' : 'Try again'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <CategoryNav
        categories={categories}
        activeCategory={activeCategory}
        onCategoryClick={handleCategoryClick}
        onItemSelect={handleItemClick}
      />

      <div className="px-2 sm:px-4 py-4">
        <div className="space-y-10">
          {categories.map((category) => (
            <MenuSection
              key={category.id}
              category={category}
              onItemClick={handleItemClick}
            />
          ))}
        </div>
      </div>

      {/* Item Detail Modal */}
      <MenuItemModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        item={selectedItem}
        category={selectedItemCategory}
        sharedData={sharedData}
      />
    </>
  )
}
