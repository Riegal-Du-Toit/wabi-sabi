import type { Metadata } from 'next'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { SiteChrome } from '@/components/SiteChrome'
import { ScrollToTop } from '@/components/ScrollToTop'
import { StructuredData } from '@/components/StructuredData'

export const metadata: Metadata = {
  title: 'Wabi-sabi.click — We Make Business Faster',
  description: 'Custom digital solutions that save customers time and help businesses grow. Fast applications, funnels, signups, instant quotations, business automation, and management systems.',
  keywords: 'wabi sabi, fast applications, fast funnels, fast signups, instant quotations, business automation, management systems, custom digital solutions, Cape Town, South Africa',
  authors: [{ name: 'Wabi Sabi' }],
  creator: 'Wabi Sabi',
  publisher: 'Wabi Sabi',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://wabi-sabi.click'),
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    title: 'Wabi-sabi.click — We Make Business Faster',
    description: 'Faster applications. Faster signups. Faster conversions. Faster operations. Custom digital solutions that save time and help businesses grow.',
    url: 'https://wabi-sabi.click',
    siteName: 'Wabi Sabi',
    images: [
      {
        url: '/favicon.svg',
        width: 1200,
        height: 1200,
        alt: 'Wabi-sabi.click — We make business faster',
        type: 'image/svg+xml',
      },
      {
        url: '/images/thumbnail.png',
        width: 1200,
        height: 630,
        alt: 'Wabi-sabi.click — We make business faster',
      },
    ],
    locale: 'en_ZA',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wabi-sabi.click — We Make Business Faster',
    description: 'Custom digital solutions for faster applications, signups, conversions, and operations.',
    images: ['/favicon.svg'],
    creator: '@wabisabi',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="alternate icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="sitemap" href="/sitemap.xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Quicksand:wght@300;400;500;600;700&family=Nunito+Sans:ital,wght@0,200;0,300;0,400;0,600;0,700;1,300;1,400&display=swap" rel="stylesheet" />
        <meta name="theme-color" content="#00d4ff" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Wabi-Sabi" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileColor" content="#00d4ff" />
        <meta name="msapplication-tap-highlight" content="no" />
        <StructuredData />
      </head>
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <ScrollToTop />
          <SiteChrome>{children}</SiteChrome>
        </ThemeProvider>
      </body>
    </html>
  )
}
