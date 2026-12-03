import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowRight, Instagram, MessageCircle } from 'lucide-react'
import { getWhatsAppLink } from '@/lib/constants'
import ServicesFooter from '@/components/landing/ServicesFooter'
import '../landing.css'
import './services.css'

export const metadata: Metadata = {
  title: 'Fast Applications, Funnels & Business Systems | Wabi-sabi.click',
  description: 'We make business faster. Fast applications, funnels, signups, instant quotations, business automation and management systems built around how you work.',
  alternates: { canonical: '/services' },
}

const email = 'mailto:wabisabiclick2025@gmail.com?subject=Discuss%20a%20project'
const whatsapp = getWhatsAppLink('Hi Wabi-sabi, I would like to discuss a project for my business.')
const services = [
  { name: 'Fast Applications', description: 'Digital forms and document uploads. Less time applying.', image: 'applications' },
  { name: 'Fast Funnels', description: 'Landing pages, sales funnels and follow-ups that move leads forward.', image: 'funnels' },
  { name: 'Fast Signups', description: 'Two-step signups and simpler onboarding. Fewer fields, less friction.', image: 'signups' },
  { name: 'Instant Quotations', description: 'Turn customer details into quotes without manual calculations.', image: 'conversions' },
  { name: 'Business Automation', description: 'Automate follow-ups and repetitive tasks. Cut manual work.', image: 'operations' },
  { name: 'Management Systems', description: 'Customers, tasks and reporting in one place. Keep work moving.', image: 'systems' },
]
const process = [
  { number: '01', title: 'Find the friction', copy: 'We map your current process and find the steps that slow customers and your team down.', image: 'applications' },
  { number: '02', title: 'Simplify the steps', copy: 'We design clearer forms, shorter signups and workflows around how your business works.', image: 'funnels' },
  { number: '03', title: 'Build & connect', copy: 'We build custom components, connect your tools and test the complete workflow.', image: 'operations' },
]

function Brand() {
  return <a className="services-brand" href="/" aria-label="Wabi-sabi.click home"><Image src="/images/av2-small.png" alt="" width={42} height={45} /><strong>Wabi-sabi.click</strong></a>
}

function Socials() {
  return <nav className="services-socials" aria-label="Social links"><a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle /></a><a href="https://instagram.com/fWabi-Sabis.dev" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram /></a><a href="mailto:wabisabiclick2025@gmail.com" aria-label="Email us"><ArrowRight /></a></nav>
}

export default function ServicesPage() {
  return <div className="services-reference">
    <header className="services-header"><Brand /><a className="services-domain" href="/">www.wabi-sabi.click</a><Socials /></header>
    <section className="services-hero" aria-labelledby="services-hero-title">
      <h1 id="services-hero-title">We make business<br /><mark>faster.</mark></h1>
      <p className="services-hero-intro">Faster applications. Faster signups. Faster conversions. Faster operations. We build custom digital solutions that save customers time and help businesses grow.</p>
      <Image className="services-hero-image" src="/images/landing/services-reference/hero.png" alt="Conceptual collection of digital business interfaces displayed on a laptop" width={1672} height={941} sizes="(max-width: 700px) 100vw, 1000px" priority />
      <p className="services-hero-statement">Less waiting. Less admin. More time to grow.<br />From the first enquiry to daily operations, we remove the steps that slow you down.</p>
    </section>

    <section id="solutions" className="services-dark" aria-labelledby="solutions-heading">
      <div className="services-heading"><p>OUR SIX CORE SERVICES</p><h2 id="solutions-heading">One goal.<br />Make your business faster.</h2></div>
      <div className="services-grid">{services.map((service, index) => <article className={`services-card services-card-${index + 1}`} key={service.name}>
        <div className="services-card-copy"><h3>{service.name}</h3><p>{service.description}</p></div><div className="services-card-art" aria-hidden="true"><Image src={`/images/landing/services-reference/cards/${service.image}.png`} alt="" fill sizes="(max-width: 700px) 55vw, 600px" /></div>
      </article>)}</div>
      <div className="services-work-heading services-heading"><p>OUR WORK</p><h2>Websites, applications and systems.<br />Built around how businesses work.</h2></div>
      <div className="services-work-image"><Image src="/images/landing/services-reference/work.png" alt="Illustration of digital business interfaces" fill sizes="100vw" /></div>
      <div className="services-work-end"><p>From the first click to daily operations.<br /><strong>Fewer steps. More time for your business.</strong></p><a href="/#work">Explore our projects <ArrowRight /></a></div>
    </section>

    <section className="services-process services-content" aria-labelledby="process-heading">
      <div className="services-heading"><p>HOW WE WORK</p><h2 id="process-heading">Find what slows you down.<br />Build a faster way.</h2></div>
      <div className="services-process-grid">{process.map(step => <article className="services-process-card" key={step.number}><div><h3>{step.title}</h3><p>{step.copy}</p></div><Image src={`/images/landing/sales/${step.image}.png`} alt="" width={1536} height={1024} sizes="(max-width: 600px) 40vw, 320px" /></article>)}</div>
    </section>

    <section className="services-difference services-content" aria-labelledby="difference-heading">
      <div className="services-heading"><p>THE WABI-SABI DIFFERENCE</p><h2 id="difference-heading">What makes Wabi-sabi different?</h2></div>
      <article className="services-showcase services-showcase-split"><Image src="/images/landing/services-reference/showcase/design.png" alt="Design system alongside a responsive website on desktop and mobile" fill sizes="(max-width: 1150px) 96vw, 1100px" /><div className="services-showcase-copy"><h3>Fewer steps. Faster action.</h3><p>Clear landing pages and custom forms.<br />Simple signups that get customers started.</p></div></article>
      <article className="services-showcase services-showcase-code"><Image src="/images/landing/services-reference/showcase/code.png" alt="Detailed software editor and technology symbols" fill sizes="(max-width: 1150px) 96vw, 1100px" /><div className="services-showcase-copy"><h3>Custom components. Less manual work.</h3><p>Automated quotations, follow-ups and connected tools.<br />Built around your rules and everyday tasks.</p></div></article>
      <article className="services-showcase services-showcase-journey"><Image src="/images/landing/services-reference/showcase/journey.png" alt="A flowing ribbon of connected customer management screens" fill sizes="(max-width: 1150px) 96vw, 1100px" /><div className="services-showcase-copy"><h3>From enquiry to everyday work.</h3><p>Connect your funnel, quotations, onboarding and operations so customers keep moving.</p></div><ul className="services-journey-labels"><li>Lead enquiries</li><li>Instant quotations</li><li>Simple signups</li><li>Daily operations</li></ul></article>
      <article className="services-showcase services-showcase-system"><Image src="/images/landing/services-reference/showcase/modules.png" alt="Connected business software modules on a dimensional platform" fill sizes="(max-width: 1150px) 96vw, 1100px" /><div className="services-showcase-copy"><h3>Your business, in one place.</h3><p>Manage customers, tasks and reporting. Add customer portals and integrations to keep your team and tools connected.</p></div><span className="services-system-mark" aria-hidden="true">W</span></article>
    </section>

    <section className="services-contact" aria-labelledby="contact-heading"><div className="services-heading"><p>LET’S MAKE BUSINESS FASTER</p><h2 id="contact-heading">Where is your business losing time?</h2></div><p>Long applications? Slow quotations? Too much admin?<br />Tell us about your process. We’ll help you find a faster way.</p><a className="services-email" href="mailto:wabisabiclick2025@gmail.com">wabisabiclick2025@gmail.com</a><a className="services-phone" href="tel:+27714329190">+27 71 432 9190</a><div className="services-actions"><a href={email}>Discuss your project <ArrowRight /></a><a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle /> Contact us on WhatsApp</a></div></section>
    <ServicesFooter />
  </div>
}
