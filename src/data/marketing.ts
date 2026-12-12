import {
  CalendarCheck,
  CreditCard,
  Code2,
  Database,
  Gamepad2,
  Globe,
  LayoutDashboard,
  MessageSquare,
  Server,
  ShoppingCart,
  Users,
  Workflow,
  Zap,
  type LucideIcon,
} from 'lucide-react'

export interface WhatWeBuildItem {
  icon: LucideIcon
  title: string
  description: string
}

export const whatWeBuild: WhatWeBuildItem[] = [
  { icon: Globe, title: 'Business Websites', description: 'Fast, modern sites that represent the business and convert visitors into leads.' },
  { icon: Code2, title: 'Custom Web Applications', description: 'Purpose-built software for workflows off-the-shelf tools can’t handle.' },
  { icon: Zap, title: 'Business Automation', description: 'Removing repetitive manual work with automated workflows and triggers.' },
  { icon: Workflow, title: 'CRM & Integrations', description: 'Systems for tracking leads, customers, and the relationships between them.' },
  { icon: Database, title: 'Database Systems', description: 'Reliable data foundations that scale with the business, not against it.' },
  { icon: CreditCard, title: 'Payment Integrations', description: 'Secure checkout, billing, and payment flows wired into existing systems.' },
]

// Real client work. Only verified details are included: what the site is,
// what it does, and a link to see it live. No fabricated tech stack, role,
// or results beyond what's been confirmed.
export type ProjectStatus = 'live' | 'unavailable'

export interface ClientWorkItem {
  title: string
  url: string
  category: string
  description: string
  tags: string[]
  status: ProjectStatus
  screenshot?: string
}

export const clientWork: ClientWorkItem[] = [
  {
    title: 'A&B Barber Lounge 2',
    url: 'https://ab-barberlounge2.dk/',
    category: 'Business Website + Booking',
    description:
      'Business website and booking experience developed for a barbershop, giving customers an online presence and a direct path to book appointments.',
    tags: ['Business Website', 'Booking'],
    status: 'live',
    screenshot: '/projects/ab-barberlounge.png',
  },
  {
    title: 'Håreksperten',
    url: 'https://haareksperten.com/',
    category: 'Business Website + Consultation',
    description:
      'Professional website project for Håreksperten, a Danish hair-transplantation business serving customers seeking treatment in Istanbul. The site combines service information, treatment education, pricing, results, customer testimonials, and a structured consultation journey into a single customer-facing platform.',
    tags: ['Business Website', 'International', 'Consultation Flow', 'CRM System', 'Automated Lead Handler', 'Business Integrations'],
    status: 'live',
    screenshot: '/projects/haareksperten-website.png',
  },
  {
    title: 'Haareksperten KPI Dashboard',
    url: 'https://vincenzohashiro.github.io/New-KPI-Dasbhoard/',
    category: 'KPI & Revenue Dashboard',
    description:
      'A live KPI and revenue tracking dashboard built for Haareksperten, consolidating lead, sales, and aftercare data from Monday.com alongside Meta Ads and Google Ads performance into a single funnel and revenue view.',
    tags: ['Dashboard', 'Analytics', 'Integrations'],
    status: 'live',
    screenshot: '/projects/haareksperten-kpi-dashboard.png',
  },
  {
    title: 'Cruzader TKD',
    url: 'https://vincenzohashiro.github.io/Cruzader-TKD/',
    category: 'Local Business Website',
    description:
      'Business website built for a local Taekwondo school. Currently being redeployed, a preview will be added once it is back live.',
    tags: ['Business Website'],
    status: 'unavailable',
  },
  {
    title: 'Project Eden',
    url: 'https://project-eden.online/',
    category: 'Project Portfolio Entry',
    description: 'A project currently being documented. Details will be added once the scope is confirmed.',
    tags: [],
    status: 'unavailable',
  },
]

// Archived: not currently shown in Client Work. Restore by moving back into clientWork.
export const archivedClientWork: ClientWorkItem[] = [
  {
    title: 'Angel Creative Ads',
    url: 'https://angelcreativeads.com/',
    category: 'Business Website',
    description:
      'Business website developed for a performance marketing and lead generation agency, presenting its services clearly and giving prospective clients a direct path to get in touch.',
    tags: ['Business Website', 'Booking', 'Automated Lead Handler'],
    status: 'live',
    screenshot: '/projects/angel-creative-ads.png',
  },
]

export interface IntegrationNode {
  icon: LucideIcon
  title: string
  description: string
}

export interface FlagshipProject {
  title: string
  url: string
  caseStudyPath: string
  classification: string
  tagline: string
  description: string
  role: string
  whyItMatters: string
  architecture: string[]
  integrations: IntegrationNode[]
  highlights: string[]
  screenshot?: string
}

export const flagshipProject: FlagshipProject = {
  title: 'Zelvaria',
  url: 'https://zelvaria.world/',
  caseStudyPath: '/work/zelvaria',
  classification: 'Flagship Project · Full-Stack Capability Demonstration',
  tagline: 'A full-stack MMORPG community platform, not just a website.',
  description:
    'Zelvaria combines an immersive public-facing web experience with the systems that run a real community behind it: a database-backed application, payment processing, and external integrations connecting to Discord, VPS infrastructure, and game-host services.',
  role:
    'Designed and developed independently as a full-stack capability demonstration, covering the frontend experience, backend functionality, database integration, payment integration, community integration, and infrastructure connections. Not a client project or commercial deployment.',
  whyItMatters:
    'Zelvaria demonstrates the ability to build beyond a conventional marketing website: a custom web experience wired into database infrastructure, payment processing, community services, and external server infrastructure. It shows full-stack problem solving across the presentation layer, application logic, the database, third-party services, and infrastructure integrations, the same range of work a larger business system requires.',
  architecture: [
    'User',
    'Zelvaria Web Application',
    'Player Pipeline Registration',
    'Supabase & Backend Logic',
    'Discord Invite',
    'Unique Profile Tracker & Minecraft Account Link',
  ],
  integrations: [
    { icon: CreditCard, title: 'PayMongo', description: 'Payment processing integration for the platform.' },
    { icon: MessageSquare, title: 'Discord', description: 'Community integration connecting the platform to its Discord environment.' },
    { icon: Server, title: 'VPS', description: 'Server and infrastructure integration beyond static hosting.' },
    { icon: Gamepad2, title: 'Game Host', description: 'Integration with external game server infrastructure.' },
  ],
  highlights: [
    'Full-stack web application with a database-backed backend',
    'Supabase and PostgreSQL for data and application state',
    'PayMongo payment integration',
    'Discord community integration',
    'VPS infrastructure integration',
    'Game-host integration',
    'Responsive, custom-designed frontend and UI/UX',
  ],
  screenshot: '/projects/zelvaria.png',
}

export interface SystemCapabilityCategory {
  icon: LucideIcon
  title: string
  items: string[]
}

export const systemCapabilities: SystemCapabilityCategory[] = [
  {
    icon: Users,
    title: 'CRM Systems',
    items: ['Lead management', 'Customer management', 'Sales pipelines', 'Tasks', 'Activity tracking', 'Dashboards', 'Notifications'],
  },
  {
    icon: CalendarCheck,
    title: 'Booking Platforms',
    items: ['Online booking', 'Availability management', 'Customer records', 'Staff management', 'Calendar integration', 'Reminders'],
  },
  {
    icon: LayoutDashboard,
    title: 'Business Operations',
    items: ['Internal dashboards', 'Project management', 'Document handling', 'Reporting', 'Role-based access'],
  },
  {
    icon: Zap,
    title: 'Automation',
    items: ['Lead routing', 'CRM updates', 'Notifications', 'Follow-ups', 'Scheduling', 'Data synchronization', 'Workflow automation'],
  },
  {
    icon: Workflow,
    title: 'Integrations',
    items: ['REST APIs', 'Webhooks', 'CRM integrations', 'Database integrations', 'Third-party services'],
  },
  {
    icon: CreditCard,
    title: 'Payments',
    items: ['PayMongo', 'PayPal', 'Payment verification', 'Order and booking workflows', 'Payment notifications'],
  },
]

export interface TechCategory {
  category: string
  items: string[]
}

export const techStack: TechCategory[] = [
  { category: 'Frontend', items: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React.js', 'Tailwind'] },
  { category: 'Backend & Data', items: ['Node.js', 'Python', 'PHP', 'GoLang', 'Firebase', 'Supabase', 'PostgreSQL', 'MySQL'] },
  { category: 'Automation & Integrations', items: ['Make.com', 'Zapier', 'Monday.com', 'API Integrations', 'Webhooks', 'CRM Integrations'] },
  { category: 'Payments', items: ['PayMongo', 'PayPal', 'Stripe', 'Wise', 'E-Wallets'] },
  { category: 'Platforms & Tools', items: ['WordPress', 'GitHub', 'Figma', 'Adobe Photoshop', 'Canva', 'Adobe Premiere', 'GoDaddy', 'Lovable'] },
]

export type DemoStatus = 'Live' | 'Preview'
export type DemoAccent = 'blue' | 'emerald' | 'amber' | 'rose'

export interface SystemDemoItem {
  title: string
  description: string
  icon: LucideIcon
  href: string
  status: DemoStatus
  accent: DemoAccent
}

export const systemDemos: SystemDemoItem[] = [
  {
    title: 'CRM System',
    description: 'Leads, customers, appointments, tasks, and reporting in one place.',
    icon: Users,
    href: '/demo/crm',
    status: 'Live',
    accent: 'blue',
  },
  {
    title: 'Booking Platform',
    description: 'Online scheduling and appointment management for service businesses.',
    icon: CalendarCheck,
    href: '/systems/booking',
    status: 'Preview',
    accent: 'emerald',
  },
  {
    title: 'Operations Platform',
    description: 'Centralized dashboards for tracking day-to-day business operations.',
    icon: LayoutDashboard,
    href: '/systems/operations',
    status: 'Preview',
    accent: 'amber',
  },
  {
    title: 'Automation System',
    description: 'Custom workflows that eliminate repetitive manual work.',
    icon: Zap,
    href: '/systems/automation',
    status: 'Preview',
    accent: 'rose',
  },
  {
    title: 'POS System',
    description: 'Point of sale for staff: order taking, payment and inventory in one simple screen.',
    icon: ShoppingCart,
    href: '/systems/pos',
    status: 'Preview',
    accent: 'blue',
  },
]

export interface ProcessStep {
  step: string
  description: string
}

export const processSteps: ProcessStep[] = [
  { step: 'Discover', description: 'Understand the business, the workflow, and where it breaks down.' },
  { step: 'Design', description: 'Map out the system before writing a line of code.' },
  { step: 'Build', description: 'Develop the website, application, or platform.' },
  { step: 'Integrate', description: 'Connect it to the tools the business already runs on.' },
  { step: 'Automate', description: 'Remove the manual steps wherever the workflow allows it.' },
  { step: 'Support', description: 'Stay involved after launch as the business changes.' },
]

// Matches the 2 real people in teamMembers below — don't add a third role
// here unless a third team member actually joins.
export interface KeyStat {
  value: string
  label: string
}

// Shown in the Hero (compact) and again in StatBand (larger, mid-page) —
// one source so the two spots can't drift out of sync.
export const keyStats: KeyStat[] = [
  { value: '3', label: 'specialists, no account managers' },
  { value: '6+', label: 'systems shipped to production' },
  { value: '<48h', label: 'typical first-response time' },
]

export const teamRoles = ['Systems & Automation', 'Design & Marketing']

export const teamBlurb =
  'Vertex Systems is a small, technical team that designs and builds the software businesses run on. ' +
  'We work directly with each client from first conversation to launch, and stay involved after: ' +
  'no account managers, no handoffs.'

// ---- Redesign (Dec 2026) ----------------------------------------------------

/** The Home hero's system trace: one node per layer we build, each with real proof. */
export interface TraceNode {
  layer: string
  proof: string
}

export const systemTrace: TraceNode[] = [
  { layer: 'Sensors', proof: 'Motion and battery sensing on the Smart Power Bank' },
  { layer: 'Firmware', proof: 'ESP32 code that decides when to cut power or call for help' },
  { layer: 'Bluetooth', proof: 'Live status between the device and a phone, every 2 seconds' },
  { layer: 'Mobile app', proof: 'A native Android app for control and emergency texts' },
  { layer: 'Database', proof: 'Supabase and PostgreSQL behind our CRM and Zelvaria' },
  { layer: 'Website', proof: 'Sites and booking flows for businesses in Denmark and the Philippines' },
]

/** "What we build": three areas, each listing only capabilities we've shipped or are shipping. */
export interface CapabilityLayer {
  name: string
  summary: string
  items: string[]
  tools: string[]
}

export const capabilityLayers: CapabilityLayer[] = [
  {
    name: 'Software',
    summary: 'What your customers and staff open and use.',
    items: [
      'Business websites',
      'Booking and consultation flows',
      'Custom web applications',
      'Member accounts and profiles',
      'Payment checkout',
      'Native Android apps',
      'Interface and UX design',
    ],
    tools: ['React', 'TypeScript', 'Tailwind', 'Kotlin', 'Jetpack Compose', 'WordPress', 'Figma'],
  },
  {
    name: 'Systems',
    summary: 'What runs the business behind the screen.',
    items: [
      'CRMs with leads, customers, tasks and reporting',
      'Automated lead capture and follow-ups',
      'Lead-finding and scoring pipelines',
      'KPI and revenue dashboards',
      'Point-of-sale: orders, payments and inventory',
      'Workflow automation between your tools',
      'Databases with access control',
      'Payment processing and verification',
      'API, webhook and third-party integrations',
    ],
    tools: ['Supabase', 'PostgreSQL', 'Node.js', 'Python', 'Make.com', 'Zapier', 'Monday.com', 'PayMongo', 'Stripe'],
  },
  {
    name: 'Hardware',
    summary: 'What you can hold.',
    items: [
      'Microcontroller firmware',
      'Sensor integration: motion, battery and power',
      'Power switching and battery protection',
      'Bluetooth links between device and phone',
      'Fall and impact detection',
      'Small AI models that run on the device',
      'Prototyping, part-by-part testing and wiring docs',
    ],
    tools: ['ESP32', 'Arduino', 'Bluetooth LE', 'I2C sensors', 'Python'],
  },
]

/** Featured client project. The client is private: no name, no contract figures. */
export interface DeviceFeature {
  name: string
  description: string
}

export interface ProjectMilestone {
  date: string
  title: string
  detail: string
  state: 'done' | 'current' | 'next'
}

export const powerBank = {
  title: 'AI Smart Power Bank',
  path: '/work/smart-power-bank',
  client: 'Private client, Philippines',
  status: 'In development',
  delivery: 'January 2027',
  ourPart: 'Device hardware, firmware, Android app, detection model and documentation',
  summary:
    'A power bank that looks after the phone it charges and the person carrying it. It stops charging at a limit you set, keeps an emergency reserve, and if it detects a fall, counts down and texts your emergency contacts with your location unless you cancel.',
  features: [
    {
      name: 'Smart charging',
      description: 'Stops charging your phone at a limit you choose (80% by default) and starts again once it drops 5% below, to protect the phone battery.',
    },
    {
      name: 'Charging schedule',
      description: 'Only powers the USB port inside a time window you set, such as 10 pm to 6 am.',
    },
    {
      name: 'Emergency power reserve',
      description: 'Holds back the last part of the pack (15% by default) so there is power left when it matters.',
    },
    {
      name: 'Emergency SOS',
      description: 'Watches for a hard impact followed by stillness, the pattern of a fall or crash. Holding the button for 3 seconds triggers it by hand.',
    },
    {
      name: 'Emergency countdown',
      description: 'Beeps and counts down (30 seconds by default) so you can cancel with the button or the app if you are fine.',
    },
    {
      name: 'Location sharing',
      description: 'If nobody cancels, the phone texts your emergency contacts with a map link to where you are.',
    },
    {
      name: 'Mobile app control',
      description: 'An Android app shows both batteries and sets the output, charge limit, reserve, schedule and contacts.',
    },
    {
      name: 'AI-assisted detection',
      description: 'A small model trained on motion recorded from the device itself, running on the ESP32, to tell a real fall from a bump.',
    },
  ] satisfies DeviceFeature[],
  chain: [
    { layer: 'Sensors', detail: 'MPU6050 motion sensor, MAX17048 battery gauge' },
    { layer: 'Firmware', detail: 'ESP32 decides when to switch the USB output and when to raise an alarm' },
    { layer: 'Bluetooth LE', detail: 'Status every 2 seconds, commands and events in a plain-text protocol' },
    { layer: 'Android app', detail: 'Controls, alerts and a background service that keeps listening' },
    { layer: 'Text message', detail: 'Emergency contacts get a map link to the phone’s location' },
  ],
  hardware: [
    'ESP32 microcontroller',
    'MPU6050 motion sensor',
    'MAX17048 battery fuel gauge',
    'MOSFET switch on the USB output',
    'Buzzer, button and status light',
    'Two 18650 cells in a power bank board',
  ],
  milestones: [
    {
      date: 'Dec 2',
      title: 'Kickoff',
      detail: 'Scope agreed, parts ordered, firmware v0.1, part tests and wiring docs written.',
      state: 'done',
    },
    {
      date: 'Dec 14',
      title: 'Parts tested',
      detail: 'Every part proven on its own on real hardware before assembly.',
      state: 'current',
    },
    {
      date: 'Jan 4',
      title: 'Development build',
      detail: 'Assembled circuit, Android app v1, smart charging, reserve, impact detection and countdown.',
      state: 'next',
    },
    {
      date: 'Jan 15',
      title: 'Final delivery',
      detail: 'Schedule, texts with location, background SOS, the detection model, enclosure and documentation.',
      state: 'next',
    },
  ] satisfies ProjectMilestone[],
}

export type TeamAccent = 'blue' | 'emerald' | 'amber'

export interface TeamMember {
  slug: string
  name: string
  role: string
  accent: TeamAccent
  tagline: string
}

export const teamMembers: TeamMember[] = [
  {
    slug: 'vincent-mangalili',
    name: 'Vincent Andrew Mangalili',
    role: 'Systems & Automation',
    accent: 'blue',
    tagline: 'Automation Specialist · Operations Specialist · Full-Stack Developer',
  },
  {
    slug: 'john-peterson-delacruz',
    name: 'John Peterson Delacruz',
    role: 'Design & Marketing',
    accent: 'emerald',
    tagline: 'Focused on making your success the priority.',
  },
]
