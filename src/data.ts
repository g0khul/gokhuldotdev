/**
 * Everything on the site lives here. Add, edit or remove entries; no other file needs to change.
 *
 * Text fields understand a little markdown:
 *   [[projects]] or [[projects|label]]  link to another note (also draws the graph edge)
 *   [label](https://…)                  external link
 *   **bold**  *accent*
 */

export const site = {
  name: 'Gokhul',
  handle: 'g0khul',
  url: 'https://gokhul.dev',
  role: 'Software Engineer',
  stack: 'Python, Django, Node',
  location: 'Chennai',
  /** how the location reads everywhere: where I am now, not a limit */
  base: 'based in Chennai · IST',
  email: 'hello@gokhul.dev',
  resume: '/gokhul_resume.pdf',
  tagline: 'obsessed with details, optimized for impact',
  status: 'open to work',
  /** extra chips on the home card */
  chips: ['backend roles'],
  currently:
    'Python Developer at Synkcode, building Django backends. Looking for my next backend role in Python and Django.',
}

export const social = [
  { name: 'GitHub', url: 'https://github.com/g0khul' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/g0khul/' },
  { name: 'X', url: 'https://x.com/g0khul' },
  { name: 'Substack', url: 'https://substack.com/@gokhul' },
  { name: 'Signal', url: 'https://signal.me/#eu/DOlN-aQBAPF1udxWMg15HBFS_emaFCTWryMB9OQayH3LNFA0fdVIfbRBUMLLCrvm' },
]
export const link = (name: string) => social.find((s) => s.name === name)!.url

export interface Thing {
  name: string
  tech: string[]
}

export interface Job extends Thing {
  when: string
  roles: { title: string; when?: string; text: string }[]
}

export const experience: Job[] = [
  {
    name: 'Synkcode',
    when: 'Feb 2026 – now',
    tech: ['Python', 'Django', 'Kafka', 'REST API'],
    roles: [
      {
        title: 'Python Developer',
        when: 'Dec 2026 – Present',
        text: 'Back to building full time, in Python, Django and REST APIs.',
      },
      {
        title: 'Project Manager',
        when: 'Sep 2026 – Nov 2026',
        text: 'Ran technical delivery across **4 client projects** spanning **3 codebases**. Turned client specs and architecture meetings into Jira epics and tasks, coordinated backend and frontend developers through blockers and releases, and led triage across dev, staging and production. Stayed hands-on: implemented **~40% of 84 use cases** for a Dubai Customs compliance platform in Django and REST APIs.',
      },
      {
        title: 'Python Developer',
        when: 'Feb 2026 – Sep 2026',
        text: 'Built **full Arabic localization** (LTR to RTL) into an English-only enterprise app without breaking the existing UI. Integrated **Kafka** producers and consumers across upstream ingestion and downstream analytics services, and optimized declaration-to-risk-profile matching with candidate filtering, indexing and hashing.',
      },
    ],
  },
  {
    name: 'Galvanize Global Education',
    when: 'Nov 2023 – Jan 2026',
    tech: ['Django', 'PHP'],
    roles: [
      {
        title: 'Software Development Engineer I',
        text: 'Built an assessment platform for **2K+ learners** (GRE, SAT, TOEFL, IELTS). Owned **~50% of features**, built the IELTS module end-to-end (**~20% enrollment increase**), led the PHP → Django migration (**~40% cost reduction**, **~60% fewer defects**).',
      },
    ],
  },
  {
    name: 'Self Employed',
    when: 'Jun 2023 – Sep 2023',
    tech: ['Java', 'Spring Boot', 'Python'],
    roles: [
      {
        title: 'Freelance Technical Trainer',
        text: 'Delivered training on Java, Spring Boot, C, Python and Computer Networks to **100+ students**. Designed real-world coding exercises tailored to various skill levels.',
      },
    ],
  },
  {
    name: 'Six Phrase Edutech',
    when: 'Feb 2023 – Apr 2023',
    tech: ['DSA'],
    roles: [
      {
        title: 'Technical Trainer Intern',
        text: 'Taught DSA and Competitive Programming to 3rd and 4th-year students. Mentored **100+ students** through live coding sessions and weekly assessments.',
      },
    ],
  },
]

export interface Build extends Thing {
  url: string
  role: string
  status: 'live' | 'discontinued'
  text: string
  highlights: string[]
}

/** what's in progress; empty shows a 'nothing right now' line. Finished or stopped work goes in projects. */
export const builds: Build[] = []


export interface Project extends Thing {
  text: string
  /** source repo, if public */
  code?: string
  /** where it runs (or ran) */
  live?: string
  /** marks a project that is no longer running */
  status?: 'discontinued'
  /** optional screenshot; without one the card draws its own cover */
  image?: string
}

export const projects: Project[] = [
  {
    name: 'CareerByteCode',
    text: 'Backend for a career platform, built and run solo from zero to one. Node.js on Kubernetes with PostgreSQL and Redis, held under 300ms at under $100 a month.',
    tech: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Kubernetes', 'Docker'],
    status: 'discontinued',
  },
  {
    name: 'Investment Calculator',
    text: 'Calculate your return on investment.',
    tech: ['React', 'JavaScript', 'CSS'],
    code: 'https://github.com/g0khul/investment-calculator',
    live: 'https://investment-calculator-rosy-zeta.vercel.app/',
  },
  {
    name: 'Tic Tac Toe',
    text: 'Classic game with clean UI and game logic.',
    tech: ['React', 'JavaScript', 'CSS'],
    code: 'https://github.com/g0khul/tic-tac-toe',
    live: 'https://tic-tac-toe-henna-ten-77.vercel.app/',
  },
  {
    name: 'Note App',
    text: 'Full-stack note-taking app with CRUD, reusable components and responsive design.',
    tech: ['React', 'TypeScript', 'Tailwind', 'REST API'],
    code: 'https://github.com/g0khul/note-app',
    live: 'https://note-app-mu-indol.vercel.app/',
  },
  {
    name: 'Braille Translator',
    text: 'Converts text to Braille and vice versa.',
    tech: ['Flask', 'Python', 'HTML/CSS'],
    code: 'https://github.com/g0khul/BrailleTranslator',
  },
]

export const killed = [
  { name: 'Hashnode Blog', url: 'https://gokhul.hashnode.dev/', reason: 'Skill issue', tech: [] },
  { name: 'Greathack Substack', url: 'https://greathack.substack.com/', reason: 'Consistency issue', tech: [] },
]

/** the "elsewhere" lanes on the writing note */
export const lanes = [
  { name: 'x', title: 'quick thoughts, then and there', url: link('X'), text: "unfiltered ideas, things I'm chewing on in the moment" },
  { name: 'linkedin', title: 'the curated lane', url: link('LinkedIn') + 'recent-activity/all/', text: "worthwhile things I've built or shipped, written up properly" },
]

/**
 * The notes, in sidebar order. Each section is a heading (optional) and a body: a list of
 * paragraphs, plus blocks that render a collection above:
 *   @hero @actions @experience @builds @projects @killed @feed @lanes @socials @activity
 * A note that shows a collection also gets its entries as graph nodes and search results.
 */
export type Block = '@hero' | '@actions' | '@experience' | '@builds' | '@projects' | '@killed' | '@feed' | '@lanes' | '@socials' | '@activity'

export interface NoteData {
  id: string
  /** URL; the first note is the home page */
  path: string
  title: string
  /** page heading, if it should differ from the title */
  heading?: string
  group: 'workspace' | 'archive' | 'reach'
  icon: string
  /** the line under the title; only where it adds something the title doesn't */
  meta?: string
  /** what Google shows under the link */
  desc: string
  /** hover preview and linked-mention text */
  excerpt: string
  sections: { h?: string; body: (string | Block)[] }[]
}

export const notes: NoteData[] = [
  {
    id: 'now',
    path: '/',
    title: 'now',
    heading: site.name,
    group: 'workspace',
    icon: '◆',
    meta: site.tagline, // the role is the hero card's heading right below
    desc: `${site.name} (${site.handle}) is a software engineer working in Python, Django and Node, based in ${site.location}, India. Python Developer at Synkcode, shipping for clients across time zones, and open to backend roles.`,
    excerpt: 'Software engineer based in Chennai. Python Developer at Synkcode, writing Django. Looking for the next backend role.',
    sections: [
      {
        body: [
          '@hero',
          `Hey, I'm ${site.name}, a software engineer based in ${site.location}. I write modular, reusable, clean code with speed and cost in mind. When I'm not coding you'll find me poking at new tech, tinkering on side projects, or writing up what I learn.`,
          "On the side I'm shipping a few things of my own. More on those in [[building|what i'm building]], and I write up what I learn in [[writing]].",
        ],
      },
      { h: 'the path', body: ['@experience'] },
      { h: 'activity', body: ['@activity'] },
    ],
  },
  {
    id: 'building',
    path: '/building',
    title: "what i'm building",
    group: 'workspace',
    icon: '▸',
    desc: `What ${site.name} is building on the side right now.`,
    excerpt: 'What I am building on the side right now, while it is still in progress.',
    sections: [
      { h: 'builds', body: ['@builds'] },
    ],
  },
  {
    id: 'writing',
    path: '/writing',
    title: 'writing',
    group: 'workspace',
    icon: '▸',
    desc: `${site.name}'s writing: longer pieces on Substack, lighter notes on X and LinkedIn.`,
    excerpt: 'I write on the internet to think clearly. Longer pieces on Substack, lighter notes on X and LinkedIn.',
    sections: [
      { h: 'from substack', body: ['@feed'] },
      { h: 'elsewhere', body: ['@lanes'] },
    ],
  },
  {
    id: 'projects',
    path: '/projects',
    title: 'projects',
    group: 'workspace',
    icon: '▸',
    desc: `Projects by ${site.name}: ${projects.map((p) => p.name).join(', ')}.`,
    excerpt: 'Things I built end to end, from a production backend I ran solo to small apps that each taught me something.',
    sections: [
      { body: ['@projects'] },
    ],
  },
  {
    id: 'killed',
    path: '/killed',
    title: 'killed by me',
    group: 'archive',
    icon: '✕',
    desc: `Things ${site.name} started and stopped, kept on the record.`,
    excerpt: 'Things I started and stopped, kept around because the dead ends are part of figuring it out.',
    sections: [
      {
        body: [
          '@killed',
        ],
      },
    ],
  },
  {
    id: 'connect',
    path: '/connect',
    title: 'connect',
    group: 'reach',
    icon: '→',
    desc: `Contact ${site.name}: email ${site.email}, résumé, GitHub, LinkedIn, X and Substack.`,
    excerpt: 'Open to full time roles and the occasional project worth building. Email is fastest.',
    sections: [
      {
        body: [
          '@actions',
        ],
      },
      { h: 'elsewhere', body: ['@socials'] },
    ],
  },
]
