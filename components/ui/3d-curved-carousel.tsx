'use client'

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { motion, useInView, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'

type CurvedSlide = { id: string; label: string; content: ReactNode }

function wrap(value: number, count: number) {
  return ((value % count) + count) % count
}

function CurvedCard({ slide, index, count, position, step, active, select, reduced }: {
  slide: CurvedSlide; index: number; count: number; position: MotionValue<number>
  step: number; active: number; select: (index: number) => void; reduced: boolean
}) {
  const transform = useTransform(position, (value) => {
    const offset = wrap(index - value + count / 2, count) - count / 2
    const distance = Math.min(Math.abs(offset), 2.5)
    // Outer cards rise and turn toward the centre, like panels seen through a curved lens.
    return `translate(-50%, -50%) translate3d(${offset * step}px, ${reduced ? 0 : -distance * distance * 9}px, ${reduced ? 0 : distance * 32}px) rotateY(${reduced ? 0 : -offset * 18}deg) scaleY(${reduced ? 1 : 1 + distance * .045})`
  })
  const opacity = useTransform(position, (value) => {
    const distance = Math.abs(wrap(index - value + count / 2, count) - count / 2)
    // Retire outer slides before their projected faces overlap the neighbours.
    return distance <= 1 ? 1 - distance * .14 : Math.max(0, (1.75 - distance) / .75 * .86)
  })
  const offset = wrap(index - active + count / 2, count) - count / 2
  const visible = Math.abs(offset) <= 1

  return <motion.div
    className="curved-carousel-card"
    data-active={index === active}
    style={{ transform, opacity, zIndex: count - Math.round(Math.abs(offset)) }}
    role="group"
    aria-roledescription="slide"
    aria-label={`${index + 1} of ${count}: ${slide.label}`}
    aria-hidden={!visible}
    // Hidden slides must not send keyboard focus outside the visible stage.
    {...(!visible ? { inert: '' } as Record<string, string> : {})}
    onFocusCapture={() => { if (index !== active) select(index) }}
  >{slide.content}</motion.div>
}

/** A curved DOM carousel: preserves live card text, links, and the supplied design. */
export default function CurvedCarousel({ slides, label = 'Services', initialIndex = 0, scrollProgress }: {
  slides: CurvedSlide[]; label?: string; initialIndex?: number; scrollProgress?: MotionValue<number>
}) {
  const count = slides.length
  const root = useRef<HTMLDivElement>(null)
  const stageId = useId()
  const [reduced, setReduced] = useState(false)
  const inView = useInView(root, { amount: .3 })
  const position = useSpring(initialIndex, { stiffness: 115, damping: 24, mass: .9 })
  const target = useRef(initialIndex)
  const dragStart = useRef(initialIndex)
  const dragged = useRef(false)
  const [active, setActive] = useState(initialIndex)
  const [step, setStep] = useState(320)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)
  const [cursorMode, setCursorMode] = useState<'drag' | 'enquire' | null>(null)
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const cursorX = useSpring(pointerX, { stiffness: 650, damping: 45, mass: .35 })
  const cursorY = useSpring(pointerY, { stiffness: 650, damping: 45, mass: .35 })

  const trackPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !root.current) { setCursorMode(null); return }
    const stageBounds = event.currentTarget.getBoundingClientRect()
    if (event.clientX < stageBounds.left || event.clientX > stageBounds.right || event.clientY < stageBounds.top || event.clientY > stageBounds.bottom) {
      setCursorMode(null)
      return
    }
    const bounds = root.current.getBoundingClientRect()
    const nextX = event.clientX - bounds.left
    const nextY = event.clientY - bounds.top
    pointerX.set(nextX)
    pointerY.set(nextY)
    if (!cursorMode) { cursorX.jump(nextX); cursorY.jump(nextY) }
    const overArrow = event.target instanceof Element && !!event.target.closest('.service-arrow, .yellow-arrow')
    setCursorMode(overArrow && !dragging ? 'enquire' : 'drag')
  }

  useEffect(() => {
    const hide = () => setCursorMode(null)
    window.addEventListener('blur', hide)
    return () => window.removeEventListener('blur', hide)
  }, [])

  useEffect(() => position.on('change', (value) => {
    if (count) setActive(wrap(Math.round(value), count))
  }), [count, position])

  const go = useCallback((next: number) => {
    if (!count) return
    target.current = next
    if (reduced) position.jump(next)
    else position.set(next)
  }, [count, position, reduced])

  useEffect(() => {
    if (!scrollProgress) return
    const update = (progress: number) => go(Math.max(0, Math.min(1, (progress - .2) / .75)) * (count - 1))
    update(scrollProgress.get())
    return scrollProgress.on('change', update)
  }, [scrollProgress, count, go])

  const select = (index: number) => go(target.current + wrap(index - wrap(target.current, count) + count / 2, count) - count / 2)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setReduced(preference.matches)
      if (preference.matches) position.jump(target.current)
    }
    update()
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [position])

  useEffect(() => {
    const element = root.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width
      // Reserve room for the extra width introduced by the side cards' perspective.
      const cardWidth = width <= 600 ? width * .82 : width * .27
      element.style.setProperty('--curved-card-width', `${cardWidth}px`)
      setStep(cardWidth + (width <= 600 ? 18 : width * .025))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  useEffect(() => {
    if (scrollProgress || paused || hovered || focused || dragging || reduced || !inView || !pageVisible || count < 2) return
    const timer = window.setInterval(() => go(target.current + 1), 4800)
    return () => window.clearInterval(timer)
  }, [scrollProgress, paused, hovered, focused, dragging, reduced, inView, pageVisible, count, go])

  if (!count) return null

  return <div ref={root} className="curved-carousel" role="region" aria-roledescription="carousel" aria-label={label}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => { setHovered(false); setCursorMode(null) }}
    onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false) }}
    onKeyDown={(event) => {
      setCursorMode(null)
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) setPaused(true)
      if (event.key === 'ArrowRight') { event.preventDefault(); go(target.current + 1) }
      if (event.key === 'ArrowLeft') { event.preventDefault(); go(target.current - 1) }
      if (event.key === 'Home') { event.preventDefault(); go(target.current - wrap(target.current, count)) }
      if (event.key === 'End') { event.preventDefault(); go(target.current - wrap(target.current, count) + count - 1) }
    }}>
    <div className="curved-carousel-caption" aria-hidden="true"><span>EXPLORE OUR EXPERTISE</span><span>DRAG TO EXPLORE <ArrowLeft /><ArrowRight /></span></div>
    <motion.div id={stageId} className={`curved-carousel-stage${dragging ? ' is-dragging' : ''}${cursorMode ? ' has-guided-cursor' : ''}`} tabIndex={0} aria-label="Drag or use left and right arrow keys to explore services"
      onPointerEnter={trackPointer} onPointerMove={trackPointer} onPointerLeave={() => setCursorMode(null)}
      onPointerCancel={() => { setDragging(false); setCursorMode(null) }}
      onPointerDownCapture={() => { dragged.current = false; setPaused(true) }}
      onDragStart={(event) => event.preventDefault()}
      onPanStart={() => { dragStart.current = position.get(); position.jump(position.get()); setDragging(true) }}
      onPan={(_, info) => {
        if (Math.abs(info.offset.x) > 8) dragged.current = true
        if (dragged.current) position.jump(dragStart.current - info.offset.x / step)
      }}
      onPanEnd={(_, info) => {
        setDragging(false)
        if (!dragged.current) { go(target.current); return }
        const momentum = reduced ? 0 : Math.max(-1, Math.min(1, -info.velocity.x / step * .14))
        go(Math.round(position.get() + momentum))
      }}
      onClickCapture={(event) => { if (dragged.current) { event.preventDefault(); event.stopPropagation() } }}>
      {slides.map((slide, index) => <CurvedCard key={slide.id} slide={slide} index={index} count={count} position={position} step={step} active={active} select={select} reduced={reduced} />)}
    </motion.div>
    <motion.div className={`expertise-cursor${cursorMode ? ' is-visible' : ''}${dragging ? ' is-dragging' : ''}`} data-mode={dragging ? 'drag' : cursorMode || undefined}
      style={{ x: reduced ? pointerX : cursorX, y: reduced ? pointerY : cursorY }} aria-hidden="true">
      <span className="expertise-cursor-disc">{cursorMode === 'enquire' && !dragging ? <><ArrowUpRight /><strong>ENQUIRE</strong></> : <><span className="expertise-cursor-direction"><ArrowLeft /><strong>{dragging ? 'RELEASE' : 'DRAG'}</strong><ArrowRight /></span><small>{dragging ? 'TO SETTLE' : 'TO EXPLORE'}</small></>}</span>
    </motion.div>
    <div className="curved-carousel-controls">
      <span className="curved-carousel-count"><strong>{String(active + 1).padStart(2, '0')}</strong><span> / {String(count).padStart(2, '0')}</span></span>
      <div className="curved-carousel-dots">{slides.map((slide, index) => <button key={slide.id} type="button" className={index === active ? 'active' : ''} onClick={() => { setPaused(true); select(index) }} aria-label={`Show ${slide.label}`} aria-current={index === active ? 'true' : undefined} aria-controls={stageId} />)}</div>
      <div className="curved-carousel-navigation">
        <button type="button" onClick={() => { setPaused(true); go(target.current - 1) }} aria-label="Previous service" aria-controls={stageId}><ArrowLeft /></button>
        <button type="button" onClick={() => { setPaused(true); go(target.current + 1) }} aria-label="Next service" aria-controls={stageId}><ArrowRight /></button>
      </div>
    </div>
    <span className="sr-only" aria-live={focused || paused ? 'polite' : 'off'} aria-atomic="true">{slides[active]?.label}, service {active + 1} of {count}</span>
  </div>
}
