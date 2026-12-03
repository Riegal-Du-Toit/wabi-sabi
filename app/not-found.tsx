import Image from 'next/image'
import Link from 'next/link'
import './not-found.css'

export default function NotFound() {
  return <section className="wabi-not-found" aria-labelledby="not-found-title">
    <Link href="/" className="not-found-brand" aria-label="Wabi-sabi.click home"><Image src="/images/av2-small.png" alt="" width={36} height={39} /><span>Wabi-sabi.click</span></Link>
    <div className="not-found-scene" aria-hidden="true">
      <span className="not-found-number">404</span>
      <div className="not-found-glow" />
      <Image className="not-found-clouds" src="/images/landing/not-found/clouds.png" alt="" width={1536} height={1024} priority sizes="(max-width: 1100px) 100vw, 1100px" />
    </div>
    <div className="not-found-copy">
      <h1 id="not-found-title">Sorry, that page could not be found</h1>
      <p>The requested page doesn’t exist or may have moved.</p>
      <Link className="not-found-home" href="/">Go Back Home</Link>
    </div>
  </section>
}
