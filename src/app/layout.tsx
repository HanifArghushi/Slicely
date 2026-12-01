import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { SessionProvider } from 'next-auth/react'
import { ToastContainer } from '@/components/ui'
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from '@/lib/site'
import { HtmlLangSync } from '@/components/ui/HtmlLangSync'
import { SiteAnalytics } from "@/components/SiteAnalytics"
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Pizza ordering demo`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // also tells Google Translate not to offer translating the page
  other: { google: 'notranslate' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Pizza ordering demo`,
    description: SITE_DESCRIPTION,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} | Pizza ordering demo`,
    description: SITE_DESCRIPTION,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // translate="no": the app has its own FI/EN switch. Browser translation (e.g. Chrome)
    // rewrites text nodes behind React's back, which crashes live-updating parts such as
    // the kitchen board with "Failed to execute 'insertBefore' on 'Node'".
    <html lang="fi" translate="no" data-scroll-behavior="smooth">
      <body className={inter.className}>
        <HtmlLangSync />
        <SessionProvider>
          {children}
          <ToastContainer />
        </SessionProvider>
        <SiteAnalytics />
      </body>
    </html>
  )
}