'use client'

import { usePathname } from 'next/navigation'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { SwiperGallery } from '@/components/SwiperGallery'

/** The reference homepage has its own navigation and combined CTA/footer. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname === '/' || pathname === '/what-we-build' || pathname === '/kervox') return <main>{children}</main>

  return (
    <>
      <div className="site-default-chrome flex min-h-screen flex-col">
        <SwiperGallery />
        <Navbar />
        <main className="flex-grow">{children}</main>
        <Footer />
      </div>
    </>
  )
}
