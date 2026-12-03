'use client'

import TeamLanyardRail, { type LanyardMember } from '@/components/ui/team-lanyard-rail'

const team: LanyardMember[] = ([
  { id: 'theo', name: 'Theo', role: 'Developer', tone: 1, drop: 6 },
  { id: 'riegal', name: 'Riegal', role: 'Manager', tone: 2, drop: 20 },
  { id: 'cyriel', name: 'Cyriel', role: 'Developer', tone: 3, drop: 0 },
] satisfies LanyardMember[]).map((member) => ({
  ...member,
  team: 'Wabi-sabi.click',
  bio: 'We make business faster. Custom digital solutions. Less waiting. More growth.',
  links: [{ label: 'Say hello', href: 'mailto:wabisabiclick2025@gmail.com' }],
}))

export default function TeamSection() {
  return <TeamLanyardRail
    id="team"
    className="wabi-team"
    aria-label="Our team"
    items={team}
    guidedCursor
    eyebrow="The people behind the work"
    heading="Small team. Faster business."
  />
}
