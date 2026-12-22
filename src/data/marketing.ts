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
    title: 'Project Eden',
    url: 'https://project-eden.online/',
    category: 'Online Store + Community Website',
    description:
      'Website for a Minecraft custom model shop and its game server. Visitors browse the models, see how to order, read reviews and answers to common questions, sign in to an account and join the community on Discord.',
    tags: ['Online Store', 'Accounts', 'Discord Community'],
    status: 'live',
    screenshot: '/projects/project-eden.png',
  },
]

// Archived: not currently shown in Client Work. Restore by moving back into clientWork.
export const archivedClientWork: ClientWorkItem[] = [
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
  /** Ownership and non-commercial notice, shown on the case study. */
  notice: string
  architecture: string[]
  integrations: IntegrationNode[]
  highlights: string[]
  screenshot?: string
}

export const flagshipProject: FlagshipProject = {
  title: 'Zelvaria',
  url: 'https://zelvaria.world/',
  caseStudyPath: '/work/zelvaria',
  classification: 'Case study · Non-commercial demonstration',
  tagline: 'A case study in building a full-stack game community website.',
  description:
    'A non-commercial demonstration of the website and the systems behind it: a database-backed application, a checkout flow, and connections to Discord, a VPS and a game host. It runs on sample data and nothing on it is for sale.',
  role:
    'Vertex Systems designed and built the website: the frontend, the backend logic, the database, the checkout flow and the connections to community and server infrastructure. It is kept online as a technical demonstration, not as a commercial product.',
  whyItMatters:
    'We document it because it shows the engineering in one place: how the interface, application logic, database, third-party services and servers fit together.',
  notice:
    'This page is a non-commercial case study of website design and development. The Zelvaria name and game world belong to their respective owner and are mentioned only to identify the project. No partnership, sponsorship or endorsement is implied, and Vertex Systems does not sell any Zelvaria product or service.',
  architecture: [
    'User',
    'Zelvaria Web Application',
    'Player Pipeline Registration',
    'Supabase & Backend Logic',
    'Discord Invite',
    'Unique Profile Tracker & Minecraft Account Link',
  ],
  integrations: [
    { icon: CreditCard, title: 'PayMongo', description: 'Checkout integration, shown with sample data.' },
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
  { step: 'Discover', description: 'Understand how the business runs today, and where time and information get lost.' },
  { step: 'Design', description: 'Map the whole system, including how it fits the tools you already use, before writing code.' },
  { step: 'Build', description: 'Develop the application, platform or website, and show you progress along the way.' },
  { step: 'Integrate', description: 'Connect it to your existing platforms, databases and services.' },
  { step: 'Automate', description: 'Take the repetitive steps off your team wherever the workflow allows it.' },
  { step: 'Support', description: 'Stay involved after launch, and extend the system as the business grows.' },
]

// Matches the real people in teamMembers below: only add a role here when
// someone actually joins.
export interface KeyStat {
  value: string
  label: string
}

// Shown in the Hero (compact) and again in StatBand (larger, mid-page) —
// one source so the two spots can't drift out of sync.
export const keyStats: KeyStat[] = [
  { value: '6+', label: 'systems shipped to production' },
  { value: '<48h', label: 'typical first-response time' },
]

export const teamRoles = ['Systems & Automation', 'Marketing and Finance', 'Account and Leads Manager']

export const teamBlurb =
  'The people who design, build and look after the systems our clients run on. ' +
  'We work with each client from first conversation to launch, and scale with them as they grow.'

// ---- Redesign (Dec 2026) ----------------------------------------------------

/** Brand wording used in more than one place. */
export const brand = {
  tagline: 'Build. Operate. Grow.',
  positioning: 'Technology, business operations outsourcing and digital marketing',
}

/** The Home hero's system trace: one customer inquiry moving through connected systems. */
export interface TraceNode {
  layer: string
  detail: string
}

export const systemTrace: TraceNode[] = [
  { layer: 'Website', detail: 'A customer books, orders or sends an inquiry' },
  { layer: 'CRM', detail: 'The lead is saved and given an owner' },
  { layer: 'Automation', detail: 'Follow-ups and tasks are created for the team' },
  { layer: 'Operations', detail: 'Staff see the booking, order or job' },
  { layer: 'Payments', detail: 'Payment is taken and matched to the record' },
  { layer: 'Reporting', detail: 'You see the results in one dashboard' },
]

/** "Solutions": the core services, grouped into software, systems and hardware. */
export interface CapabilityLayer {
  name: string
  summary: string
  /** topic: which inquiry form choice the service preselects. */
  services: { name: string; description: string; topic: string }[]
  tools: string[]
}

export const capabilityLayers: CapabilityLayer[] = [
  {
    name: 'Software',
    summary: 'What your customers and staff open and use.',
    services: [
      {
        name: 'Custom software development',
        topic: 'Custom software',
        description: 'Web applications, business platforms and internal management systems built around how you work.',
      },
      {
        name: 'Web development',
        topic: 'Website',
        description: 'Professional websites, booking flows, checkout, member accounts and digital platforms.',
      },
      {
        name: 'Mobile apps',
        topic: 'Custom software',
        description: 'Native Android apps that connect to your systems or devices.',
      },
    ],
    tools: ['React', 'TypeScript', 'Tailwind', 'Kotlin', 'Jetpack Compose', 'WordPress', 'Figma'],
  },
  {
    name: 'Systems',
    summary: 'What runs the business behind the screen.',
    services: [
      {
        name: 'Business process automation',
        topic: 'Business automation',
        description: 'Lead capture, follow-ups, approvals and other repetitive steps handled automatically.',
      },
      {
        name: 'CRM and business systems',
        topic: 'CRM or business system',
        description: 'CRM setup and customization, point of sale, inventory and day-to-day operations in one place.',
      },
      {
        name: 'API and systems integration',
        topic: 'Integrations',
        description: 'Your platforms, databases, payments and third-party services connected to each other.',
      },
      {
        name: 'AI and intelligent solutions',
        topic: 'AI solution',
        description: 'AI-assisted workflows, lead scoring and dashboards that help you decide faster.',
      },
    ],
    tools: ['Supabase', 'PostgreSQL', 'Node.js', 'Python', 'Make.com', 'Zapier', 'Monday.com', 'PayMongo', 'Stripe'],
  },
  {
    name: 'Hardware',
    summary: 'For when the system has to reach the physical world.',
    services: [
      {
        name: 'Connected devices',
        topic: 'Connected device',
        description: 'Microcontroller firmware, with Bluetooth links between the device and a phone.',
      },
      {
        name: 'Sensors and power',
        topic: 'Connected device',
        description: 'Motion, battery and power sensing, switching and protection.',
      },
      {
        name: 'On-device AI and prototyping',
        topic: 'Connected device',
        description: 'Small detection models that run on the device, tested part by part and documented.',
      },
    ],
    tools: ['ESP32', 'Arduino', 'Bluetooth LE', 'I2C sensors', 'Python'],
  },
]

/** Everyday events traced through the services above, in order. Step names must match a service name. */
export const solutionPaths: { label: string; summary: string; steps: string[] }[] = [
  {
    label: 'A customer orders online',
    summary: 'The website takes the order, the payment is matched to it, stock is updated, and staff see it on their own screen.',
    steps: [
      'Web development',
      'API and systems integration',
      'CRM and business systems',
      'Custom software development',
    ],
  },
  {
    label: 'A new inquiry comes in',
    summary: 'The website captures the inquiry, the CRM saves it, AI scores the lead, and the follow-up is created for your team.',
    steps: [
      'Web development',
      'CRM and business systems',
      'AI and intelligent solutions',
      'Business process automation',
    ],
  },
  {
    label: 'A device detects a problem',
    summary: 'A sensor takes the reading, the model on the device flags it, Bluetooth sends it on, and the phone app shows the alert.',
    steps: ['Sensors and power', 'On-device AI and prototyping', 'Connected devices', 'Mobile apps'],
  },
]

/** Choices on the inquiry form. Links preselect one with inquiryPath(topic). */
export const inquiryTopics = [
  'Custom software',
  'Website',
  'Business automation',
  'CRM or business system',
  'Integrations',
  'AI solution',
  'Connected device',
  'Something else',
]

/** The Contact page, optionally with one "Service Required" choice ticked (see serviceOptions in divisions.ts). */
export const inquiryPath = (service?: string) => (service ? `/contact?service=${encodeURIComponent(service)}` : '/contact')

export const inquiryFacts = [
  'You get one point of contact from the first message.',
  'We reply within 48 hours with next steps.',
  'A short call comes first. No obligation.',
]

/** Who we build for. These are the markets we serve, not a list of past clients. */
export const industries = [
  { name: 'Construction and engineering', need: 'Projects, sites and documents tracked in one place' },
  { name: 'Logistics and transportation', need: 'Orders, dispatch and status updates that stay in sync' },
  { name: 'Real estate and property management', need: 'Inquiries, viewings and tenants managed without spreadsheets' },
  { name: 'Manufacturing and distribution', need: 'Inventory, orders and reporting connected end to end' },
  { name: 'Marketing agencies', need: 'Leads, campaigns and client reporting in one view' },
  { name: 'Professional services', need: 'Bookings, clients and follow-ups that run themselves' },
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
    role: 'Marketing and Finance',
    accent: 'emerald',
    tagline: 'Finance, budgeting and marketing, with an eye for detail.',
  },
  {
    slug: 'jason-semense',
    name: 'Jason P. Semense',
    role: 'Account and Leads Manager',
    accent: 'amber',
    tagline: 'Your first point of contact, from inquiry to follow-up.',
  },
]
