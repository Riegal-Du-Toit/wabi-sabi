import ColourWash, { type WashSlide } from '@/components/ui/colour-wash'

const slides: WashSlide[] = [
  { word: 'REACH', title: 'Marketing', caption: 'Start the customer journey with connected marketing.', colour: '#e8b29a', ink: '#211914', src: '/images/landing/brand/fast-funnels.jpg', alt: 'Illustration of a customer acquisition funnel' },
  { word: 'GUIDE', title: 'Funnels', caption: 'Move prospects from first click toward conversion.', colour: '#e6d4b6', ink: '#211914', src: '/images/landing/brand/fast-funnels.jpg', alt: 'Illustration of a digital conversion funnel' },
  { word: 'APPLY', title: 'Applications', caption: 'Bring applications into the same customer journey.', colour: '#ddd4c4', ink: '#211914', src: '/images/landing/brand/fast-applications.jpg', alt: 'Illustration of an online application form' },
  { word: 'JOIN', title: 'Onboarding', caption: 'Help new customers take their next steps.', colour: '#cbd1b0', ink: '#171c12', src: '/images/landing/brand/fast-signups.jpg', alt: 'Illustration of a digital signup' },
  { word: 'PAY', title: 'Payments', caption: 'Connect payments to the rest of the journey.', colour: '#e3c3a4', ink: '#211914', src: '/images/landing/brand/instant-quotations.jpg', alt: 'Illustration of a digital financial document' },
  { word: 'GROW', title: 'Customer Management', caption: 'Keep managing relationships as your business grows.', colour: '#d2d6c8', ink: '#171c12', src: '/images/landing/brand/management-systems.jpg', alt: 'Illustration of a connected business dashboard' },
]

export default function Journey() {
  return <ColourWash slides={slides} className="kervox-journey" />
}
