import type { Metadata } from 'next'
import KervoxPage from './preloader'

export const metadata: Metadata = { title: 'Kervox' }

export default function Page() {
  return <KervoxPage />
}
