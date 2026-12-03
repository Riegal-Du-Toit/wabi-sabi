import type { Metadata } from 'next'
import { WabiLanding } from '@/components/landing/WabiLanding'
import './landing.css'

export const metadata: Metadata = {
  title: 'Wabi-sabi.click — We Make Business Faster',
  description: 'Faster applications, funnels, signups, instant quotations, business automation, and management systems. Custom digital solutions that save customers time and help businesses grow.',
  openGraph: {
    title: 'Wabi-sabi.click — We Make Business Faster',
    description: 'Faster applications. Faster signups. Faster conversions. Faster operations. Custom digital solutions that save time and help businesses grow.',
    images: [{ url: '/images/landing/brand/business-automation.jpg', width: 1536, height: 1024, alt: 'Wabi-sabi.click — Connected workflows that make business faster' }],
  },
  twitter: {
    title: 'Wabi-sabi.click — We Make Business Faster',
    description: 'Faster applications. Faster signups. Faster conversions. Faster operations.',
    images: ['/images/landing/brand/business-automation.jpg'],
  },
}

export default function Home() {
  return <WabiLanding />
}
