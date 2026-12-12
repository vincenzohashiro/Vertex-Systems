import { Link } from 'react-router-dom'
import { BackLink, Container, SectionHeader } from '../../components/marketing/site'
import { teamBlurb, teamMembers } from '../../data/marketing'

export default function TeamIndex() {
  return (
    <Container className="pb-24 pt-12">
      <BackLink to="/">Vertex Systems</BackLink>
      <SectionHeader as="h1" className="mt-8" title="The team" lede={teamBlurb} />

      <ul className="mt-14 max-w-3xl">
        {teamMembers.map((member) => (
          <li key={member.slug} className="border-b border-line first:border-t">
            <Link to={`/team/${member.slug}`} className="group block py-7">
              <span className="type-wide block text-[1.6rem] font-[740] text-ink transition-colors group-hover:text-vblue">
                {member.name}
              </span>
              <span className="mt-1 block text-ink">{member.role}</span>
              <span className="mt-2 block max-w-[60ch] text-muted">{member.tagline}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  )
}
