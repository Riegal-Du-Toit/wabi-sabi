'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue } from 'motion/react'
import styles from './kervox.module.css'
import SyntraHero from '@/components/ui/syntra-hero'
import Departments from './departments'
import Versions from './versions'
import Journey from './journey'

const name = 'Kervox'
const strike = 0.42
const strikeAt = (index: number) => 0.3 + index * 0.17
const impactAt = (index: number) => strikeAt(index) + strike * 0.35
const dotAt = strikeAt(name.length) + 0.06
const dotImpact = dotAt + 0.48
const handoffAt = dotImpact + 0.5
const cooling = ['#fff6dd', '#ffc285', '#ff814d', '#f5f3ef']
const glow = ['0 0 34px rgba(255,190,120,.95)', '0 0 22px rgba(255,129,77,.6)', '0 0 8px rgba(255,129,77,.2)', '0 0 0 rgba(255,129,77,0)']

function random(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function Sparks({ seed, count, delay }: { seed: number; count: number; delay: number }) {
  return <span className={styles.sparks} aria-hidden="true">{Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI * (.1 + .8 * random(seed * 31 + i))
    const speed = 50 + 90 * random(seed * 17 + i * 3)
    const x = Math.cos(angle) * speed
    const y = Math.sin(angle) * speed
    const fall = 30 + 50 * random(seed * 7 + i * 11)
    const size = 2 + 2.5 * random(seed * 5 + i)
    return <motion.span key={i} className={styles.spark} style={{ width: size, height: size }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0], x: [0, 0, x * .6, x], y: [0, 0, y * .6, y + fall] }} transition={{ duration: .55 + .35 * random(seed * 13 + i * 5), delay, times: [0, .02, .4, 1], ease: 'easeOut' }} />
  })}</span>
}

function Preloader({ onDone, destination }: { onDone: () => void; destination: React.RefObject<HTMLSpanElement> }) {
  const word = useRef<HTMLDivElement>(null)
  const shake = useMotionValue(0)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const timers: number[] = []
    let completed = false
    const later = (seconds: number, run: () => void) => timers.push(window.setTimeout(run, seconds * 1000))
    const finish = () => { if (!completed) { completed = true; onDone() } }
    const skip = () => { setLeaving(true); later(.3, finish) }
    const key = () => skip()
    window.addEventListener('keydown', key, { once: true })
    name.split('').forEach((_, i) => later(impactAt(i), () => { animate(shake, [0, -2, 1.2, 0], { duration: .16 }) }))
    later(dotImpact, () => { animate(shake, [0, -3.5, 2.1, 0], { duration: .16 }) })
    later(handoffAt, () => {
      setLeaving(true)
      const from = word.current?.getBoundingClientRect()
      const to = destination.current?.getBoundingClientRect()
      if (word.current && from && to && from.height) {
        animate(word.current, { x: [0, to.left - from.left], y: [0, to.top - from.top], scale: [1, to.height / from.height] }, { duration: .9, ease: [.7, 0, .2, 1] })
      }
      later(.9, finish)
    })
    return () => { completed = true; timers.forEach(window.clearTimeout); window.removeEventListener('keydown', key) }
  }, [destination, onDone, shake])

  return <div className={styles.splash}>
    <motion.div className={styles.backdrop} animate={{ opacity: leaving ? 0 : 1 }} transition={{ duration: .75 }} />
    <motion.div className={styles.heat} initial={{ opacity: 0, scale: .8 }} animate={{ opacity: leaving ? 0 : 1, scale: leaving ? 1.2 : 1 }} transition={{ duration: leaving ? .5 : handoffAt }} />
    <motion.div className={styles.wordWrap} style={{ x: shake }} aria-hidden="true">
      <div ref={word} className={styles.word}>
        <span className={styles.anvil} />
        {name.split('').map((letter, i) => <span key={i} className={styles.letter}>
          <motion.span className={styles.glyph} initial={{ opacity: 0 }} animate={{ opacity: 1, y: ['-.32em', '0em', '0em'], scaleY: [1.1, .82, 1], scaleX: [.94, 1.14, 1], color: cooling, textShadow: glow }} transition={{ opacity: { duration: .05, delay: strikeAt(i) }, y: { duration: strike, delay: strikeAt(i), times: [0, .35, 1] }, scaleY: { duration: strike, delay: strikeAt(i), times: [0, .35, 1] }, scaleX: { duration: strike, delay: strikeAt(i), times: [0, .35, 1] }, color: { duration: 1.3, delay: strikeAt(i) + .1, times: [0, .2, .55, 1] }, textShadow: { duration: 1.3, delay: strikeAt(i) + .1, times: [0, .2, .55, 1] } }}>{letter}</motion.span>
          <motion.span className={styles.flash} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ duration: .5, delay: impactAt(i), times: [0, .15, 1] }} />
          <Sparks seed={i + 1} count={9} delay={impactAt(i)} />
        </span>)}
        <span className={styles.letter}><motion.span className={`${styles.glyph} ${styles.ember}`} initial={{ opacity: 0 }} animate={{ opacity: 1, y: ['-1.6em', '0em', '-.06em', '0em'] }} transition={{ opacity: { duration: .05, delay: dotAt }, y: { duration: .68, delay: dotAt, times: [0, .7, .85, 1], ease: 'easeIn' } }}>.</motion.span><Sparks seed={99} count={18} delay={dotImpact} /></span>
      </div>
    </motion.div>
    <button className={styles.skip} type="button" onClick={() => { setLeaving(true); window.setTimeout(onDone, 300) }}>Skip intro</button>
  </div>
}

export default function KervoxPage() {
  const [showIntro, setShowIntro] = useState(true)
  const logo = useRef<HTMLSpanElement>(null)
  const done = useRef(() => setShowIntro(false)).current
  return <div className={styles.page}>
    <header className={styles.header}><a href="#top" aria-label="Kervox home"><span ref={logo} className={styles.logo}>Kervox<span>.</span></span></a><nav aria-label="Main navigation"><a href="mailto:wabisabiclick2025@gmail.com?subject=Kervox%20plans">Plans</a><a href="mailto:wabisabiclick2025@gmail.com?subject=Kervox%20demo">Book a Demo <span aria-hidden="true">↗</span></a></nav></header>
    <SyntraHero /><Departments /><Versions /><Journey />
    <footer className={styles.footer}><span>© {new Date().getFullYear()} Kervox</span><button type="button" onClick={() => setShowIntro(true)}>Replay intro ↗</button></footer>
    {showIntro && <Preloader onDone={done} destination={logo} />}
  </div>
}
