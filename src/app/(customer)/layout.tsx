import { Header } from '@/components/customer/Header'
import { Footer } from '@/components/customer/Footer'
import { ActiveOrderBanner } from '@/components/customer/ActiveOrderBanner'
import DiscountBanner from '@/components/customer/DiscountBanner'
import { ErrorBoundary } from '@/components/ui'

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <DiscountBanner />
      <Header />
      <main className="flex-grow">
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </main>
      <Footer />
      <ActiveOrderBanner />
    </div>
  )
}
