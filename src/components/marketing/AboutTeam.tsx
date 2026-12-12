import { Link } from 'react-router-dom'
import { teamBlurb, teamMembers } from '../../data/marketing'
import { Container, SectionHeader } from './site'

export default function AboutTeam() {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-16 border-t border-line">
      <Container className="grid grid-cols-1 gap-12 py-24 lg:grid-cols-12 lg:gap-10">
        <SectionHeader className="lg:col-span-5" title={<span id="about-title">Who you’ll work with</span>} lede={teamBlurb} />

        <ul className="lg:col-span-6 lg:col-start-7">
          {teamMembers.map((member) => (
            <li key={member.slug} className="border-b border-line first:border-t">
              <Link to={`/team/${member.slug}`} className="group block py-6">
                <span className="type-wide block text-[1.4rem] font-[720] text-ink transition-colors group-hover:text-vblue">
                  {member.name}
                </span>
                <span className="mt-1 block text-muted">{member.role}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
