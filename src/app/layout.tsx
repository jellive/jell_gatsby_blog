import './globals.css'
import type { Metadata, Viewport } from 'next'
import dynamic from 'next/dynamic'
import Script from 'next/script'
import { siteConfig } from '@/lib/config'
import { pageAlternates } from '@/lib/page-alternates'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { ClientProviders } from '@/components/ClientProviders'
import { themeScript } from '@/lib/theme'
import { fontVariables } from './fonts'

const StructuredData = dynamic(() => import('@/components/StructuredData'))

// Viewport configuration for mobile optimization
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#17523f' },
    { media: '(prefers-color-scheme: dark)', color: '#0d3527' },
  ],
}

export const metadata: Metadata = {
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.title}`,
  },
  description: siteConfig.description,
  authors: [{ name: siteConfig.author }],
  creator: siteConfig.author,
  publisher: siteConfig.author,
  metadataBase: new URL(siteConfig.siteUrl),
  alternates: pageAlternates(siteConfig.siteUrl),
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    url: siteConfig.siteUrl,
    siteName: siteConfig.title,
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.title,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: '/api/manifest.json',
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': siteConfig.title,
    'mobile-web-app-capable': 'yes',
    'msapplication-TileColor': '#17523f',
    'msapplication-config': '/browserconfig.xml',
    'theme-color': '#17523f',
    'google-adsense-account': 'ca-pub-5518615618879832',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // 아래 스크립트가 React 보다 먼저 class 를 붙인다
    <html lang="ko" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <StructuredData type="website" />

        <a
          href="#main-content"
          className="stamp bg-paper sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          메인 콘텐츠로 건너뛰기
        </a>

        <ClientProviders>
          <div className="book">
            <Header siteTitle={siteConfig.title} />
            <main id="main-content" tabIndex={-1}>
              {children}
            </main>
            <Footer />
          </div>
        </ClientProviders>
        <Script
          src="https://umami.jell.kr/script.js"
          data-website-id="f6cb9a61-ff71-4309-a4dd-7b592018d440"
          strategy="afterInteractive"
          defer
        />
      </body>
    </html>
  )
}
