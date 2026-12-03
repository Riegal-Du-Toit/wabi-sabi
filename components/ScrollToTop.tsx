'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

export function ScrollToTop() {
  const pathname = usePathname()
  const previousPath = useRef(pathname)

  useEffect(() => {
    // Hydration and refreshes must preserve a visitor's current reading position.
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  return null
}
