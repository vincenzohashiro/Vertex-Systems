import { BackLink, Panel } from '../../components/marketing/site'
import CtaButton from '../../components/marketing/CtaButton'
import { inquiryPath } from '../../data/marketing'

// From Jason's CV. His phone number, personal email and home address are left
// out on purpose: this page is public.
const skillGroups = [
  {
    category: 'Leads & Sales',
    items: [
      'Inbound and outbound lead handling',
      'Lead qualification and nurturing',
      'Cold calling and email outreach',
      'Sales follow-up and closing support',
    ],
  },
  {
    category: 'Accounts & Clients',
    items: [
      'Client relationship management',
      'CRM and pipeline management',
      'Customer service',
      'Administrative and clerical support',
    ],
  },
  {
    category: 'Web Development',
    items: ['HTML5, CSS3 and JavaScript', 'Responsive design', 'WordPress', 'Landing pages', 'Basic SEO'],
  },
  {
    category: 'Working Style',
    items: ['Critical thinking and problem solving', 'Time management', 'Public speaking'],
  },
]

const tools = ['CRM tools', 'Google Workspace', 'MS Office', 'WordPress']
const languages = ['English', 'Filipino', 'Cebuano']

const experience = [
  {
    title: 'Account and Leads Manager, Vertex Systems',
    period: '2025 – Present',
    bullets: [
      'Responds to inbound leads, identifies what each client needs and qualifies prospects.',
      'Runs outbound outreach through calls, emails and follow-ups.',
      'Keeps lead and account records accurate, and tracks every prospect through the pipeline.',
      'Answers client inquiries and resolves concerns quickly.',
      'Coordinates with the rest of the team to deliver solutions, and reports on lead activity and results.',
    ],
  },
  {
    title: 'Web Developer, Independent Projects',
    period: 'Freelance',
    bullets: [
      'Builds and maintains responsive websites and landing pages using HTML, CSS and JavaScript.',
      'Turns client requirements into clean layouts and revises them based on feedback.',
      'Improves page speed, mobile usability and basic on-page SEO.',
    ],
  },
  {
    title: 'Affiliate Marketer, Independent',
    period: 'Q2 – Q3 2025',
    bullets: ['Promoted partner products online and tracked link performance to improve conversions.'],
  },
  {
    title: 'Waiter, Sky Water Park',
    period: '4 months',
    bullets: ['Served guests, took orders and handled requests in a fast-paced, high-volume setting.'],
  },
  {
    title: 'Waiter (On-the-Job Training), Sunburst',
    period: '1 month',
    bullets: ['Supported dining service while learning professional guest-service standards.'],
  },
]

function TagPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <Panel>
      <p className="type-wide text-lg font-[720] text-ink">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="rounded-[3px] border border-line px-2 py-0.5 text-sm text-ink">
            {item}
          </span>
        ))}
      </div>
    </Panel>
  )
}

export default function JasonSemenseProfile() {
  return (
    <div className="mx-auto max-w-4xl px-6 pb-16 sm:pb-24 pt-12 sm:px-10">
      <BackLink to="/team">The team</BackLink>

      <div className="mt-8 flex items-center gap-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-action text-xl font-bold text-white">
          JS
        </div>
        <div>
          <h1 className="type-wide text-[2.2rem] font-[760] leading-tight text-ink">Jason P. Semense</h1>
          <p className="mt-1 text-base text-muted">Account and Leads Manager</p>
        </div>
      </div>

      <Panel reveal className="mt-8">
        <p className="type-wide text-lg font-[720] text-ink">About</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Jason handles inbound and outbound leads at Vertex Systems, from first contact and qualification through
          follow-up and handover to sales. With hands-on web development experience and a customer-service background in
          hospitality, Jason combines clear communication, organized pipeline management and technical know-how to build
          strong client relationships.
        </p>
      </Panel>

      <div data-reveal className="rise mt-8">
        <p className="type-wide text-lg font-[720] text-ink">Skills</p>
        <div className="mt-4 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {skillGroups.map((group) => (
            <div key={group.category}>
              <p className="text-sm font-semibold text-ink">{group.category}</p>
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

      <div data-reveal className="rise mt-10">
        <p className="type-wide text-lg font-[720] text-ink">Experience</p>
        <div className="mt-4 space-y-6">
          {experience.map((role) => (
            <div key={role.title}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-sm font-semibold text-ink">{role.title}</p>
                <p className="text-xs text-muted">{role.period}</p>
              </div>
              <ul className="mt-2 space-y-1.5">
                {role.bullets.map((bullet) => (
                  <li key={bullet} className="text-sm leading-relaxed text-muted">
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div data-reveal className="rise mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TagPanel title="Tools" items={tools} />
        <TagPanel title="Languages" items={languages} />
      </div>

      <Panel reveal className="mt-4">
        <p className="type-wide text-lg font-[720] text-ink">Education</p>
        <p className="mt-3 text-sm font-medium text-ink">Benedicto College</p>
        <p className="text-sm text-muted">Senior High School, and first year of college</p>
      </Panel>

      <Panel reveal className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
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
