import { Link } from 'react-router-dom'
import { BackLink, Container, RowArrow, SectionHeader, stagger } from '../../components/marketing/site'
import { teamBlurb, teamMembers } from '../../data/marketing'

export default function TeamIndex() {
  return (
    <Container className="pb-16 sm:pb-24 pt-12">
      <BackLink to="/">Vertex Systems</BackLink>
      <SectionHeader as="h1" className="mt-8" title="The team" lede={teamBlurb} />

      <ul className="mt-14 max-w-3xl">
        {teamMembers.map((member, i) => (
          <li key={member.slug} data-reveal style={stagger({ i })} className="rise border-b border-line first:border-t">
            <Link to={`/team/${member.slug}`} className="link-row group block py-7 pr-10">
              <span className="type-wide block text-[1.6rem] font-[740] text-ink transition-colors group-hover:text-vblue">
                {member.name}
              </span>
              <span className="mt-1 block text-ink">{member.role}</span>
              <span className="mt-2 block max-w-[60ch] text-muted">{member.tagline}</span>
              <RowArrow className="absolute right-0 top-9" />
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  )
}
