import type { ResumeData } from "./types";

/** Fictional sample resume — demo data only, not a real person. */
export const defaultResumeData: ResumeData = {
  personalInfo: {
    name: "Maya Chen",
    role:
      "Software engineer focused on reliable APIs, developer tooling, and shipping polished product experiences end to end.",
    phone: "+1 (415) 555-0198",
    email: "maya.chen@example.com",
    linkedin: "linkedin.com/in/mayachen-dev",
    github: "github.com/mayachen-dev",
    website: "mayachen.dev",
  },
  skills: {
    languages: "TypeScript, JavaScript, Go, Python, SQL, Rust, Bash, HTML, CSS",
    frameworks:
      "React, Next.js, Node.js, Express, FastAPI, GraphQL, Prisma, Tailwind CSS, Jest",
    tools:
      "PostgreSQL, MySQL, Redis, Docker, Kubernetes, GitHub Actions, AWS, GCP, Terraform, Datadog, Kafka, Nginx",
  },
  experiences: [
    {
      company: "Harborline Analytics",
      role: "Software Engineer II",
      period: "June 2022 – Present",
      location: "San Francisco, CA",
      website: "https://harborline.example.com",
      achievements: [
        "Owned billing, metering, and usage APIs serving 2M+ monthly events at 99.95% uptime, with idempotent retries and audit logging.",
        "Cut p95 dashboard load time by 38% via query tuning, composite indexes, and a Redis-backed edge cache for hot aggregates.",
        "Led migration from monolith routes to typed service contracts adopted by 4 teams, reducing cross-team integration bugs by 45%.",
      ],
    },
    {
      company: "Cedarpeak Labs",
      role: "Backend Engineering Intern",
      period: "May 2021 – August 2021",
      location: "Remote",
      achievements: [
        "Built a fault-tolerant webhook ingestion pipeline processing 50K notifications per day with dead-letter queues and replay.",
        "Introduced an integration test harness and CI gates that reduced release regressions by 30% across two services.",
        "Shipped an admin audit-log UI used daily by customer success and support to trace account and permission changes.",
      ],
    },
  ],
  projects: [
    {
      title: "TideBoard",
      description: "Operations dashboard for small logistics teams.",
      tech: ["TypeScript", "React", "Node.js", "PostgreSQL", "Redis", "WebSocket"],
      achievements: [
        "Designed role-based views for dispatchers tracking 120+ daily shipments with filtering, presets, and CSV export.",
        "Added a live status board with WebSocket updates under 200ms latency and optimistic UI for fast edits.",
      ],
      liveUrl: "https://tideboard.example.com",
      githubUrl: "https://github.com/mayachen-dev/tideboard",
      status: "online",
    },
    {
      title: "OrchardLedger",
      description: "Lightweight inventory ledger for boutique retailers.",
      tech: ["Go", "Echo", "SQLite", "HTMX", "Tailwind", "Stripe"],
      achievements: [
        "Implemented a stock reconciliation workflow saving ~6 hours per week per store with variance alerts.",
        "Built CSV import with validation rules, duplicate detection, and a dry-run preview before commit.",
      ],
      liveUrl: "",
      githubUrl: "https://github.com/mayachen-dev/orchard-ledger",
      status: "online",
    },
    {
      title: "PocketRelay",
      description: "Offline-first note sync prototype.",
      tech: ["TypeScript", "IndexedDB", "CRDT", "Service Worker", "PWA"],
      achievements: [
        "Synced edits across devices with conflict-free CRDT merges and background retry in local trials.",
        "Packaged an installable PWA with sub-second cold start and full offline read/write support.",
      ],
      liveUrl: "",
      githubUrl: "",
      status: "building",
    },
    {
      title: "Larkfield CMS",
      description: "Markdown content API for community newsletters.",
      tech: ["Python", "FastAPI", "PostgreSQL", "S3", "Celery"],
      achievements: [
        "Published versioned articles with preview links, draft workflows, and role-scoped editor access.",
        "Added scheduled send hooks integrated with email providers and per-issue delivery analytics.",
      ],
      liveUrl: "",
      githubUrl: "",
      status: "online",
    },
    {
      title: "Birchline API",
      description: "Reference REST toolkit for teaching API design.",
      tech: ["Node.js", "OpenAPI", "Zod", "Vitest", "Swagger"],
      achievements: [
        "Documented 18 endpoints with runnable examples and a mock server used in internal workshops.",
        "Achieved 92% branch coverage with contract tests, schema validation, and snapshot fixtures.",
      ],
      liveUrl: "",
      githubUrl: "https://github.com/mayachen-dev/birchline-api",
      status: "online",
    },
    {
      title: "CedarSim",
      description: "Traffic simulator for queueing coursework.",
      tech: ["Python", "SimPy", "Pandas", "Matplotlib", "NumPy"],
      achievements: [
        "Modeled checkout lanes with adjustable arrival rates, staffing, and break schedules.",
        "Exported charts comparing wait times and throughput across multiple scheduling policies.",
      ],
      liveUrl: "",
      githubUrl: "",
      status: "online",
    },
  ],
  education: [
    {
      title: "Northbridge Institute of Technology",
      subtitle: "B.S. Computer Science — GPA: 3.7",
      date: "2018 – 2022",
      achievements: [
        "Dean's List (4 semesters); Capstone: a multi-tenant analytics ingestion service; TA for Databases and Web Systems.",
      ],
    },
    {
      title: "Lakeside Preparatory Academy",
      subtitle: "Advanced STEM Track — 3.9 GPA",
      date: "2016 – 2018",
      achievements: [
        "Robotics club lead and regional science fair finalist for a low-power sensor networking project.",
      ],
    },
    {
      title: "Maple Grove High School",
      subtitle: "Diploma with Honors",
      date: "2012 – 2016",
      achievements: [
        "Math league captain; volunteer tutor running weekly introductory programming workshops.",
      ],
    },
  ],
  certifications: [
    {
      title: "AWS Certified Solutions Architect – Associate",
      issuer: "Amazon Web Services",
      date: "March 2024",
    },
    {
      title: "Professional Cloud Developer",
      issuer: "Google Cloud",
      date: "November 2023",
    },
    {
      title: "Kubernetes Application Developer (CKAD)",
      issuer: "CNCF",
      date: "July 2023",
    },
    {
      title: "Algorithms and Data Structures Specialization",
      issuer: "Stanford Online",
      date: "January 2022",
    },
  ],
  volunteering: [
    {
      role: "Workshop Mentor",
      organization: "BridgeCode Youth",
      period: "January 2023 – Present",
      description:
        "Runs monthly intro-to-web labs for high school students exploring software careers, mentoring teams through their first deployed projects.",
    },
    {
      role: "Event Coordinator",
      organization: "Bay Area Tech Meetup Collective",
      period: "September 2021 – June 2023",
      description:
        "Coordinated speaker nights, venue logistics, and sponsor outreach for a 300+ member community, growing monthly attendance by 40%.",
    },
    {
      role: "Food Drive Volunteer",
      organization: "Harbor Community Pantry",
      period: "2020 – 2022",
      description:
        "Organized weekend sorting shifts and built a simple inventory tracker that cut restocking time for the neighborhood pantry.",
    },
  ],
  interests: {
    openSource:
      "Maintains small CLI utilities and documentation for local developer meetups, and contributes fixes to open-source API tooling.",
    contentCreation:
      "Publishes short essays and tutorials on API design, observability, and pragmatic testing for early-career engineers.",
    hobbies:
      "Trail running, sourdough baking, weekend film photography, and competitive trivia nights.",
  },
};
