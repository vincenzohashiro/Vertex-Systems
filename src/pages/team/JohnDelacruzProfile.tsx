import { BackLink, Panel } from '../../components/marketing/site'
import CtaButton from '../../components/marketing/CtaButton'

const skillGroups = [
  {
    category: 'General Virtual Assistant',
    items: ['Email management', 'Calendar management', 'Research & data entry', 'Task organization', 'Online research and information gathering'],
  },
  {
    category: 'Social Media Management',
    items: ['Scheduling posts', 'Creating basic graphics', 'Content creation', 'Trend spotting', 'Multi-platform management', 'Video editing (vlogs, reels, clips)'],
  },
  {
    category: 'Graphic Design',
    items: ['Digital products', 'Logo design', 'Brochures', 'Infographics'],
  },
  {
    category: 'Online Tutoring / Assistance',
    items: ['Helping with basic academic tasks or lessons', 'Teaching language or soft skills'],
  },
  {
    category: 'Transcription & Captioning',
    items: ['Transcribing audio files', 'Creating captions for videos'],
  },
]

const tools = [
  'Google Workspace',
  'Canva',
  'CapCut',
  'ChatGPT',
  'Notion',
  'Shopify',
  'Pinterest',
]

const platforms = ['Instagram', 'Facebook', 'WhatsApp', 'Discord', 'Messenger', 'Telegram']

export default function JohnDelacruzProfile() {
  return (
    <div className="mx-auto max-w-4xl px-6 pb-24 pt-12 sm:px-10">
      <BackLink to="/team">The team</BackLink>

      <div className="mt-8 flex items-center gap-5">
        <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold bg-action text-white`}>
          JD
        </div>
        <div>
          <h1 className="type-wide text-[2.2rem] font-[760] leading-tight text-ink">John Peterson Delacruz</h1>
          <p className="mt-1 text-base text-muted">Design &amp; Marketing</p>
        </div>
      </div>

      <p className="mt-6 max-w-2xl text-lg italic leading-relaxed text-muted">
        &ldquo;Your virtual assistant, focused on making your success my priority.&rdquo;
      </p>

      <Panel className="mt-8">
        <p className="type-wide text-lg font-[720] text-ink">About</p>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            John is a virtual assistant and creative from the Philippines with a strong foundation in organization,
            communication, and creative tools. Over the past four years John has built a workflow around Google Workspace,
            and more recently, web design and Canva, with hands-on experience in CapCut for editing reels and video clips,
            social media management, and administrative support.
          </p>
          <p>Clients describe John as positive, driven, and eager to explore new possibilities.</p>
        </div>
      </Panel>

      <div className="mt-8">
        <p className="type-wide text-lg font-[720] text-ink">Skill &amp; Expertise</p>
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

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Panel>
          <p className="type-wide text-lg font-[720] text-ink">Tools</p>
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
        <Panel>
          <p className="type-wide text-lg font-[720] text-ink">Platforms</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {platforms.map((platform) => (
              <span
                key={platform}
                className="rounded-[3px] border border-line px-2 py-0.5 text-sm text-ink"
              >
                {platform}
              </span>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="type-wide text-lg font-[720] text-ink">Want to work with the team?</p>
          <p className="mt-1 text-sm text-muted">Reach out through Vertex Systems, no separate handoffs.</p>
        </div>
        <CtaButton to="/" state={{ scrollTo: 'contact' }} size="sm" className="shrink-0">
          Start a Project
        </CtaButton>
      </Panel>
    </div>
  )
}
