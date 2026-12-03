'use client'

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { ArrowDown, ArrowUp, ArrowUpRight } from 'lucide-react'
import './case-stack-scroll.css'

export type CaseCard = { title: string; category: string; image: string; href?: string }
export type CaseStackScrollProps = {
  cards: CaseCard[]
  tagline?: [string, string]
  ctaLabel?: string
  ctaHref?: string
  countLabel?: string
  cursorLabel?: string
  onSelect?: (card: CaseCard, index: number) => void
  height?: string
  className?: string
}

const FALL = 1.6
const FACE_ASPECT = 972 / 558
const wrap = (value: number, count: number) => ((value % count) + count) % count
const slotOf = (index: number, roll: number, count: number) => wrap(index - roll + FALL, count) - FALL

// Layout from the supplied Case Stack Scroll: cards file up and back like folders.
function cardPose(index: number, roll: number, hover: number, lift: number, count: number) {
  const slot = slotOf(index, roll, count)
  let y = slot >= 0 ? -slot * .15 - slot * slot * .003 : -slot * .75
  let z = slot >= 0 ? -slot * .15 : -slot * .04
  let rotation = slot >= 0 ? Math.min(slot, 1) * 13 : 0
  if (hover >= 0 && lift > 0) {
    if (index === hover) { rotation *= 1 - lift; y -= lift * .1; z += lift * .08 }
    else if (slot < slotOf(hover, roll, count)) y += lift * .62
    else y -= lift * .05
  }
  const back = Math.min(13, count - FALL)
  const opacity = slot < 0 ? Math.max(0, 1 + slot) : slot > back - 1.5 ? Math.max(0, (back - slot) / 1.5) : 1
  return { y, z, rotation, opacity, slot }
}

export default function CaseStackScroll({
  cards, tagline = ['Thoughtfully built.', 'Ready for the real world.'],
  ctaLabel = 'Explore our portfolio', ctaHref = '/portfolio', countLabel = 'projects',
  cursorLabel = 'View project', onSelect, height = 'clamp(620px, 62vw, 820px)', className = '',
}: CaseStackScrollProps) {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const cursor = useRef<HTMLDivElement>(null)
  const stageId = useId()
  const state = useRef({ roll: 0, target: 0, hover: -1, lifts: [] as number[], height: 300, front: 0, reduced: false })
  const wake = useRef(() => {})
  const suppressClick = useRef(false)
  const [front, setFront] = useState(0)
  const [hover, setHover] = useState(-1)
  const count = cards.length

  useEffect(() => {
    const element = root.current
    if (!element || !count) return
    const current = state.current
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    current.reduced = preference.matches
    current.lifts = Array.from({ length: count }, () => 0)
    let visible = false
    let running = false

    const place = () => {
      for (let index = 0; index < count; index++) {
        const card = cardRefs.current[index]
        if (!card) continue
        const pose = cardPose(index, current.roll, current.hover, current.hover >= 0 ? current.lifts[current.hover] : 0, count)
        card.style.transform = `translate3d(-50%, ${pose.y * current.height}px, ${pose.z * current.height}px) rotateX(${-pose.rotation}deg)`
        card.style.opacity = String(pose.opacity)
        card.style.zIndex = String(Math.round(1000 - pose.slot * 10))
        card.style.visibility = pose.opacity <= 0 ? 'hidden' : 'visible'
        card.style.setProperty('--cs-shade', String(Math.min(.22, Math.max(0, (pose.slot - 3) * .025))))
      }
    }
    const stop = () => { gsap.ticker.remove(tick); running = false }
    const tick = (_time: number, delta: number) => {
      const frame = Math.min(delta / (1000 / 60), 3)
      current.roll += (current.target - current.roll) * (current.reduced ? 1 : 1 - Math.pow(1 - .085, frame))
      if (Math.abs(current.target - current.roll) < .0005) current.roll = current.target
      let settled = current.roll === current.target
      for (let index = 0; index < count; index++) {
        const goal = index === current.hover ? 1 : 0
        current.lifts[index] += (goal - current.lifts[index]) * (current.reduced ? 1 : 1 - Math.pow(1 - .12, frame))
        if (Math.abs(goal - current.lifts[index]) > .001) settled = false
      }
      const next = wrap(Math.round(current.roll), count)
      if (next !== current.front) { current.front = next; setFront(next) }
      place()
      if (settled) stop()
    }
    const start = () => { if (!document.hidden && !running) { running = true; gsap.ticker.add(tick) } }
    wake.current = start
    const size = () => {
      const width = element.clientWidth
      const cardWidth = Math.min(width < 720 ? width * .84 : width * .46, element.clientHeight * .62 * FACE_ASPECT)
      current.height = cardWidth / FACE_ASPECT
      element.style.setProperty('--cs-cw', `${cardWidth}px`)
      element.style.setProperty('--cs-ch', `${current.height}px`)
      place()
    }
    size()
    const resize = new ResizeObserver(size)
    resize.observe(element)
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); else stop() })
    intersection.observe(element)
    const updatePreference = () => { current.reduced = preference.matches; start() }
    const visibility = () => { if (document.hidden) stop(); else if (visible) start() }
    preference.addEventListener('change', updatePreference)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      stop(); resize.disconnect(); intersection.disconnect(); wake.current = () => {}
      preference.removeEventListener('change', updatePreference)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [count])

  useEffect(() => {
    const element = stage.current
    if (!element || !count) return
    const current = state.current
    let snap = 0
    let drag: { id: number; y: number; target: number; moved: boolean } | null = null
    const onWheel = (event: WheelEvent) => {
      // Ordinary vertical scrolling continues down the landing page.
      if (event.ctrlKey || event.metaKey || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return
      event.preventDefault()
      const delta = event.shiftKey ? event.deltaY || event.deltaX : event.deltaX
      current.target += delta * (event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? element.clientHeight : 1) / 420
      wake.current()
      window.clearTimeout(snap)
      snap = window.setTimeout(() => { current.target = Math.round(current.target); wake.current() }, 160)
    }
    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      suppressClick.current = false
      drag = { id: event.pointerId, y: event.clientY, target: current.target, moved: false }
    }
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      const delta = drag.y - event.clientY
      if (!drag.moved && Math.abs(delta) > 6) {
        drag.moved = true; suppressClick.current = true; element.setPointerCapture(event.pointerId)
        current.hover = -1; setHover(-1)
      }
      if (drag.moved) { current.target = drag.target + delta / (current.height * .42); wake.current() }
    }
    const up = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      if (drag.moved) { current.target = Math.round(current.target); wake.current() }
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
      drag = null
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    return () => {
      window.clearTimeout(snap)
      element.removeEventListener('wheel', onWheel); element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move); element.removeEventListener('pointerup', up); element.removeEventListener('pointercancel', up)
    }
  }, [count])

  useEffect(() => {
    const element = root.current
    const disc = cursor.current
    if (!element || !disc) return
    const x = gsap.quickTo(disc, 'x', { duration: .35, ease: 'power3.out' })
    const y = gsap.quickTo(disc, 'y', { duration: .35, ease: 'power3.out' })
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const bounds = element.getBoundingClientRect()
      if (state.current.reduced) gsap.set(disc, { x: event.clientX - bounds.left, y: event.clientY - bounds.top })
      else { x(event.clientX - bounds.left); y(event.clientY - bounds.top) }
    }
    element.addEventListener('pointermove', move)
    return () => { element.removeEventListener('pointermove', move); x.tween.kill(); y.tween.kill() }
  }, [])

  const lift = (index: number) => { state.current.hover = index; setHover(index); wake.current() }
  const go = (direction: number) => { lift(-1); state.current.target = Math.round(state.current.target) + direction; wake.current() }
  const shown = cards[hover >= 0 ? hover : front]
  if (!shown) return null

  return <div ref={root} className={`cs-root${hover >= 0 ? ' cs-lifting' : ''} ${className}`} style={{ '--cs-h': height } as CSSProperties}
    role="region" aria-roledescription="carousel" aria-label="Project portfolio"
    onKeyDown={(event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (['ArrowDown', 'PageDown', 'ArrowRight'].includes(event.key)) { event.preventDefault(); go(1) }
      if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(event.key)) { event.preventDefault(); go(-1) }
    }}>
    <div className="cs-hint"><span>OUR WORK, IN FOCUS</span><span>DRAG OR SWIPE TO EXPLORE</span></div>
    <div ref={stage} id={stageId} className="cs-stage" tabIndex={0} aria-label="Project stack. Drag vertically or use arrow keys to browse."
      onClickCapture={(event) => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation() } }}>
      {cards.map((card, index) => <button key={card.title} ref={(element) => { cardRefs.current[index] = element }} type="button"
        className={`cs-card${index === hover ? ' cs-on' : ''}`} aria-label={`View ${card.title}, ${card.category}`} tabIndex={index === front ? 0 : -1}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse' && !suppressClick.current) lift(index) }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse' && state.current.hover === index) lift(-1) }}
        onFocus={() => lift(index)} onBlur={() => lift(-1)}
        onClick={() => {
          if (hover !== index) { lift(index); return }
          if (onSelect) onSelect(card, index)
          else if (card.href) window.location.href = card.href
        }}>
        <span className="cs-card-in"><Image src={card.image} alt={`${card.title} website screenshot`} width={972} height={558} sizes="(max-width: 720px) 85vw, 46vw" draggable={false} /></span>
      </button>)}
    </div>
    <div className="cs-label cs-left"><span className="cs-mono">{shown.category}</span><span className="cs-big">{shown.title}</span></div>
    <div className="cs-label cs-right"><span className="cs-big">{count} {countLabel}</span><span className="cs-mono">{String(front + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span></div>
    <div className="cs-mono cs-tag">{tagline[0]}<br />{tagline[1]}</div>
    <div className="cs-controls"><button type="button" onClick={() => go(-1)} aria-label="Previous project" aria-controls={stageId}><ArrowUp /></button><button type="button" onClick={() => go(1)} aria-label="Next project" aria-controls={stageId}><ArrowDown /></button></div>
    <a className="cs-mono cs-cta" href={ctaHref}>{ctaLabel}<ArrowUpRight aria-hidden="true" /></a>
    <div ref={cursor} className="cs-cursor" aria-hidden="true"><span>{cursorLabel}<ArrowUpRight /></span></div>
    <span className="sr-only" role="status" aria-live="polite">Project {front + 1} of {count}: {cards[front]?.title}</span>
  </div>
}
