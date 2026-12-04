'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { motion, MotionConfig, useMotionValue } from 'framer-motion'
import { swiperSlides } from '@/components/swiper-data'
import CurvedCarousel from '@/components/ui/3d-curved-carousel'
import CardDeal, { type DealCard } from '@/components/ui/card-deal'
import StepStack, { type Step } from '@/components/ui/step-stack'
import StudioValues from '@/components/landing/StudioValues'
import TeamSection from '@/components/landing/TeamSection'

const projects = swiperSlides.map((project) => ({
  name: project.ghostName,
  image: project.portfolio,
  categories: project.subTitle,
  description: project.description,
  url: project.url,
}))

const workCards: DealCard[] = projects.map((project) => ({
  label: `${project.name} website screenshot`,
  content: <img src={`/popup-intro-imgs/${project.image}-laptop.png`} alt="" loading="lazy" draggable={false} />,
}))

const entranceTargets = [
  '.nav-left > a', '.wabi-nav > .wabi-wordmark', '.nav-right > a', '.mobile-menu-button',
  '.hero-applications', '.hero-dashboard', '.hero-star-left', '.hero-star-right',
  '.hero-eyebrow', '.hero-type h1 > span', '.hero-subcopy', '.hero-philosophy', '.scroll-down',
  '.expertise-header > *', '.curved-carousel', '.expertise-supporting', '.brand-statement > *',
  '.work-intro > *', '.studio-values-heading > *', '.studio-values-header > p',
  '.studio-feature-card', '.studio-service-card', '.studio-values-visual', '.studio-goal-card',
  '.wabi-team > header > *', '.wabi-team [data-stage]', '.wabi-team [role="group"][aria-label="Show"]',
  '.footer-column', '.footer-display-wordmark', '.footer-legal > *',
].join(', ')

function useHomepageEntrances(root: React.RefObject<HTMLDivElement>) {
  useEffect(() => {
    const container = root.current
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!container || preference.matches || !('IntersectionObserver' in window)) return

    const elements = Array.from(container.querySelectorAll<HTMLElement | SVGElement>(entranceTargets))
    const animations = new Map<Element, Animation>()
    const reveal = (element: HTMLElement | SVGElement, animate = true) => {
      if (element.dataset.entrance === 'done') {
        if (!animate) animations.get(element)?.cancel()
        return
      }
      element.dataset.entrance = 'done'
      observer.unobserve(element)
      if (!animate || preference.matches) return
      const offset = element.dataset.entranceDirection === 'left' ? '-18px 22px' : element.dataset.entranceDirection === 'right' ? '18px 22px' : '0 26px'
      const animation = element.animate([
        { opacity: 0, translate: offset, scale: '.98' },
        { opacity: 1, translate: '0 0', scale: '1' },
      ], { duration: 700, delay: Number(element.dataset.entranceDelay || 0), easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' })
      animations.set(element, animation)
      animation.onfinish = () => animations.delete(element)
      animation.oncancel = () => animations.delete(element)
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) reveal(entry.target as HTMLElement | SVGElement)
      })
    }, { rootMargin: '0px 0px -36px 0px', threshold: 0 })

    elements.forEach((element, index) => {
      if (element.getBoundingClientRect().bottom < 0) return
      element.dataset.entranceDelay = String((index % 3) * 65)
      element.dataset.entranceDirection = ['up', 'left', 'right'][index % 3]
      if (element.getBoundingClientRect().top >= window.innerHeight) element.dataset.entrance = 'pending'
      observer.observe(element)
    })
    const onFocus = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return
      elements.forEach(element => { if (element.contains(event.target as Node)) reveal(element, false) })
    }
    const onPreferenceChange = () => {
      if (!preference.matches) return
      observer.disconnect()
      elements.forEach(element => { delete element.dataset.entrance })
      animations.forEach(animation => animation.cancel())
      animations.clear()
    }
    container.addEventListener('focusin', onFocus)
    preference.addEventListener('change', onPreferenceChange)
    return () => {
      observer.disconnect()
      container.removeEventListener('focusin', onFocus)
      preference.removeEventListener('change', onPreferenceChange)
      animations.forEach(animation => animation.cancel())
      elements.forEach(element => { delete element.dataset.entrance; delete element.dataset.entranceDelay; delete element.dataset.entranceDirection })
    }
  }, [root])
}

function Bonsai({ className = '' }: { className?: string }) {
  return <Image className={`bonsai-logo ${className}`} src="/images/av2-small.png" alt="Wabi-sabi bonsai" width={400} height={430} />
}

function Wordmark() {
  return <a className="wabi-wordmark" href="#home" aria-label="Wabi-sabi.click home"><Bonsai /><span>Wabi-sabi.click</span></a>
}

function Star({ className = '' }: { className?: string }) {
  return <svg className={`wabi-star ${className}`} viewBox="0 0 40 50" fill="currentColor" aria-hidden="true"><path d="M20 0C19 19 15 23 0 25C15 27 19 31 20 50C21 31 25 27 40 25C25 23 21 19 20 0Z" /></svg>
}

function Emblem({ gold = false, className = '' }: { gold?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  return <div className={`wabi-emblem ${gold ? 'gold' : ''} ${className}`}>
    <svg className="emblem-ring" viewBox="0 0 160 160" aria-hidden="true"><defs><path id={id} d="M80,80 m-64,0 a64,64 0 1,1 128,0 a64,64 0 1,1 -128,0" /></defs><text><textPath href={`#${id}`} startOffset="0%">{gold ? 'LESS WAITING · MORE GROWING · ' : 'WE MAKE BUSINESS FASTER · '}</textPath></text></svg>
    <Bonsai />
  </div>
}

function Header() {
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    let previous = window.scrollY
    function onScroll() {
      const current = Math.max(0, window.scrollY)
      const distance = current - previous
      setScrolled(current > 8)
      if (current < 80 || open || header.current?.contains(document.activeElement)) {
        setHidden(false)
      } else if (Math.abs(distance) > 8) {
        setHidden(distance > 0)
      }
      if (Math.abs(distance) > 8 || current < 80) previous = current
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return <header ref={header} className={`wabi-header${hidden ? ' is-hidden' : ''}${scrolled ? ' is-scrolled' : ''}`} onFocusCapture={() => setHidden(false)}>
    <nav className="wabi-nav" aria-label="Main navigation">
      <div className="nav-left"><a href="#home">Home</a><a href="/what-we-build">What we build</a><a href="#work">Work</a></div>
      <Wordmark />
      <div className="nav-right"><a href="#about">About</a><a className="get-started" href="mailto:wabisabiclick2025@gmail.com">Get Started <ArrowRight aria-hidden="true" /></a></div>
      <button ref={trigger} className="mobile-menu-button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-controls="mobile-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </nav>
    <nav id="mobile-navigation" className={`mobile-navigation ${open ? 'is-open' : ''}`} aria-label="Mobile navigation" hidden={!open}>
      {[['Home', '#home'], ['What we build', '/what-we-build'], ['Work', '#work'], ['About', '#about'], ['Get Started', 'mailto:wabisabiclick2025@gmail.com']].map(([label, href]) => <a href={href} key={label} onClick={() => setOpen(false)}>{label}<ArrowUpRight aria-hidden="true" /></a>)}
    </nav>
  </header>
}

function Hero() {
  const host = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLElement>(null)
  const iris = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = host.current
    const frame = hero.current
    const layer = iris.current
    if (!container || !frame || !layer) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let animation = 0
    const paint = () => {
      animation = 0
      if (preference.matches) return
      const circle = frame.querySelector<HTMLElement>('.brand-line .bonsai-logo')
      if (!circle) return
      const bounds = frame.getBoundingClientRect()
      layer.style.setProperty('--hero-height', `${bounds.height}px`)
      const dot = circle.getBoundingClientRect()
      const progress = Math.max(0, Math.min(1, -container.getBoundingClientRect().top / Math.max(1, container.offsetHeight - frame.offsetHeight)))
      frame.style.setProperty('--hero-iris-progress', String(progress))
      const eased = progress * progress * (3 - 2 * progress)
      const x0 = dot.left - bounds.left + dot.width / 2
      const y0 = dot.top - bounds.top + dot.height / 2
      const x = x0 + (bounds.width / 2 - x0) * eased
      const y = y0 + (window.innerHeight / 2 - y0) * eased
      const start = Math.max(1, Math.min(dot.width, dot.height) / 2)
      const end = Math.hypot(bounds.width / 2, window.innerHeight / 2) + 2
      const radius = start * Math.pow(end / start, progress * .75 + progress * progress * .25)
      layer.style.clipPath = `circle(${radius}px at ${x}px ${y}px)`
      layer.style.setProperty('--iris-progress', String(progress))
      const photo = layer.querySelector<HTMLImageElement>('img')
      if (photo) {
        photo.style.transformOrigin = `${x}px ${y}px`
        photo.style.transform = `scale(${1.28 - .28 * (.6 * progress + .4 * eased)})`
      }
    }
    const schedule = () => { if (!animation) animation = requestAnimationFrame(paint) }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    preference.addEventListener('change', schedule)
    return () => { cancelAnimationFrame(animation); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); preference.removeEventListener('change', schedule) }
  }, [])

  return <div ref={host} className="hero-iris-host"><section ref={hero} id="home" className="wabi-hero" aria-labelledby="hero-title">
    <svg className="hero-organics" viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true"><path d="M40 250C-20 118 140-18 258 45s70 203-49 194S90 380 40 250ZM690 12c180-72 182 108 42 100S632 43 690 12ZM905 49c174-5 126 173 13 161S785 52 905 49ZM117 480c-66-23-112 41-110-19S-2 316 66 332s81 91 112 79 96-20 139 29 71 116-13 107S158 494 117 480ZM790 490c-87-51-80-119 16-135s162 20 159 88S883 545 790 490Z" /></svg>
    <svg className="hero-connectors" viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor"><path d="M50 340V218q0-28 30-28h30M951 174v90q0 22-25 22h-33M600 448l121-48" /></g><g fill="currentColor"><circle cx="50" cy="340" r="2.5" /><circle cx="951" cy="174" r="2.5" /><circle cx="600" cy="448" r="2.5" /></g></svg>
    <div className="hero-applications"><Image src="/images/landing/brand/fast-applications.jpg" alt="Illustration of a digital application form moving from submission to approval" width={1536} height={1024} priority sizes="(max-width: 600px) 28vw, 24vw" /></div>
    <Star className="hero-star-left" />
    <motion.div className="hero-type" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65, ease: 'easeOut' }}>
      <p className="hero-eyebrow">Custom digital solutions. Less waiting. More growth.</p>
      <h1 id="hero-title"><span>We Make</span><span className="brand-line">Business <Bonsai /></span><span><mark>Faster.</mark></span></h1>
      <p className="hero-subcopy">Faster applications. Faster signups.<br />Faster conversions. Faster operations.</p>
    </motion.div>
    <div className="hero-dashboard"><Image src="/images/landing/brand/management-systems.jpg" alt="Illustration of a connected business dashboard with tasks, customers, and reporting" width={1536} height={1024} priority sizes="(max-width: 600px) 32vw, 29vw" /></div>
    <Star className="hero-star-right" />
    <div className="hero-philosophy"><div className="philosophy-avatar"><Bonsai /></div><p>Less waiting. Less admin.<br />More time to grow.</p></div>
    <a className="scroll-down" href="#services">Scroll down <span><ArrowDown aria-hidden="true" /></span></a>
    <div ref={iris} className="hero-iris" aria-hidden="true">
      <Image src="/images/landing/brand/management-systems.jpg" alt="" fill sizes="100vw" priority />
      <div className="hero-iris-shade" />
      <div className="hero-type hero-iris-type"><p className="hero-eyebrow">Custom digital solutions. Less waiting. More growth.</p><h1><span>We Make</span><span className="brand-line">Business <span className="hero-iris-placeholder" /></span><span><mark>Faster.</mark></span></h1><p className="hero-subcopy">Faster applications. Faster signups.<br />Faster conversions. Faster operations.</p></div>
    </div>
  </section></div>
}

const services = [
  { title: ['Fast', 'Applications'], description: 'Reduce application time with clear digital forms, document uploads, and fewer steps for your customers.', alt: 'Digital application form with upload fields and an approval checkmark', query: 'fast-applications' },
  { title: ['Fast', 'Funnels'], description: 'Convert customers faster with focused landing pages, sales funnels, and follow-ups that keep leads moving.', alt: 'Customer tokens moving through a conversion funnel to a landing page', query: 'fast-funnels' },
  { title: ['Fast', 'Signups'], description: 'Simplify registration and onboarding with two-step signups, fewer fields, and less friction from the start.', alt: 'Smartphone signup form with two simple steps and a completion checkmark', query: 'fast-signups' },
  { title: ['Instant', 'Quotations'], description: 'Turn customer details into clear quotations instantly, without unnecessary waiting or manual calculations.', alt: 'Digital quotation with a calculator and a gold lightning bolt', query: 'instant-quotations' },
  { title: ['Business', 'Automation'], description: 'Eliminate repetitive manual work with automated follow-ups, connected tools, and system integrations.', alt: 'Connected workflow tiles routing emails and tasks to completion', query: 'business-automation' },
  { title: ['Management', 'Systems'], description: 'Bring customers, tasks, and reporting into one system so your entire company can operate faster.', alt: 'Business dashboard bringing together tasks, customers, and reporting', query: 'management-systems' },
]

function Expertise() {
  const scrollSection = useRef<HTMLDivElement>(null)
  const statementSection = useRef<HTMLDivElement>(null)
  const carouselProgress = useMotionValue(0)
  useEffect(() => {
    const section = scrollSection.current
    if (!section) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const progress = preference.matches ? 0 : Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - window.innerHeight)))
      section.style.setProperty('--expertise-progress', String(preference.matches ? 1 : progress))
      const carousel = section.querySelector<HTMLElement>('.expertise-scroll-carousel')
      if (carousel) carousel.style.visibility = preference.matches || progress > .1 ? 'visible' : 'hidden'
      carouselProgress.set(progress)
      const statement = statementSection.current
      if (statement) {
        const bounds = statement.getBoundingClientRect()
        const sticky = statement.querySelector<HTMLElement>('.brand-statement')
        const distance = Math.max(1, bounds.height - (sticky?.offsetHeight || window.innerHeight))
        const reveal = preference.matches ? 1 : Math.max(0, Math.min(1, -bounds.top / distance))
        statement.style.setProperty('--statement-progress', String(reveal))
      }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    preference.addEventListener('change', schedule)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); preference.removeEventListener('change', schedule) }
  }, [carouselProgress])
  return <section id="services" className="wabi-expertise dark-panel" aria-label="Our expertise">
    <div ref={scrollSection} className="expertise-scroll">
      <div className="expertise-scroll-pin">
        <div className="expertise-marquee"><h2>Our Expertise <span aria-hidden="true">· Our Expertise · Our Expertise</span></h2></div>
        <div className="expertise-scroll-carousel"><CurvedCarousel label="Our services" initialIndex={0} slides={serviceSlides} scrollProgress={carouselProgress} /></div>
      </div>
    </div>
    <div ref={statementSection} className="statement-scroll"><div className="brand-statement">
      <h2 aria-label="Faster applications. Faster signups. Faster conversions. Faster operations.">{['FASTER', 'APPLICATIONS.', 'FASTER SIGNUPS.', 'FASTER', 'CONVERSIONS.', 'FASTER', 'OPERATIONS.'].map((line, index) => <span key={index} className="statement-line" style={{ opacity: `clamp(0, calc((var(--statement-progress, 0) - ${index * .12}) * 9), 1)` }}>{[1, 4, 6].includes(index) ? <em>{line}</em> : line}</span>)}</h2>
      <svg className="statement-connector" viewBox="0 0 200 140" aria-hidden="true"><path d="M3 5h35q15 0 21 16l31 83q6 16 21 16h84" /><circle cx="3" cy="5" r="2" /><circle cx="195" cy="120" r="2" /></svg>
      <div className="statement-detail"><Emblem /><div className="studio-stat"><strong>06</strong><span>Core services. One goal.</span></div><p>We build custom digital solutions that save customers time and help businesses grow. From the first signup to daily operations, every solution removes friction and keeps work moving.</p></div>
    </div></div>
  </section>
}

const serviceSlides = services.map((service) => ({
  id: service.query,
  label: service.title.join(' '),
  content: <a className="expertise-card" href={`mailto:wabisabiclick2025@gmail.com?subject=${encodeURIComponent(service.title.join(' '))}`} draggable={false}>
    <div className="service-surface">
      <div className="service-copy"><h3>{service.title[0]}<br />{service.title[1]}</h3><span className="service-arrow"><ArrowUpRight aria-hidden="true" /></span><p>{service.description}</p></div>
      <div className="service-photo"><Image src={`/images/landing/brand/${service.query}.jpg`} alt={`Illustration: ${service.alt}`} width={1536} height={1024} sizes="(max-width: 600px) 75vw, 31vw" draggable={false} /></div>
    </div>
    <span className="yellow-arrow" aria-hidden="true"><ArrowUpRight /></span>
  </a>,
}))

type ActiveModal = number | 'privacy' | 'terms' | null

function Portfolio() {
  return <section id="work" className="wabi-work" aria-label="Selected work">
    <CardDeal cards={workCards} columns={4} aspect={0.58} length={5} radius={8} tint="#b5b627" headroom={0.1} footroom={0.1}>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5 pb-[6svh] text-center" aria-hidden="true">
        <p className="text-[clamp(2.4rem,6vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.035em] text-[#191917]" style={{ opacity: 'clamp(0, 1 - (var(--p) - 0.01) * 11, 1)', translate: '0 calc(clamp(0, var(--p) - 0.01, 0.1) * -60svh)', filter: 'blur(calc(clamp(0, var(--p) - 0.01, 0.1) * 60px))' }}><span className="block">Selected Work.</span><span className="block text-[#191917]/55">Scroll to Explore.</span></p>
      </div>
    </CardDeal>
  </section>
}

const processItems = [
  { title: 'Quick Intro', line: 'A short call to learn about your business.' },
  { title: 'Scope Check', line: 'We define the right solution together.' },
  { title: 'One Lead', line: 'A single person guides your project.' },
  { title: 'Your Tools', line: 'We work with the tools your business uses.' },
  { title: 'Ready to Grow', line: 'Your solution is ready to put to work.' },
]

const processSteps: Step[] = processItems.map((step, i) => ({
  label: `Step ${i + 1} of ${processItems.length}: ${step.title}. ${step.line}`,
  content: <div className="h-full w-full bg-[var(--step-bg,#f8f5ee)] text-[var(--step-ink,#191917)] [container-type:size]">
    <div className="flex h-full flex-col px-[8cqw] pt-[11cqw] pb-[8cqw]">
      <span className="text-[30cqw] leading-[0.78] font-light tracking-[-0.07em] text-[var(--step-accent,#827e35)]">{String(i + 1).padStart(2, '0')}</span>
      <span className="mt-auto text-[9cqw] leading-[1.02] font-medium tracking-[-0.035em]">{step.title}</span>
      <span className="mt-[2.5cqw] text-[4.6cqw] leading-[1.35] text-[var(--step-mute,#716f63)]">{step.line}</span>
      <span className="mt-[7cqw] flex gap-[1.6cqw]">{processItems.map((_, j) => <span key={j} className="h-[1.1cqw] flex-1 rounded-full" style={{ background: j <= i ? 'var(--step-accent, #827e35)' : 'var(--step-track, rgba(25,25,23,0.12))' }} />)}</span>
    </div>
  </div>,
}))

function Process() {
  return <StepStack steps={processSteps} marquee="How It Works" tint="#d4d981" tintInk="#191917" marqueeClassName="text-[clamp(5rem,13vw,13rem)] leading-none font-light tracking-[-0.045em] text-[#191917]/90">
    <div className="absolute inset-x-[-20%] bottom-0 h-[70svh] bg-[radial-gradient(50%_60%_at_50%_100%,rgba(130,126,53,0.3),transparent_80%)]" />
  </StepStack>
}

export function LandingFooter({ openLegal, homepageLinks = false }: { openLegal: (name: 'privacy' | 'terms') => void; homepageLinks?: boolean }) {
  return <footer id="contact" className="wabi-footer">
    <div className="footer-top">
      <nav className="footer-column" aria-label="Footer navigation"><p className="footer-label">Explore</p><a href={homepageLinks ? '/#home' : '#home'}>Home</a><a href={homepageLinks ? '/#about' : '#about'}>About</a><a href="/what-we-build">What we build</a><a href={homepageLinks ? '/#work' : '#work'}>Work</a></nav>
      <nav className="footer-column" aria-label="Social links"><p className="footer-label">Follow</p><a href="https://instagram.com/fWabi-Sabis.dev" target="_blank" rel="noreferrer">Instagram</a><a href="https://twitter.com/fWabi-Sabisdev" target="_blank" rel="noreferrer">X</a></nav>
      <address className="footer-column footer-contact"><p className="footer-label">Let’s make business faster</p><a className="footer-email" href="mailto:wabisabiclick2025@gmail.com">wabisabiclick2025@gmail.com</a><p className="footer-label footer-call-label">Give us a call</p><a className="footer-phone" href="tel:+27714329190">+27 71 432 9190</a></address>
    </div>
    <a className="footer-display-wordmark" href={homepageLinks ? '/#home' : '#home'} aria-label="Wabi-sabi.click home">Wabi-sabi.click</a>
    <div className="footer-legal legal-links"><button type="button" data-legal="terms" onClick={() => openLegal('terms')}>Terms &amp; Conditions</button><button type="button" data-legal="privacy" onClick={() => openLegal('privacy')}>Privacy Policy</button><span>© {new Date().getFullYear()} Wabi-sabi.click. All rights reserved.</span></div>
  </footer>
}

export function DetailModal({ active, close }: { active: Exclude<ActiveModal, null>; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const project = typeof active === 'number' ? projects[active] : null

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const element = dialog.current
    element?.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { element?.close(); document.body.style.overflow = previousOverflow; previous?.focus() }
  }, [])

  return <dialog ref={dialog} className="wabi-dialog" aria-labelledby="detail-title" onCancel={close} onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className="dialog-inner"><button className="dialog-close" onClick={close} aria-label="Close preview"><X /></button>
      {project ? <><Image className="dialog-image" src={`/popup-intro-imgs/${project.image}-laptop.png`} alt={`${project.name} website screenshot`} width={972} height={558} sizes="(max-width: 700px) 95vw, 780px" /><div className="dialog-copy"><p className="section-label">SELECTED PROJECT</p><h2 id="detail-title">{project.name}</h2><p className="dialog-categories">{project.categories}</p><p>{project.description}</p><a href={project.url} target="_blank" rel="noreferrer" className="dialog-cta">Visit live project <ArrowUpRight aria-hidden="true" /></a></div></> : <div className="dialog-copy legal-copy"><p className="section-label">WABI-SABI.CLICK</p><h2 id="detail-title">{active === 'privacy' ? 'Privacy information' : 'Terms of use'}</h2>{active === 'privacy' ? <><p>This landing page does not contain a form or ask you to submit personal information. Project previews open directly on this page.</p><p>If you choose to email or call, you may share personal information with us. For privacy information applicable to your enquiry, contact <a href="mailto:wabisabiclick2025@gmail.com">wabisabiclick2025@gmail.com</a>.</p></> : <><p>Identity studies displayed on this page are illustrative concepts. Project screenshots link to the corresponding live project.</p><p>Service scope, fees, timelines, and engagement terms are agreed separately. <a href="mailto:wabisabiclick2025@gmail.com">Contact us</a> to discuss your project.</p></>}</div>}
    </div>
  </dialog>
}

export function WabiLanding() {
  const [activeModal, setActiveModal] = useState<ActiveModal>(null)
  const root = useRef<HTMLDivElement>(null)
  useHomepageEntrances(root)
  return <MotionConfig reducedMotion="user"><div ref={root} className="wabi-landing"><a className="skip-link" href="#hero-title">Skip to content</a><Header /><Hero /><Expertise /><Portfolio /><Process /><StudioValues projectCount={projects.length} serviceCount={services.length} /><TeamSection /><LandingFooter openLegal={setActiveModal} />{activeModal !== null ? <DetailModal active={activeModal} close={() => setActiveModal(null)} /> : null}</div></MotionConfig>
}
