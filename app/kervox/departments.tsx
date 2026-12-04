import WordDrum, { type DrumItem } from '@/components/ui/word-drum'
import styles from './kervox.module.css'

const departments: DrumItem[] = [
  { title: 'Marketing', caption: 'Campaigns and customer acquisition.', src: '/images/landing/brand/fast-funnels.jpg', alt: 'Illustration of a customer acquisition funnel' },
  { title: 'Sales & Funnels', caption: 'Move prospects from first click to customer.', src: '/images/landing/brand/fast-funnels.jpg', alt: 'Illustration of a conversion funnel' },
  { title: 'Applications', caption: 'Bring customer applications into one flow.', src: '/images/landing/brand/fast-applications.jpg', alt: 'Illustration of an online application' },
  { title: 'Onboarding', caption: 'Guide new customers through their next steps.', src: '/images/landing/brand/fast-signups.jpg', alt: 'Illustration of a digital signup' },
  { title: 'Payments', caption: 'Connect payments to the customer journey.', src: '/images/landing/brand/instant-quotations.jpg', alt: 'Illustration of a digital quotation' },
  { title: 'Finance', caption: 'Keep financial work connected to operations.', src: '/images/landing/brand/instant-quotations.jpg', alt: 'Illustration of a financial document' },
  { title: 'Customers', caption: 'Manage ongoing customer relationships.', src: '/images/landing/brand/management-systems.jpg', alt: 'Illustration of a customer management dashboard' },
  { title: 'Operations', caption: 'Bring daily business processes together.', src: '/images/landing/brand/business-automation.jpg', alt: 'Illustration of connected business workflows' },
  { title: 'Claims', caption: 'Support claims within the care network.', src: '/images/landing/brand/fast-applications.jpg', alt: 'Illustration of a digital form' },
  { title: 'Providers', caption: 'Connect provider activity across the care network.', src: '/images/landing/brand/management-systems.jpg', alt: 'Illustration of a connected management dashboard' },
  { title: 'Authorisations', caption: 'Keep authorisations part of the care workflow.', src: '/images/landing/brand/fast-signups.jpg', alt: 'Illustration of a digital approval' },
]

export default function Departments() {
  return <div id="departments" className={styles.departmentScroll}><WordDrum items={departments} scrollDriven className={styles.departmentDrum} /></div>
}
