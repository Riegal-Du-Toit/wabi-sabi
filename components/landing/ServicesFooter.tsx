'use client'

import { useState } from 'react'
import { DetailModal, LandingFooter } from '@/components/landing/WabiLanding'

export default function ServicesFooter() {
  const [legal, setLegal] = useState<'privacy' | 'terms' | null>(null)
  return <div className="wabi-landing services-footer-shell">
    <LandingFooter homepageLinks openLegal={setLegal} />
    {legal && <DetailModal active={legal} close={() => setLegal(null)} />}
  </div>
}
