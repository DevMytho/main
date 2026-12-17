/**
 * site.config.ts — single source of truth for all site copy and settings.
 * Components should never hardcode names, links, skills or feed URLs.
 */

export interface SkillGroup {
  category: string;
  skills: string[];
}

export interface SocialLink {
  label: string;
  handle: string;
  url: string;
}

export interface ProjectEntry {
  /** Display name of the project (also the card title). */
  name: string;
  /** Curated fallback description; the live GitHub description wins when available. */
  description?: string;
  /** Override the GitHub slug when it differs from `name` (e.g. renamed repos). */
  repo?: string;
  /** Override the generated repo URL entirely (non-GitHub links, demos). */
  url?: string;
  /** "wip" renders the placeholder/badge card and skips the GitHub fetch. */
  status?: "live" | "wip";
}

export interface FallbackRepo {
  description: string;
  language: string | null;
  stars: number;
}

export interface ProjectSectionConfig {
  id: string;
  /** Pane number shown in the section header, e.g. "02". */
  index: string;
  title: string;
  accent: "amber" | "cyan";
  repos: ProjectEntry[];
  /** Keywords matched against a repo's README/description to auto-classify it into this section. */
  keywords?: string[];
  /** GitHub topics that map a repo into this section. */
  topics?: string[];
}

export interface PaneLink {
  id: string;
  label: string;
}

const siteConfig = {
  identity: {
    /** Real name shown to screen readers as the banner's text equivalent. */
    name: "devdotsec",
    user: "dev",
    host: "devdotsec",
    /** Figlet (figlet "standard") output for `devdotsec`, rendered as a static <pre>. */
    banner: [
      "      _               _       _                 ",
      "   __| | _____   ____| | ___ | |_ ___  ___  ___ ",
      "  / _` |/ _ \\ \\ / / _` |/ _ \\| __/ __|/ _ \\/ __|",
      " | (_| |  __/\\ V / (_| | (_) | |_\\__ \\  __/ (__ ",
      "  \\__,_|\\___| \\_/ \\__,_|\\___/ \\__|___/\\___|\\___|",
      "                                                ",
    ],
    tagline: "Security-focused Software Engineer · AppSec, RLS, Infra",
    /** Full professional summary rendered under a `$ whoami --verbose` prompt. */
    summary:
      "Software engineer with hands-on experience building production web applications, backend services, REST APIs, security tooling, and cloud infrastructure. Experienced with Python, JavaScript/TypeScript, Rust, Node.js, PostgreSQL, AWS/Terraform, authentication, networking, and secure software development. Strong in designing, debugging, reviewing, and deploying software across the full development lifecycle. Currently pursuing a BS in Data Science & Applications at IIT Madras.",
    location: "India",
    timezone: "Asia/Kolkata",
    currentlyBuilding: "computational research",
    /**
     * Photo slot — intentionally disabled for v1. Flip `enabled` and set
     * `src`/`alt` later; WhoamiPane renders it without any redesign.
     */
    photo: {
      enabled: false,
      src: "",
      alt: "Portrait of devdotsec",
    },
  },

  /** Header tab order — also drives vim-style 1/2/3 + h/l navigation. */
  panes: [
    { id: "whoami", label: "whoami" },
    { id: "projects", label: "projects" },
    { id: "videos", label: "videos" },
    { id: "medium", label: "medium" },
  ] satisfies PaneLink[],

  socials: [
    { label: "github", handle: "@devmytho", url: "https://github.com/devmytho" },
    { label: "x", handle: "@devdotsec", url: "https://twitter.com/devdotsec" },
    { label: "youtube", handle: "@devdotsec", url: "https://www.youtube.com/@devdotsec" },
  ] satisfies SocialLink[],

  skills: [
    {
      category: "Languages",
      skills: ["Python", "JavaScript", "TypeScript", "Rust", "Bash", "Kotlin"],
    },
    {
      category: "Software Engineering",
      skills: [
        "Backend development",
        "REST APIs",
        "authentication",
        "SDLC",
        "debugging",
        "code review",
        "CI/CD",
        "Git/GitHub",
      ],
    },
    {
      category: "Cloud & Data",
      skills: [
        "AWS",
        "Terraform",
        "PostgreSQL",
        "Postgres RLS",
        "Supabase",
        "MongoDB",
        "MySQL",
        "SQLAlchemy",
        "Firebase",
      ],
    },
    {
      category: "Systems & Networking",
      skills: [
        "Linux",
        "TCP/IP",
        "DNS",
        "SSL/TLS",
        "Nmap",
        "Wireshark",
        "tcpdump",
        "iptables",
        "SSH",
        "network reconnaissance",
      ],
    },
    {
      category: "Frameworks & Tools",
      skills: ["Flask", "Node.js", "React", "Tauri", "Docker"],
    },
  ] satisfies SkillGroup[],

  github: {
    user: "devmytho",
    /** Cache live repo data for 30 min. Optional GITHUB_TOKEN env var raises the rate limit. */
    revalidateMinutes: 30,
    /**
     * Auto-feature every public repo not listed in `projectSections`.
     * New repos appear at the end of the last section (newest push first)
     * with no config change needed.
     */
    autoFeature: true,
    /** Skip forks when auto-featuring. */
    excludeForks: true,
    /** Repo names to never auto-feature (case-insensitive). */
    exclude: [
      "project_chat_application",
      "url-audit-service",
      "profile",
      "Brewdies",
      "codeblocc",
      "website-deploy",
      "main",
      "astera",
    ] as string[],
  },

  projectSections: [
    {
      id: "research",
      index: "02",
      title: "research/",
      accent: "amber",
      keywords: [
        "research", "mathematical", "computation", "monte carlo", "fourier",
        "signal processing", "quant", "finance", "sharpe", "dsr", "psr",
        "derivation", "paper", "simulation", "numerical", "statistics",
        "probability", "audio denoising", "spectral", "backtest", "null world",
      ],
      topics: [
        "dsr", "monte-carlo", "psr", "sharpe-ratio", "fourier-transform",
        "signal-processing", "audio-denoising", "research", "quant", "finance", "math",
      ],
      repos: [
        { name: "FakeBitcoinTrap", description: "Quant finance research: deflated Sharpe ratio and Monte Carlo null worlds" },
        { name: "spectraclean", description: "Fourier-domain audio denoising, built from the maths up" },
      ],
    },
    {
      id: "appsec",
      index: "03",
      title: "appsec/",
      accent: "cyan",
      keywords: [
        "security", "vulnerability", "audit", "rls", "jwt", "oauth", "oidc",
        "port scan", "nmap", "pentest", "exploit", "injection", "xss", "csrf",
        "cryptography", "firewall", "threat", "cve", "scanner", "owasp",
        "supabase", "postgres", "row level", "token", "cybersecurity",
      ],
      topics: [
        "appsec", "security", "rls", "supabase", "postgresql", "jwt", "oauth",
        "oidc", "scanner", "nmap", "network", "pentest",
      ],
      repos: [
        { name: "rls-auditor", description: "Scanner for Postgres/Supabase tables" },
        { name: "jwt-inspector", description: "Decode & verify JWTs straight from the terminal" },
        { name: "port-scanner", description: "Port Scanner created using python, tkinter and nmap" },
        { name: "oauth-flow-debugger", description: "OAuth Flow Debugger" },
      ],
    },
    {
      id: "data",
      index: "04",
      title: "data-ml/",
      accent: "amber",
      keywords: [
        "data science", "machine learning", "anomaly", "fraud", "sentiment",
        "nlp", "neural network", "dataset", "prediction", "classification",
        "regression", "clustering", "pandas", "numpy", "scikit", "training",
        "inference", "vader", "isolation forest", "newsapi", "sentiment analysis",
      ],
      topics: [
        "ml", "machine-learning", "data-science", "nlp", "sentiment",
        "anomaly-detection", "fraud", "ai", "llm", "python",
      ],
      repos: [
        { name: "vigil", description: "Streaming anomaly detection for credit-card fraud" },
        { name: "briefed", description: "A live news sentiment dashboard built in Python" },
      ],
    },
    {
      id: "other",
      index: "05",
      title: "other/",
      accent: "cyan",
      keywords: [],
      topics: [],
      repos: [
        { name: "nudge", description: "Habit nudges on Android, built in Kotlin" },
        { name: "jarvis", description: "A fully local, offline AI voice assistant built with Tauri + Rust + React." },
        { name: "shooter", description: "Shooting platformer game built with PyGame" },
      ],
    },
  ] satisfies ProjectSectionConfig[],

  /** Last-known-good repo data, used when the GitHub API is rate-limited/unreachable. */
  fallbackRepos: {
    "rls-auditor": { description: "Scanner for Postgres/Supabase tables", language: "TypeScript", stars: 2 },
    "jwt-inspector": { description: "Decode & verify JWTs straight from the terminal", language: "TypeScript", stars: 1 },
    "url-services-auditor": { description: "URL Auditor Service", language: "TypeScript", stars: 2 },
    vigil: { description: "Watching over repo security posture", language: "Python", stars: 1 },
    "port-scanner": { description: "Port Scanner created using python, tkinter and nmap", language: "Python", stars: 3 },
    nudge: { description: "Habit nudges on Android, built in Kotlin", language: "Kotlin", stars: 2 },
    project_chat_application: {
      description: "Real-time messaging app built with Next.js, Socket.IO, Prisma & PostgreSQL",
      language: "TypeScript",
      stars: 1,
    },
    jarvis: { description: "A fully local, offline AI voice assistant built with Tauri + Rust + React.", language: "Rust", stars: 1 },
    briefed: { description: "A live news sentiment dashboard built in Python", language: "Python", stars: 1 },
    shooter: { description: "Shooting platformer game built with PyGame", language: "Python", stars: 2 },
    codeblocc: { description: "Discord bot written in Python with slash commands & moderation", language: "Python", stars: 2 },
    "FakeBitcoinTrap": { description: "Quant finance research: deflated Sharpe ratio and Monte Carlo null worlds", language: "Python", stars: 1 },
    spectraclean: { description: "Fourier-domain audio denoising, built from the maths up", language: "Python", stars: 2 },
    "website-deploy": { description: "Wayne Citadel: Next.js site for infra & security storytelling", language: "TypeScript", stars: 0 },
    astera: { description: "All Files for Astera", language: "TypeScript", stars: 2 },
    Brewdies: { description: "Official website of Bréwdies", language: "HTML", stars: 2 },
  } satisfies Record<string, FallbackRepo>,

  videos: {
    channelId: "UCEdrjjAfbsMlds_LLGmXGtQ",
    feedUrl: "https://www.youtube.com/feeds/videos.xml?channel_id=UCEdrjjAfbsMlds_LLGmXGtQ",
    channelUrl: "https://www.youtube.com/@devdotsec",
    channelHandle: "devdotsec",
    maxItems: 6,
    /** Revalidate the RSS feed every 45 minutes. */
    revalidateMinutes: 45,
  },

  /** Medium profile RSS — feeds the `medium` pane (section 05). */
  medium: {
    /** NOTE: `medium.com/@user/rss` 404s — the feed lives at `/feed/@user`. */
    feedUrl: "https://medium.com/feed/@devmytho",
    profileUrl: "https://medium.com/@devmytho",
    handle: "@devmytho",
    maxItems: 5,
    /**
     * Keep this short: Medium's own feed lags publish by a few minutes, and
     * this window stacks on top of it (dev) — in prod the page-level
     * `revalidate` in app/page.tsx also caps how fast a new post appears.
     */
    revalidateMinutes: 15,
  },
} as const;

export default siteConfig;
