'use client'

import { useId, useRef, useState } from 'react'
import Image from 'next/image'
import { animate, motion, useInView, useMotionValue, useReducedMotion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

const values = [
  { label: 'Customer focus', left: 39, top: 17, angle: -25 },
  { label: 'Collaboration', left: 69, top: 27, angle: 24 },
  { label: 'Simple onboarding', left: 35, top: 34, angle: -12 },
  { label: 'Less waiting', left: 77, top: 43, angle: 5 },
  { label: 'Custom solutions', left: 28, top: 49, angle: 11 },
  { label: 'Connected systems', left: 63, top: 56, angle: 13 },
  { label: 'Less admin', left: 33, top: 65, angle: -14 },
  { label: 'Useful automation', left: 67, top: 73, angle: -18 },
  { label: 'Clear communication', left: 36, top: 81, angle: 3 },
  { label: 'Room to grow', left: 53, top: 92, angle: 1 },
]

const returnSpring = { type: 'spring' as const, stiffness: 300, damping: 18, mass: .7 }

function ValuePill({ value, index, entered, arena, hintId }: {
  value: typeof values[number]
  index: number
  entered: boolean
  arena: React.RefObject<HTMLDivElement>
  hintId: string
}) {
  const reduced = useReducedMotion()
  const [dragging, setDragging] = useState(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  function returnHome() {
    animate(x, 0, reduced ? { duration: 0 } : returnSpring)
    animate(y, 0, reduced ? { duration: 0 } : returnSpring)
  }

  return <div className="studio-value-anchor" style={{ left: `${value.left}%`, top: `${value.top}%`, zIndex: dragging ? 20 : index + 1 }}>
    <motion.div
      className="studio-value-drop"
      initial={{ y: reduced ? 0 : -430, opacity: reduced ? 1 : 0 }}
      animate={entered || reduced ? { y: 0, opacity: 1 } : undefined}
      transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 135, damping: 14, mass: .8, delay: index * .075 }}
    >
      <motion.button
        type="button"
        className="studio-value-pill"
        aria-describedby={hintId}
        style={{ x, y, touchAction: 'none' }}
        animate={{ rotate: dragging ? 0 : value.angle, scale: dragging ? 1.06 : 1 }}
        transition={reduced ? { duration: 0 } : returnSpring}
        drag
        dragConstraints={arena}
        dragElastic={.12}
        dragSnapToOrigin
        dragMomentum={false}
        dragTransition={reduced ? { timeConstant: 0, bounceStiffness: 10000, bounceDamping: 200 } : { bounceStiffness: 300, bounceDamping: 18 }}
        onDragStart={() => setDragging(true)}
        onDragEnd={() => setDragging(false)}
        onKeyDown={event => {
          const direction = { ArrowLeft: [-32, 0], ArrowRight: [32, 0], ArrowUp: [0, -32], ArrowDown: [0, 32] }[event.key]
          if (!direction) return
          event.preventDefault()
          x.set(direction[0]); y.set(direction[1])
        }}
        onKeyUp={returnHome}
        onBlur={returnHome}
        onClick={() => { if (!reduced) { y.set(-18); returnHome() } }}
      ><Sparkles aria-hidden="true" />{value.label}</motion.button>
    </motion.div>
  </div>
}

export default function StudioValues({ projectCount, serviceCount }: { projectCount: number; serviceCount: number }) {
  const arena = useRef<HTMLDivElement>(null)
  const entered = useInView(arena, { once: true, amount: .35 })
  const hintId = useId()

  return <section id="about" className="studio-values dark-panel" aria-labelledby="studio-values-title">
    <div className="studio-values-inner">
      <header className="studio-values-header">
        <div className="studio-values-heading"><p className="section-label">WHY US</p><h2 id="studio-values-title">Our Specialities</h2></div>
        <p>Wabi-sabi is a digital studio focused on making business faster. We build custom websites, applications, and connected systems around the people who use them. Less friction for your customers. Less manual work for your team. More room to grow.</p>
      </header>
      <div className="studio-values-grid">
        <div className="studio-values-row studio-values-row-top">
          <article className="studio-feature-card">
            <Image src="/images/landing/brand/business-automation.jpg" alt="Connected digital workflows for a faster business" fill sizes="(max-width: 700px) 90vw, 55vw" />
            <div className="studio-feature-content"><div className="studio-card-metric"><strong>{projectCount}</strong><h3>REAL PROJECTS</h3></div><p>Real websites, platforms, and digital experiences. Built around the way businesses work.</p></div>
          </article>
          <article className="studio-service-card">
            <div className="studio-card-metric"><strong>{String(serviceCount).padStart(2, '0')}</strong><h3>CORE SERVICES</h3></div>
            <p>From fast applications to management systems, every service helps your business move forward.</p>
          </article>
        </div>
        <div className="studio-values-row studio-values-row-bottom">
          <div className="studio-values-visual">
            <div ref={arena} className="studio-values-circle" role="group" aria-label="Interactive studio values">
              {values.map((value, index) => <ValuePill key={value.label} value={value} index={index} entered={entered} arena={arena} hintId={hintId} />)}
            </div>
            <p id={hintId} className="studio-values-hint">Drag a value. Let it spring back.<span>Keyboard: focus a value, then use arrow keys.</span></p>
          </div>
          <article className="studio-goal-card">
            <div className="studio-card-metric"><h3>ONE CLEAR GOAL</h3><strong>Faster.</strong></div>
            <p>Faster applications. Faster signups. Faster conversions. Faster operations. Custom digital solutions that save customers time and help businesses grow.</p>
          </article>
        </div>
      </div>
    </div>
  </section>
}
