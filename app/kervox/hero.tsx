import { ArrowRight, Layers3, Network, UsersRound } from 'lucide-react'
import styles from './kervox.module.css'

const plans = [
  { name: 'Essentials', label: '01 / FOUNDATION', description: 'Membership management foundation.', icon: UsersRound },
  { name: 'Care Network', label: '02 / CARE', description: 'Claims, providers and authorisations.', icon: Network },
  { name: 'Enterprise', label: '03 / OPERATIONS', description: 'Complete business operations.', icon: Layers3 },
]

export default function KervoxPlans() {
  return <section id="plans" className={styles.plans} aria-labelledby="plans-title">
      <div className={styles.plansHeader}><div><p className={styles.eyebrow}><span /> THE RIGHT FOUNDATION</p><h2 id="plans-title">One platform.<br /><em>Three ways to work.</em></h2></div><p>Choose the version that fits the way your business operates. Plans start from R5,000/month.</p></div>
      <div className={styles.planGrid}>{plans.map(({ name, label, description, icon: Icon }) => <article key={name} className={styles.planCard}><div className={styles.planTop}><span>{label}</span><Icon size={22} strokeWidth={1.5} /></div><div><h3>{name}</h3><p>{description}</p></div><a href={`mailto:wabisabiclick2025@gmail.com?subject=${encodeURIComponent(`Kervox ${name} enquiry`)}`}>Enquire about {name} <ArrowRight size={16} aria-hidden="true" /></a></article>)}</div>
    </section>
}
