// Website content for the Build. Operate. Grow. structure (Dec 2026): the three
// divisions, the integrated offer, About and Contact. Kept apart from the
// components so the wording can be edited in one place.

export type DivisionKey = 'technologies' | 'operations' | 'marketing'

export interface ServiceItem {
  name: string
  description: string
}

export interface Division {
  key: DivisionKey
  path: string
  number: string
  name: string
  short: string
  verb: string
  tagline: string
  /** Home page description. */
  summary: string
  /** The order the services are listed on the Home page. */
  services: string[]
  explore: string
  page: {
    headline: string
    lede: string
    intro: string
    categories: { name: string; services: ServiceItem[] }[]
    problems: string[]
    stepsTitle: string
    steps: { step: string; description: string }[]
    engagement: { name: string; description: string }[]
    faq: { q: string; a: string }[]
  }
}

export const divisions: Division[] = [
  {
    key: 'technologies',
    path: '/technologies',
    number: '01',
    name: 'Vertex Technologies',
    short: 'Technologies',
    verb: 'We Build.',
    tagline: 'Technology that moves your business forward.',
    summary:
      'We design, develop, and integrate digital solutions that improve business processes and establish reliable digital infrastructure.',
    services: [
      'Website Development',
      'Custom Software Development',
      'Business Applications',
      'CRM Implementation',
      'Workflow Automation',
      'API & System Integrations',
      'Database & Dashboard Development',
      'Technical Support',
    ],
    explore: 'Explore Technologies',
    page: {
      headline: 'Technology Built Around Your Business.',
      lede: 'From websites and custom applications to automation and system integrations, we develop technology that supports the way your business operates.',
      intro:
        'Vertex Technologies is the build division of Vertex Systems. We design, develop and integrate the digital tools a business runs on: the website your customers find, the systems your staff work in every day, and the connections that keep information moving between them. Every project starts with how your business works today, so what we build fits your processes instead of forcing new ones.',
      categories: [
        {
          name: 'Websites and applications',
          services: [
            { name: 'Website Development', description: 'Fast, professional websites with booking, enquiry and checkout flows that turn visitors into customers.' },
            { name: 'Custom Software Development', description: 'Web applications built for workflows that off-the-shelf tools can’t handle.' },
            { name: 'Business Applications', description: 'Internal tools for your staff, such as point of sale, inventory, scheduling and job tracking.' },
          ],
        },
        {
          name: 'Systems and data',
          services: [
            { name: 'CRM Implementation', description: 'A CRM set up around your sales process, with leads, customers, tasks and reporting in one place.' },
            { name: 'API & System Integrations', description: 'Your website, CRM, payments and third-party platforms connected, so information is entered once.' },
            { name: 'Database & Dashboard Development', description: 'Reliable databases and live dashboards that show how the business is performing.' },
          ],
        },
        {
          name: 'Automation and support',
          services: [
            { name: 'Workflow Automation', description: 'Repetitive steps such as follow-ups, approvals and data entry handled automatically.' },
            { name: 'Technical Support', description: 'Maintenance, updates and fixes after launch, and help extending the system as you grow.' },
          ],
        },
      ],
      problems: [
        'Customer information is spread across spreadsheets, inboxes and chat threads.',
        'Staff spend hours typing the same data into different tools.',
        'Your website looks outdated or doesn’t bring in enquiries.',
        'Off-the-shelf software doesn’t fit how your business actually works.',
        'You can’t see sales or operational performance without building reports by hand.',
        'Your tools don’t talk to each other.',
      ],
      stepsTitle: 'How a technology project runs',
      steps: [
        { step: 'Discover', description: 'Understand how the business runs today, and where time and information get lost.' },
        { step: 'Design', description: 'Map the whole system, including how it fits the tools you already use, before writing code.' },
        { step: 'Build', description: 'Develop the application, platform or website, and show you progress along the way.' },
        { step: 'Integrate', description: 'Connect it to your existing platforms, databases and services.' },
        { step: 'Automate', description: 'Take the repetitive steps off your team wherever the workflow allows it.' },
        { step: 'Support', description: 'Stay involved after launch, and extend the system as the business grows.' },
      ],
      engagement: [
        { name: 'Project-based', description: 'A defined scope, such as a new website, a CRM setup or an integration, delivered against agreed milestones.' },
        { name: 'Ongoing development', description: 'A monthly arrangement for continuous improvements, new features and technical support.' },
        { name: 'Combined with other divisions', description: 'Pair technology with Operations or Marketing, so the systems we build are also run and filled by our team.' },
      ],
      faq: [
        {
          q: 'Do you work with the tools we already use?',
          a: 'Yes. Where it makes sense we connect to your existing platforms, such as your current website, payment provider or CRM, instead of replacing them.',
        },
        {
          q: 'How long does a project take?',
          a: 'It depends on the scope. A business website is usually a matter of weeks; custom systems take longer. We agree a timeline and milestones before work starts.',
        },
        {
          q: 'Will we be able to manage it ourselves?',
          a: 'Yes. We hand over access and documentation, and can train your team. If you prefer, we keep looking after it under an ongoing support arrangement.',
        },
        {
          q: 'What does it cost?',
          a: 'Pricing depends on the scope. After a short consultation we send a proposal with a clear price and timeline, with no obligation.',
        },
        {
          q: 'Do you work with businesses outside the Philippines?',
          a: 'Yes. We work remotely and already build for clients abroad.',
        },
      ],
    },
  },
  {
    key: 'operations',
    path: '/operations',
    number: '02',
    name: 'Vertex Operations',
    short: 'Operations',
    verb: 'We Operate.',
    tagline: 'Professional operational support for modern businesses.',
    summary:
      'We help businesses manage their daily operations through outsourced personnel, structured processes, and managed business functions.',
    services: [
      'Virtual Assistance',
      'Administrative Support',
      'Customer Support',
      'Lead Generation',
      'Appointment Setting',
      'Back-Office Management',
      'CRM Administration',
      'Recruitment Support',
      'E-commerce Operations',
      'Business Process Management',
    ],
    explore: 'Explore Operations',
    page: {
      headline: 'Your Operations. Professionally Managed.',
      lede: 'We provide outsourced business support and managed processes that help reduce administrative workloads, improve consistency, and keep daily operations running.',
      intro:
        'Vertex Operations is the outsourcing division of Vertex Systems. We provide trained personnel and managed processes for the work that keeps a business running day to day: answering customers, handling enquiries, keeping records up to date and supporting your team. Because we also build systems, our people work inside clear, documented workflows and the right tools from day one.',
      categories: [
        {
          name: 'Customer-facing',
          services: [
            { name: 'Customer Support', description: 'Replying to customer enquiries by email, chat and social media, to your standards.' },
            { name: 'Lead Generation', description: 'Researching and building qualified prospect lists for your sales team.' },
            { name: 'Appointment Setting', description: 'Contacting leads, qualifying their interest and booking meetings into your calendar.' },
          ],
        },
        {
          name: 'Administration',
          services: [
            { name: 'Virtual Assistance', description: 'Dedicated assistants for scheduling, email, research and everyday tasks.' },
            { name: 'Administrative Support', description: 'Data entry, document handling, reporting and other administrative work.' },
            { name: 'Back-Office Management', description: 'Order processing, records management and the routine work behind the scenes.' },
            { name: 'Recruitment Support', description: 'Posting roles, screening applicants and coordinating interviews.' },
          ],
        },
        {
          name: 'Managed functions',
          services: [
            { name: 'CRM Administration', description: 'Keeping your CRM clean and current: entering leads, updating statuses and removing duplicates.' },
            { name: 'E-commerce Operations', description: 'Product listings, order handling, stock updates and customer messages for online stores.' },
            { name: 'Business Process Management', description: 'Documenting, running and improving recurring processes, so they are done the same way every time.' },
          ],
        },
      ],
      problems: [
        'Enquiries wait too long for a reply, or are missed entirely.',
        'You or your key staff are buried in admin instead of running the business.',
        'Hiring and training in-house staff for every role is slow and costly.',
        'Leads come in, but nobody follows up consistently.',
        'Processes depend on one person remembering how things are done.',
        'Your CRM is out of date, so nobody trusts the numbers.',
      ],
      stepsTitle: 'How we take over a function',
      steps: [
        { step: 'Understand', description: 'We learn your business, your customers and the tasks you want to hand over.' },
        { step: 'Document', description: 'We map each process and agree the standards, tools and reporting.' },
        { step: 'Assign', description: 'We match trained personnel to your requirements and set up access to your tools.' },
        { step: 'Onboard', description: 'A supervised start, with close check-ins while the work settles in.' },
        { step: 'Run', description: 'Day-to-day delivery against the agreed processes, with regular reporting.' },
        { step: 'Improve', description: 'We look for steps to simplify or automate as the work matures.' },
      ],
      engagement: [
        { name: 'Dedicated personnel', description: 'One or more team members working on your business, on an agreed schedule.' },
        { name: 'Managed function', description: 'We take responsibility for a whole function, such as customer support or CRM administration, and report on results.' },
        { name: 'Project or seasonal support', description: 'Extra hands for a launch, a busy season or a one-off backlog.' },
      ],
      faq: [
        {
          q: 'What tasks can we outsource?',
          a: 'Most repeatable work that can be done remotely: customer messages, admin, lead generation, appointment setting, CRM updates and back-office tasks. If you’re unsure, describe the work and we’ll tell you honestly whether it suits outsourcing.',
        },
        {
          q: 'How do you keep our information secure?',
          a: 'Our personnel only get access to the tools and information their tasks need, and access is removed when the engagement ends. We are happy to work within your own security policies.',
        },
        {
          q: 'Can they work in our existing systems?',
          a: 'Yes. They work in your tools, such as your CRM, inbox or helpdesk. If you don’t have suitable systems yet, Vertex Technologies can set them up.',
        },
        {
          q: 'How do we know the work is being done?',
          a: 'You agree the reporting at the start: for example daily summaries, weekly reports or a shared dashboard.',
        },
        {
          q: 'Which hours can you cover?',
          a: 'We are based in the Philippines and can discuss working hours that overlap with your own time zone.',
        },
      ],
    },
  },
  {
    key: 'marketing',
    path: '/marketing',
    number: '03',
    name: 'Vertex Marketing',
    short: 'Marketing',
    verb: 'We Grow.',
    tagline: 'Digital marketing designed to generate opportunities.',
    summary:
      'We help businesses strengthen their digital presence, reach their target audiences, and generate customer enquiries through strategic marketing and advertising.',
    services: [
      'Social Media Management',
      'Facebook & Instagram Advertising',
      'Google Ads',
      'Lead Generation Campaigns',
      'Content Creation',
      'Creative Advertising',
      'Marketing Strategy',
      'Marketing Automation',
      'Campaign Analytics',
    ],
    explore: 'Explore Marketing',
    page: {
      headline: 'Reach More Customers. Create More Opportunities.',
      lede: 'We develop and manage digital marketing initiatives that help businesses increase visibility, generate enquiries, and improve customer acquisition.',
      intro:
        'Vertex Marketing is the growth division of Vertex Systems. We plan, create and manage digital marketing that brings in real enquiries, not just impressions. Because our other divisions can handle the enquiries and run the systems behind them, every campaign can be followed from the first click to the final sale.',
      categories: [
        {
          name: 'Social and content',
          services: [
            { name: 'Social Media Management', description: 'Planning, posting and community management across your social channels.' },
            { name: 'Content Creation', description: 'Posts, graphics, short videos and copy that explain what you do.' },
            { name: 'Creative Advertising', description: 'Ad visuals and copy, designed and tested to perform.' },
          ],
        },
        {
          name: 'Paid advertising',
          services: [
            { name: 'Facebook & Instagram Advertising', description: 'Campaigns on Meta’s platforms, aimed at the audiences most likely to buy.' },
            { name: 'Google Ads', description: 'Search and display campaigns that reach people already looking for what you offer.' },
            { name: 'Lead Generation Campaigns', description: 'Campaigns built around forms and offers that capture enquiries straight into your CRM.' },
          ],
        },
        {
          name: 'Strategy and measurement',
          services: [
            { name: 'Marketing Strategy', description: 'Who to reach, what to say, which channels to use and how to measure success.' },
            { name: 'Marketing Automation', description: 'Automated email and follow-up sequences for leads that aren’t ready to buy yet.' },
            { name: 'Campaign Analytics', description: 'Clear reporting on spend, enquiries and cost per lead, so you know what is working.' },
          ],
        },
      ],
      problems: [
        'You post on social media, but it doesn’t turn into enquiries.',
        'You’ve tried ads and couldn’t tell whether they paid off.',
        'Your brand looks inconsistent from one channel to the next.',
        'Leads from campaigns go cold before anyone follows up.',
        'You don’t have the time or in-house skills to market consistently.',
      ],
      stepsTitle: 'How a campaign runs',
      steps: [
        { step: 'Audit', description: 'We review your current presence, audience, competitors and past results.' },
        { step: 'Plan', description: 'We agree goals, channels, budget and how success will be measured.' },
        { step: 'Create', description: 'We produce the content, creatives and landing pages.' },
        { step: 'Launch', description: 'Campaigns go live with tracking in place from the first day.' },
        { step: 'Optimize', description: 'We test, adjust targeting and creatives, and move budget to what works.' },
        { step: 'Report', description: 'Regular reports on spend, enquiries and results, in plain language.' },
      ],
      engagement: [
        { name: 'Monthly management', description: 'Ongoing social media and advertising management on a monthly plan.' },
        { name: 'Campaign-based', description: 'A defined campaign for a launch, a promotion or a season.' },
        { name: 'Full funnel', description: 'We run the campaigns, Vertex Operations handles the enquiries, and the CRM tracks every lead to the sale.' },
      ],
      faq: [
        {
          q: 'Is the advertising budget part of your fee?',
          a: 'We agree this with you at the start. Ad spend paid to Meta or Google is usually kept separate from our management fee, so you always see exactly what the platforms charge.',
        },
        {
          q: 'How soon will we see results?',
          a: 'Paid advertising can bring enquiries within the first weeks; social media and content build up over months. We set realistic expectations before we start.',
        },
        {
          q: 'Do you guarantee a number of leads?',
          a: 'No honest agency can, because results depend on your market and your offer. We do commit to clear targets, transparent reporting and steady improvement.',
        },
        {
          q: 'Can you work with our existing pages and ad accounts?',
          a: 'Yes. We can take over your current accounts, so your history and audiences are kept.',
        },
      ],
    },
  },
]

export const divisionByKey = (key: DivisionKey) => divisions.find((d) => d.key === key)!

/* ---- Home ------------------------------------------------------------------ */

export const hero = {
  headline: ['Build.', 'Operate.', 'Grow.'],
  lead: 'Your business needs more than individual services. It needs systems that work together.',
  body: 'Vertex Systems combines technology, business operations outsourcing, and digital marketing to help businesses operate efficiently, serve customers, and grow.',
}

export const introduction = {
  title: 'More Than Technology. A Complete Business Solution.',
  paragraphs: [
    'Running a business requires more than having a website or advertising online. It requires connected systems, efficient operations, and a consistent way to reach customers.',
    'Vertex Systems brings these capabilities together through three specialized divisions.',
    'We help businesses build their infrastructure, manage their operations, and expand their market presence.',
  ],
}

export const integrated = {
  title: 'Everything Your Business Needs. Connected.',
  lede: ['Most businesses treat technology, operations, and marketing as separate functions.', 'Vertex connects them.'],
  needs: [
    { need: 'Build an online presence', solution: ['technologies'] },
    { need: 'Generate customer enquiries', solution: ['marketing'] },
    { need: 'Handle customer enquiries', solution: ['operations'] },
    { need: 'Manage customer information', solution: ['technologies', 'operations'] },
    { need: 'Automate repetitive processes', solution: ['technologies'] },
    { need: 'Improve customer acquisition', solution: ['marketing', 'operations'] },
    { need: 'Monitor business performance', solution: ['technologies', 'operations', 'marketing'] },
  ] satisfies { need: string; solution: DivisionKey[] }[],
  journeyTitle: 'From First Click to Completed Transaction.',
  journeyLede:
    'We can help businesses manage the entire customer journey, from advertising and lead acquisition to customer handling, CRM management, and operational reporting.',
  /** The exploded view on Home, top plate first. */
  journey: [
    { layer: 'Advertising', detail: 'Campaigns reach the people most likely to buy', by: 'Marketing' },
    { layer: 'Lead acquisition', detail: 'Enquiries are captured from ads, the website and social media', by: 'Marketing' },
    { layer: 'Customer handling', detail: 'Our team replies, qualifies and books the appointment', by: 'Operations' },
    { layer: 'CRM management', detail: 'Every customer and conversation is kept in one place', by: 'Technologies + Operations' },
    { layer: 'Automation', detail: 'Follow-ups, reminders and updates run on their own', by: 'Technologies' },
    { layer: 'Reporting', detail: 'You see performance across marketing, sales and operations', by: 'All three divisions' },
  ],
}

export const whyVertex = {
  title: 'Why Choose Vertex Systems?',
  lede: 'One Partner. Three Capabilities.',
  reasons: [
    { name: 'Integrated Services', description: 'Technology, operations, and marketing working together under one provider.' },
    { name: 'Business-Focused Solutions', description: 'We focus on solving operational and commercial problems rather than simply selling services.' },
    { name: 'Flexible Engagement', description: 'Engage an individual division or combine multiple services based on your business requirements.' },
    { name: 'Technology-Driven Operations', description: 'We use automation, integrations, and structured workflows to improve efficiency.' },
    { name: 'Scalable Support', description: 'Our services can grow alongside your business requirements.' },
  ],
}

export const nextStep = {
  title: 'Your Next Step Starts Here.',
  paragraphs: [
    'Whether you’re looking to modernize your business, improve daily operations, or reach more customers, Vertex Systems can help you move forward.',
    'Let’s understand your business, identify what needs improvement, and build a solution that works.',
  ],
  motto: 'Build. Operate. Grow.',
}

/* ---- About ------------------------------------------------------------------ */

export const about = {
  title: 'About Vertex Systems',
  paragraphs: [
    'Vertex Systems is an integrated business solutions provider specializing in technology, business operations outsourcing, and digital marketing.',
    'We believe businesses perform better when their technology, people, and processes work together.',
    'Through our three specialized divisions, we provide the tools, operational support, and marketing capabilities businesses need to establish their digital infrastructure, improve daily operations, and pursue sustainable growth.',
    'Our approach is built around understanding how businesses work, identifying opportunities for improvement, and delivering practical solutions that create measurable value.',
  ],
  mission: 'To help businesses operate more efficiently and grow through connected technology, professional operational support, and strategic marketing.',
  vision: 'To become a trusted integrated business solutions provider, helping organizations modernize their operations and scale through technology and innovation.',
  philosophy: {
    motto: 'Build. Operate. Grow.',
    text: 'We build the systems, support the operations, and enable the growth behind modern businesses.',
  },
}

/* ---- Contact ---------------------------------------------------------------- */

export const contact = {
  title: 'Let’s Build Something That Moves Your Business Forward.',
  lede: 'Whether you need a new digital platform, operational support, or a marketing strategy, our team is ready to understand your requirements.',
  website: 'vertex-systems.online',
  email: 'systems@vertex-systems.online',
  location: 'Dasmariñas, Cavite, Philippines',
}

/** "Service Required" choices. Division pages preselect their own. */
export const serviceOptions = [
  'Vertex Technologies',
  'Vertex Operations',
  'Vertex Marketing',
  'Integrated Business Solutions',
  'Not Sure — I Need Consultation',
]

export const industryOptions = [
  'Construction and engineering',
  'Logistics and transportation',
  'Real estate and property',
  'Manufacturing and distribution',
  'Retail and e-commerce',
  'Healthcare and clinics',
  'Beauty and wellness',
  'Hospitality and food',
  'Marketing and advertising',
  'Professional services',
  'Education and training',
  'Other',
]

export const budgetOptions = [
  'Under ₱50,000',
  '₱50,000 – ₱150,000',
  '₱150,000 – ₱500,000',
  'Over ₱500,000',
  'Not sure yet',
]
