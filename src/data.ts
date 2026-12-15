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
  /** newest first. Story numbers (pace, time, scope) go here; outcome percentages live in the resume */
  roles: { title: string; when?: string; text: string }[]
}

export const experience: Job[] = [
  {
    name: 'Synkcode',
    when: 'Feb 2026 – now',
    tech: ['Python', 'Django', 'Kafka', 'Celery', 'REST API', 'Kubernetes', 'JavaScript'],
    roles: [
      {
        title: 'Python Developer',
        when: 'Dec 2026 – now',
        text: 'Back on the code full time. The first thing I took on was a problem every project here shared: database migrations were never kept in Git, so on Kubernetes each new pod tried to replay history the database already had, and failed. I brought the migration history into the codebases, lined it up with every environment, bare metal and Kubernetes, **without losing any data**, then walked each developer on the team through switching over.',
      },
      {
        title: 'Project Manager',
        when: 'Sep 2026 – Nov 2026',
        text: 'Promoted straight from developer to project manager, running **4 client projects across 3 codebases** for three months while still writing much of the code. A client demo came up on short notice, so I worked weekends and built **about 40% of the 84 documented use cases** myself, took over a third project and built it **from zero** by reshaping an existing one, then presented the new system to the client. Along the way the codebases went from **zero tests** to unit tests on everything we had shipped, with commit hooks to keep it that way, and I got them ready to move from bare metal to Kubernetes alongside DevOps. It taught me how projects really get delivered, and that I do my best work closest to the code.',
      },
      {
        title: 'Python Developer',
        when: 'Feb 2026 – Aug 2026',
        text: 'Joined fixing bugs and building features across client projects. When the company reorganized into backend and frontend teams, I settled into one product line: **2 codebases, 3 modules**, Django microservices. I worked on the **Kafka** pipelines between services and the Celery jobs behind them, made risk matching faster with filtering, indexing and hashing, and added full Arabic support to an app built only for English, reworking every page, card and container to read right to left.',
      },
    ],
  },
  {
    name: 'Galvanize Global Education',
    when: 'Nov 2023 – Jan 2026',
    tech: ['Python', 'Django', 'Angular', 'PHP', 'AWS'],
    roles: [
      {
        title: 'Software Development Engineer I',
        text: 'My first engineering job: **2 years and 3 months** at a company building its own exam preparation product for **2,000+ learners** preparing for GRE, SAT, TOEFL and IELTS. My **first year** was the **Django** backend, from bug fixes to new features. By the **second**, I was shipping whole features from the Angular front end down to the database. I built the IELTS module end to end and the score prediction behind the practice tests, and led the move from old PHP code to Django. There was no CI/CD, so for my **last year** releases and the AWS servers were mine too: shipping by hand, watching the servers and fixing production when it broke.',
      },
    ],
  },
  {
    name: 'Technical training',
    when: 'Feb 2023 – Sep 2023',
    tech: ['C', 'Java', 'Python'],
    roles: [
      {
        title: 'Before engineering',
        text: 'Teaching came first. In my final semester of college I joined **Six Phrase Edutech** as a trainer intern, spending a week to 20 days at a time at colleges across **Tamil Nadu, Andhra Pradesh, Telangana and Karnataka**, teaching programming and problem solving to third and final year students. After my exams I did the same freelance, across C, Python, Java, R, React and SQL. **200+ students** in all.',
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

/** next up, not started: single purpose developer tools, each its own site. Move one to builds when work starts */
export const lineup = [
  { name: 'Hash generator', text: 'Hash text and files with the common algorithms.' },
  { name: 'Encode / decode', text: 'URL, Base64, HTML and other encodings, both ways, in one place.' },
  { name: 'JSON formatter', text: 'Format, validate and minify JSON.' },
  { name: 'Base converter', text: 'Convert between any bases: 2, 8, 16, 32, 64 and more.' },
  { name: 'Diff', text: 'Compare any two texts, code or JSON.' },
]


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
    name: 'UUID Generator',
    text: 'Generate UUIDs in the browser, every version in use today (v1, v3, v4, v5, v6, v7), one or a thousand at a time. Nothing leaves your machine.',
    tech: ['Next.js', 'TypeScript', 'Tailwind'],
    code: 'https://github.com/g0khul/uuid-generator',
    live: 'https://uuid.gokhul.dev',
  },
  {
    name: 'CareerByteCode',
    text: 'Backend for a career platform, built and run solo from zero to one. Node.js on Kubernetes with PostgreSQL and Redis, kept fast on a small budget.',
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
    text: 'A full stack app for taking notes, with CRUD, reusable components and responsive design.',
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
 *   @hero @actions @experience @builds @lineup @projects @killed @feed @lanes @socials @activity
 * A note that shows a collection also gets its entries as graph nodes and search results.
 */
export type Block = '@hero' | '@actions' | '@experience' | '@builds' | '@lineup' | '@projects' | '@killed' | '@feed' | '@lanes' | '@socials' | '@activity'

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
    desc: `What ${site.name} is building on the side, and the developer tools lined up next.`,
    excerpt: 'What I am building on the side, and the small developer tools lined up next.',
    sections: [
      ...(builds.length ? [{ h: 'builds', body: ['@builds' as const] }] : []),
      { h: 'lined up', body: ['Small developer tools, each doing one job on its own site, following the [[projects|UUID generator]].', '@lineup'] },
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
