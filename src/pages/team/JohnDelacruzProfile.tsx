import { BackLink, Panel } from '../../components/marketing/site'
import CtaButton from '../../components/marketing/CtaButton'
import { inquiryPath } from '../../data/marketing'

// From John's CV. The phone number, personal email and photo are left out on
// purpose: this page is public.
const skillGroups = [
  {
    category: 'Finance',
    items: [
      'Financial management',
      'Financial statement analysis',
      'Financial reporting',
      'Budgeting',
      'Business and corporate finance',
      'Risk management',
    ],
  },
  {
    category: 'Marketing & Business',
    items: ['Fundamentals of marketing', 'Graphic design', 'Entrepreneurship', 'Organizational management', 'Business ethics'],
  },
  {
    category: 'Data & Technical',
    items: ['Data entry and management', 'Principles of accounting', 'Computer skills'],
  },
  {
    category: 'Working Style',
    items: ['Detail oriented', 'Interpersonal skills'],
  },
]

const education = [
  {
    title: 'Cavite State University, Main Campus',
    detail: 'Bachelor of Science in Business Management, Major in Finance',
    period: '2022 – Present',
  },
  {
    title: 'Dasmariñas Integrated High School',
    detail: 'Senior High School, Accountancy and Business Management (ABM)',
    period: '2020 – 2022',
  },
]

const affiliations = [
  { title: 'Junior Financial Executives (JFINEX), CvSU Main Chapter', detail: 'Member', period: '2023 – 2026' },
  {
    title: 'Junior Confederation of Finance Associations – Philippines (JCFAP), CvSU Main Chapter',
    detail: 'Member',
    period: '2023 – 2026',
  },
]

const seminars = [
  {
    title: 'CvSU Pre-Employment Seminar 2025',
    detail: 'Attendee, Cavite State University',
    period: 'November 2025',
  },
  {
    title: 'Global Exposition: “Filipiknows Be Money-wise, Globalize”',
    detail: 'Organizer, Cavite State University',
    period: 'May 2025',
  },
  {
    title: 'The Core Functions of Bangko Sentral ng Pilipinas',
    detail: 'Online learning session, Cavite State University',
    period: 'January 2024',
  },
]

const experience = [{ title: 'Service Crew', detail: 'McDonald’s Dasma Bayan', period: '2022 – 2026' }]

function Entries({ title, items }: { title: string; items: { title: string; detail: string; period: string }[] }) {
  return (
    <div data-reveal className="rise mt-10">
      <h2 className="type-wide text-lg font-[720] text-ink">{title}</h2>
      <ul className="mt-4 space-y-5">
        {items.map((item) => (
          <li key={item.title}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-sm font-semibold text-ink">{item.title}</p>
              <p className="text-xs text-muted">{item.period}</p>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted">{item.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function JohnDelacruzProfile() {
  return (
    <div className="mx-auto max-w-4xl px-6 pb-16 sm:pb-24 pt-12 sm:px-10">
      <BackLink to="/team">The team</BackLink>

      <div className="mt-8 flex items-center gap-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-action text-xl font-bold text-white">
          JD
        </div>
        <div>
          <h1 className="type-wide text-[2.2rem] font-[760] leading-tight text-ink">John Peterson Delacruz</h1>
          <p className="mt-1 text-base text-muted">Marketing and Finance</p>
        </div>
      </div>

      <Panel reveal className="mt-8">
        <h2 className="type-wide text-lg font-[720] text-ink">About</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          John works on marketing and finance at Vertex Systems. A Business Management student majoring in Finance at
          Cavite State University, John brings coursework in budgeting, financial reporting and risk management, graphic
          design skills, and several years of customer-facing work.
        </p>
      </Panel>

      <div data-reveal className="rise mt-8">
        <h2 className="type-wide text-lg font-[720] text-ink">Skills and coursework</h2>
        <div className="mt-4 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {skillGroups.map((group) => (
            <div key={group.category}>
              <h3 className="text-sm font-semibold text-ink">{group.category}</h3>
              <ul className="mt-3 space-y-2">
                {group.items.map((item) => (
                  <li key={item} className="text-sm text-ink">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <Entries title="Education" items={education} />
      <Entries title="Affiliations" items={affiliations} />
      <Entries title="Seminars and events" items={seminars} />
      <Entries title="Experience" items={experience} />

      <Panel reveal className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="type-wide text-lg font-[720] text-ink">Want to work with the team?</p>
          <p className="mt-1 text-sm text-muted">Reach out through Vertex Systems.</p>
        </div>
        <CtaButton to={inquiryPath()} size="sm" className="shrink-0">
          Discuss your project
        </CtaButton>
      </Panel>
    </div>
  )
}
