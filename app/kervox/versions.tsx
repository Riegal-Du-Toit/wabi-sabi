import PortfolioProjectsShowcase, { type ProjectItem } from '@/components/ui/portfolio-projects-showcase'
import styles from './kervox.module.css'

const enquiry = 'mailto:wabisabiclick2025@gmail.com?subject=Kervox%20enquiry'

const versions: ProjectItem[] = [
  {
    id: 'essentials', title: 'Essentials', category: 'Membership management',
    description: 'A foundation for managing members and their customer journey.', link: enquiry,
    previewContent: { headline: 'Membership management', tagline: 'A foundation for your customer journey', badgeText: 'Essentials', ctaText: 'Get in touch', cardTitle1: 'Applications', cardDesc1: 'Keep applications together.', cardTitle2: 'Onboarding', cardDesc2: 'Guide members through the next steps.', accentColor: '#ff814d' },
  },
  {
    id: 'care-network', title: 'Care Network', category: 'Care operations',
    description: 'Connect claims, providers and authorisations.', link: enquiry,
    previewContent: { headline: 'Connected care operations', tagline: 'Claims, providers and authorisations', badgeText: 'Care Network', ctaText: 'Get in touch', cardTitle1: 'Claims', cardDesc1: 'Keep claims in one workflow.', cardTitle2: 'Providers', cardDesc2: 'Connect providers and authorisations.', accentColor: '#ff814d' },
  },
  {
    id: 'enterprise', title: 'Enterprise', category: 'Business operations',
    description: 'Bring complete business operations into one platform.', link: enquiry,
    previewContent: { headline: 'Connected business operations', tagline: 'One platform for your organisation', badgeText: 'Enterprise', ctaText: 'Get in touch', cardTitle1: 'Workflows', cardDesc1: 'Connect work across departments.', cardTitle2: 'Customers', cardDesc2: 'Manage the customer lifecycle.', accentColor: '#ff814d' },
  },
]

export default function Versions() {
  return <div id="versions"><PortfolioProjectsShowcase
    className={styles.versions}
    eyebrow="THE KERVOX PLATFORM"
    eyebrowLink="#versions"
    title="One platform. Three versions."
    subtitle="Find the right foundation for your business, from membership management to connected operations. Starting from R5,000/month."
    featuredProject={{ badge: 'Kervox', title: 'Built around the way you work.', description: 'Connect the customer journey and the teams behind it in one operating environment.', link: enquiry, linkText: 'Discuss Kervox' }}
    projects={versions}
    showReferralFooter={false}
  /></div>
}
