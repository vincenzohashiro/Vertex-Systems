import { ExternalLink } from 'lucide-react'
import { BackLink, Panel } from '../../components/marketing/site'
import CtaButton from '../../components/marketing/CtaButton'
import { inquiryPath } from '../../data/marketing'

const skillGroups = [
  {
    category: 'Automation & Operations',
    items: ['Workflow automation', 'CRM management', 'Process optimization', 'SOP documentation', 'Operational support'],
  },
  {
    category: 'Automation Platforms',
    items: ['Monday.com', 'Make.com', 'Zapier'],
  },
  {
    category: 'Full-Stack Development',
    items: ['HTML', 'CSS', 'JavaScript', 'React.js', 'Node.js', 'Python', 'Firebase'],
  },
  {
    category: 'Development & Design Tools',
    items: ['Visual Studio Code', 'WordPress', 'Figma', 'Adobe Photoshop', 'GitHub'],
  },
]

const tools = ['Google Workspace', 'Microsoft 365', 'Slack', 'Microsoft Teams', 'Zoom', 'Trello']

const experience = [
  {
    title: 'Freelance Automation & Full-Stack Developer',
    period: 'Q2 2025 – Present',
    bullets: [
      'Developed workflow automations using Make.com, Zapier, and Monday.com to streamline operational and administrative processes.',
      'Built and managed automation pipelines integrating forms, notifications, scheduling systems, and CRM workflows.',
      'Developed responsive full-stack web applications using React.js, Node.js, Firebase, HTML, CSS, and JavaScript.',
      'Built and deployed business websites, booking systems, and operational platforms for clients.',
      'Created SOP documentation and workflow systems to improve onboarding and operational consistency.',
    ],
  },
  {
    title: 'Virtual Assistant – Web Development & Operations Support',
    period: 'Q3 2023 – Q1 2024',
    bullets: [
      'Supported business operations through workflow coordination, documentation, and administrative management.',
      'Assisted with CMS updates, content organization, and digital asset management.',
      'Developed SOPs and operational documentation to improve onboarding and internal process efficiency.',
    ],
  },
  {
    title: 'Affiliate Marketing & Client Relations',
    period: 'Q1 2024 – Q3 2024',
    bullets: [
      'Maintained client communication and relationship management with international customers.',
      'Consistently exceeded sales performance targets while improving customer retention.',
    ],
  },
]

const projects = [
  {
    title: 'Europe-Based Hair Transplant & Hair Industry Platforms',
    description: 'Developed and supported websites, booking systems, and operational workflows for hair transplant and hair industry businesses serving European markets.',
  },
  {
    title: 'North American Construction & Dental Clinic Projects',
    description: 'Supported digital projects for construction companies and dental clinics across North America, including website support and workflow organization.',
  },
  {
    title: 'Workflow Automation Systems',
    description: 'Built operational workflows integrating CRM systems, scheduling tools, forms, and notifications using Make.com and Zapier.',
  },
  {
    title: 'Full-Stack Library Management System',
    description: 'Developed a full-stack resource management application using Firebase, JavaScript, HTML, and CSS.',
  },
  {
    title: 'E-Commerce Website Development',
    description: 'Designed and deployed responsive e-commerce websites optimized for user experience and performance.',
  },
]

export default function VincentMangaliliProfile() {
  return (
    <div className="mx-auto max-w-4xl px-6 pb-16 sm:pb-24 pt-12 sm:px-10">
      <BackLink to="/team">The team</BackLink>

      <div className="mt-8 flex items-center gap-5">
        <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold bg-action text-white`}>
          VM
        </div>
        <div>
          <h1 className="type-wide text-[2.2rem] font-[760] leading-tight text-ink">Vincent Andrew Mangalili</h1>
          <p className="mt-1 text-base text-muted">Systems &amp; Automation</p>
        </div>
      </div>

      <p className="mt-6 max-w-2xl text-base text-muted">
        Automation Specialist · Operations Specialist · Full-Stack Developer
      </p>

      <Panel reveal className="mt-6">
        <p className="type-wide text-lg font-[720] text-ink">About</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Automation and Operations Specialist with experience in workflow automation, CRM management, business
          operations support, and full-stack web development. Skilled in building scalable automations using
          Make.com, Zapier, and Monday.com to improve operational efficiency and streamline internal processes.
          Experienced in developing responsive web applications, supporting digital operations, and implementing
          workflow systems across multiple platforms.
        </p>
        <a
          href="https://vincenzohashiro.github.io/Personal-Website/"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-vblue transition-colors hover:text-ink"
        >
          Personal Website <ExternalLink size={14} />
        </a>
      </Panel>

      <div data-reveal className="rise mt-10">
        <p className="type-wide text-lg font-[720] text-ink">Technical Skills</p>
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

      <Panel reveal className="mt-8">
        <p className="type-wide text-lg font-[720] text-ink">Collaboration Tools</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {tools.map((tool) => (
            <span
              key={tool}
              className="rounded-[3px] border border-line px-2 py-0.5 text-sm text-ink"
            >
              {tool}
            </span>
          ))}
        </div>
      </Panel>

      <div data-reveal className="rise mt-10">
        <p className="type-wide text-lg font-[720] text-ink">Professional Experience</p>
        <div className="mt-4 space-y-6">
          {experience.map((role) => (
            <div key={role.title}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-sm font-semibold text-ink">{role.title}</p>
                <p className="text-xs text-slate-400">{role.period}</p>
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

      <div data-reveal className="rise mt-10">
        <p className="type-wide text-lg font-[720] text-ink">Projects</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <Panel key={project.title}>
              <p className="text-sm font-semibold text-ink">{project.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{project.description}</p>
            </Panel>
          ))}
        </div>
      </div>

      <div data-reveal className="rise mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Panel>
          <p className="type-wide text-lg font-[720] text-ink">Education</p>
          <div className="mt-3 space-y-3 text-sm text-muted">
            <div>
              <p className="font-medium text-ink">National University Dasmariñas</p>
              <p className="text-xs text-slate-400">BS Information Technology · Expected 2026</p>
              <p className="mt-1 text-xs">Best Website Award, STI Software Fair · Academic Excellence Recognition</p>
            </div>
            <div>
              <p className="font-medium text-ink">STI Colleges</p>
              <p className="text-xs text-slate-400">Senior High School, ICT Strand · 2020 – 2022</p>
              <p className="mt-1 text-xs">Graduated with Academic Excellence</p>
            </div>
          </div>
        </Panel>
        <Panel>
          <p className="type-wide text-lg font-[720] text-ink">Certifications</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>DICT Basic Cybersecurity Certificate</li>
            <li>Google Ads AI Marketing</li>
          </ul>
        </Panel>
      </div>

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
