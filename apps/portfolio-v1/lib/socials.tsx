import { Project } from '@/components/sections/Projects';
import { FaGithub, FaLinkedin, FaXTwitter, FaYoutube } from 'react-icons/fa6';

export const timelineEvents = [
  {
    title: 'Rajiv Gandhi University of Knowledge Technologies',
    subtitle: 'B.Tech in Computer Science and Engineering',
    date: '2023 – 2027',
    achievements: [
      'Developed and scaled university infrastructure for 5000+ students.',
      "Deployed and scaled Ornate'26 event management system for 5000+ students.",
      'Secured third place in 2026 VR SIDHARDHA University Hackathon (State Level).',
      'Secured 1st Place in ZENITH Hackathon (National Level #1 among 38 teams).',
      'Shortlisted for Hackbyte 3.0 Hackathon (National Level).',
      'Completed my first Internship at Docgen.',
      'Top Contender for SIH 2025 (Top 5% in college).',
      'Cleared First Round of Flipkart GRID 7.0 Coding Challenge (2025).',
      'Maintaining 9+ CGPA with focus on Distributed Systems and Quantum Cryptography.',
    ],
  },
  {
    title: 'Personal Milestones',
    subtitle: 'Growth & Network',
    date: '2024 – Present',
    achievements: [
      'Cultivated a healthy professional network of over 2,500 connections on LinkedIn.',
      'Contributed to Helping Hands Organization (HHO)',
      'Contributed to TechXcel Club of college',
      "Organized ORNATE'25 events: Led technical events, workshops, and mixed tradition with tech (Kolatam & Flash Mob).",
      'Built a YouTube channel to 300+ subscribers and earned my first independent income.',
    ],
  },
  {
    title: 'RGUKT Pre-University Course',
    subtitle: 'Mathematics, Physics, and Computer Science',
    date: '2021 – 2023',
    achievements: [
      'Top 1% in State Entrance Exam (Rank 967 of 73,500+).',
      '9.7 CGPA across core STEM subjects.',
    ],
  },
];

// --- Social Links ---
export const socialLinks = [
  {
    name: 'GitHub',
    url: 'https://github.com/sreecharan-desu',
    icon: FaGithub,
  },
  {
    name: 'LinkedIn',
    url: 'https://linkedin.com/in/sreecharan-desu',
    icon: FaLinkedin,
  },
  {
    name: 'X',
    url: 'https://x.com/sreecharandesu',
    icon: FaXTwitter,
  },
  {
    name: 'YouTube',
    url: 'https://www.youtube.com/@mrsreecharan',
    icon: FaYoutube,
  },
];

// --- Environment ---
export const whatsappLink = 'https://chat.sreecharandesu.in';
export const terminalCommand = 'curl -sL who.sreecharandesu.in | bash ';

export const Web2Projects: Project[] = [
  {
    title: 'UniZ',
    description:
      'Developing a scalable university backend infrastructure featuring role-based access control (RBAC) and high-availability tracking systems for institutional resource management.',
    liveUrl: 'https://uniz.rguktong.in',
    githubUrl: 'https://github.com/uniz-rguktong',
    tech: ['TypeScript', 'Next.js', 'React', 'Node.js', 'Prisma', 'Postgres', 'Redis'],
    image: '/project-images/uniZ.webp',
    status: 'online',
    achievements: [
      'Built a scalable dashboard managing 1,500+ student records, reducing admin effort by 40%',
      'Designed normalized PostgreSQL schema with Prisma, improving query latency by 25%',
      'Optimized DB queries using indexing and structured relations',
    ],
    githubData: {
      stars: 0,
      forks: 0,
      languages: [
        { name: 'TypeScript', size: 657461 },
        { name: 'HTML', size: 1348 },
        { name: 'CSS', size: 363 },
        { name: 'JavaScript', size: 360 },
        { name: 'Shell', size: 6544 },
      ],
      topics: [
        'system-architecture',
        'backend-infrastructure',
        'rbac',
        'scalability',
        'high-availability',
      ],
      lastPushed: '2026-01-12T11:51:42Z',
    },
  },
  {
    title: 'reXa',
    description:
      'Architected a secure transactional backend platform for community-driven reward exchange. Focuses on high-reliability ledger systems and fine-grained authorization protocols.',
    liveUrl: 'https://rexa.sreecharandesu.in/',
    githubUrl: 'https://github.com/rexa-org',
    tech: ['TypeScript', 'Node.js', 'Express', 'MongoDB', 'JWT', 'RBAC', 'Backend Architecture'],
    image: '/project-images/rexa-project.webp',
    status: 'online',
    achievements: [
      'Designed a gamified reward system serving 500+ users, increasing engagement by 30%',
      'Built modular REST APIs with Express.js using middleware pipelines, handling 1,000+ daily transactions at 99.9% uptime',
      'Implemented JWT-based RBAC with secure access control across user roles',
    ],
  },
  {
    title: 'DocgenAI',
    description:
      'Architected an AI-powered documentation infrastructure for low-latency responses and highly scalable content generation.',
    liveUrl: 'https://docgen.dev',
    githubUrl: '',
    tech: ['TypeScript', 'React', 'Node.js', 'Redis', 'OpenAI'],
    image: '/project-images/docgenai.webp',
    status: 'online',
    achievements: [
      'Developed AI-powered documentation system generating outputs in <5s',
      'Integrated Redis caching to reduce repeated inference cost by 35%',
      'Architected frontend-backend interaction for low-latency responses',
    ],
  },
  {
    title: 'UIDAI Systems',
    description: (
      <ul className="list-disc ml-5 space-y-1">
        <li>
          Architected a distributed systems infrastructure for multi-terabyte dataset processing.
        </li>
        <li>Designed high-throughput data pipelines optimized for parallel computation.</li>
        <li>Implemented low-latency retrieval systems for biometric data modeling.</li>
      </ul>
    ),
    liveUrl: 'https://uidai.sreecharandesu.in/',
    githubUrl: 'https://github.com/sreecharan-desu/uidai-analytics-engine',
    tech: ['Python', 'FastAPI', 'Redis', 'Cloudflare R2', 'Docker', 'DDD', 'Postgres'],
    image: '/project-images/uidai-data-engine.webp',
    status: 'online',
    achievements: [
      'Architected a DDD-based data ingestion system handling massive biometric datasets with zero-downtime migrations.',
      'Implemented high-concurrency caching strategies using Redis, reducing data retrieval latency by 75%.',
      'Engineered an automated containerized deployment workflow on distributed nodes for scalable computation.',
    ],
    githubData: {
      stars: 2,
      forks: 0,
      languages: [
        { name: 'Python', size: 4906 },
        { name: 'Dockerfile', size: 713 },
      ],
      topics: [
        'data-engineering',
        'high-performance-systems',
        'ddd-architecture',
        'infrastructure',
        'containerization',
      ],
      lastPushed: '2026-01-21T03:35:37Z',
    },
  },
  {
    title: 'SynapStore',
    description:
      'Architected a high-concurrency inventory management backend handling 10k+ concurrent transactions without race conditions. Optimized for extreme transactional integrity and low-latency institutional search.',
    liveUrl: 'https://synapstore.me/',
    githubUrl: '',
    tech: ['React', 'PostgreSQL', 'Docker', 'Systems Design'],
    image: '/project-images/synapstore.webp',
    status: 'online',
    achievements: [
      'Architected an inventory management backend handling 10k+ concurrent transactions without race conditions.',
      'Engineered role-based database schemas optimizing search latency by 45%.',
      'Implemented containerized deployment with Docker for consistent production environments.',
    ],
  },
  {
    title: 'VisionixAI',
    description:
      'Architected a distributed computer vision infrastructure for automated spatial analytics and object detection. Engineered for high-throughput video stream processing with sub-100ms inference cycles.',
    liveUrl: '',
    githubUrl: 'https://github.com/sreecharan-desu/visionix-ai',
    tech: ['TypeScript', 'Python', 'TensorFlow', 'FastAPI', 'Docker', 'AWS'],
    image: '/project-images/visionixai.webp',
    status: 'online',
    achievements: [
      'Developed a real-time object detection pipeline handling multiple concurrent 4K video streams.',
      'Optimized model inference using TensorRT, achieving a 60% reduction in latency on edge devices.',
      'Architected a scalable event-driven notification system for spatial boundary violations.',
    ],
  },
  {
    title: 'BB84 Protocol',
    description: (
      <ul className="list-disc ml-5 space-y-1">
        <li>
          Studying BB84, a quantum cryptography protocol ensuring secure key exchange based on
          quantum mechanics principles.
        </li>
        <li>
          Exploring polarization of photons and how system disturbances enable eavesdropping
          detection.
        </li>
        <li>
          Analyzing practical implementations and the theoretical framework of unconditional
          security in cybersecurity.
        </li>
      </ul>
    ),
    liveUrl: '',
    githubUrl: 'https://github.com/sreecharan-desu/bb84-qkd',
    tech: [
      'Quantum Cryptography',
      'Python',
      'Qiskit',
      'Photon Polarization',
      'Cybersecurity',
      'Math',
    ],
    image:
      'https://raw.githubusercontent.com/sreecharan-desu/bb84-qkd/main/plots/fingerprint_analysis.png',
    isPdf: true,
    pdfUrl: 'https://github.com/sreecharan-desu/bb84-qkd/raw/main/paper/bb84_fingerprint_paper.pdf',
    status: 'online',
  },
];

export const backendExpertise = [
  { area: 'REST API design', stack: 'Express.js' },
  { area: 'Authentication & RBAC', stack: 'JWT' },
  { area: 'Database design', stack: 'PostgreSQL, Prisma' },
  { area: 'Caching', stack: 'Redis' },
  { area: 'Deployment', stack: 'Docker, AWS, NGINX' },
];

export const devopsProjects: Project[] = [
  {
    title: 'CI/CD Pipeline',
    description:
      'Automated builds + deployments via GitHub Actions, Docker, and AWS EC2. Production-ready with NGINX reverse proxy.',
    liveUrl: '',
    githubUrl: '',
    tech: ['Docker', 'GitHub Actions', 'NGINX', 'AWS EC2', 'TypeScript'],
    image: '/project-images/ci-cd.webp',
    status: 'online',
    githubData: {
      stars: 0,
      forks: 0,
      languages: [
        { name: 'TypeScript', size: 9521 },
        { name: 'CSS', size: 488 },
        { name: 'JavaScript', size: 474 },
        { name: 'Dockerfile', size: 256 },
      ],
      topics: ['ci-cd-pipeline', 'devops'],
      lastPushed: '2025-06-10T15:16:43Z',
    },
  },
];

export const slides = [
  {
    id: 1,
    title: 'Culturals', 
    subtitle: 'Cultural Performance',
    description: 'Performed traditional stick dance with a massive crowd under the campus lights.',
    image: '/scroll-bar/dance-performance.webp',
  },
  // {
  //   id: 2,
  //   title: "ORNATE'25: Flash Mob",
  //   subtitle: 'Entertainment',
  //   description:
  //     'Choreographed routine taking over the event stage to a celebratory mix of tracks.',
  //   image: '/project-images/saber.webp',
  // },
  {
    id: 3,
    title: "ORNATE'25: Tech Events",
    subtitle: 'Leadership',
    description:
      'Organized workshops and tech competitions, coordinating events for the student body.',
    image: '/scroll-bar/techxcel.webp',
  },
  {
    id: 4,
    title: 'Hackathons',
    subtitle: 'Innovation',
    description: 'Won ZENITH Hackathon and proposed campus event management solutions.',
    image: '/scroll-bar/hackathon.webp',
  },
];

// --- Testimonials ---
export const testimonials = [];

// --- Experience ---
export const experiences = [
  {
    company: 'Mozilla',
    website: 'https://github.com/mozilla/fxa',
    role: 'Open Source Contributor - Mozilla Firefox Accounts (FxA)',
    period: 'February 2026 – Present',
    location: 'Remote',
    type: 'Open Source',
    logo: '',
    achievements: [
      'Contributed to Mozilla Firefox Accounts (FxA) authentication platform.',
      'Submitted and merged pull requests improving production-level authentication workflows.',
      <>
        PRs:{' '}
        <a
          href="https://github.com/mozilla/fxa/pull/19929"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline font-medium"
        >
          #19929
        </a>
        ,{' '}
        <a
          href="https://github.com/mozilla/fxa/pull/19930"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline font-medium"
        >
          #19930
        </a>
      </>,
    ],
  },
  {
    company: 'DocGen',
    website: 'https://docgen.dev',
    role: 'Full Stack Intern',
    period: 'March 2025 – April 2025',
    location: 'Remote, India',
    type: 'Internship',
    logo: '/docgen-logo.png',
    achievements: [],
  },
];

// --- Experience ---
export const clean_experiences = [
  {
    role: 'Software Engineer Intern',
    organization: 'DocGen (docgen.dev)',
    period: 'March 2025 – April 2025',
    description:
      'Contributed significantly to frontend architecture and API integration for an AI-driven documentation generator startup.',
    url: 'https://docgen.dev',
    achievements: [
      'Crafted complex frontend interfaces and visualization tools using modern web frameworks.',
      'Integrated backend APIs and implemented robust authentication functionalities.',
      'Co-engineered critical user-facing features in a fast-paced, remote agile environment.',
    ],
  },
  {
    role: 'Open Source Contributor',
    organization: 'Mozilla Firefox Accounts (FxA)',
    period: 'February 2026 – Present',
    description:
      'Contributing to Mozilla Firefox Accounts (FxA) authentication platform. Submitting and merging pull requests to improve production-level authentication workflows.',
    url: 'https://github.com/mozilla',
    achievements: [
      'Contributed to Mozilla Firefox Accounts (FxA) authentication platform.',
      'Submitted and merged pull requests improving production-level authentication workflows.',
      <>
        PRs:{' '}
        <a
          href="https://github.com/mozilla/fxa/pull/19929"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline font-medium"
        >
          #19929
        </a>
        ,{' '}
        <a
          href="https://github.com/mozilla/fxa/pull/19930"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline font-medium"
        >
          #19930
        </a>
      </>,
    ],
  },
  {
    role: 'B.Tech in Computer Science and Engineering (Final Year UG)',
    organization: 'IIIT AP, India',
    period: '2023 – 2027',
    description:
      'Maintaining a top-tier academic standing with a strong focus on distributed systems, databases, and foundational computer science principles. Secured 1st Place in ZENITH Hackathon and serving as an active member of the technical community.',
    url: 'https://sreecharandesu.in',
  },
];

// --- Environment ---
export const CHANNEL_ID = process.env.CHANNEL_ID || 'UCUaEqn8aDVtHE9AaDekpQtQ';

export const command = 'curl -sL who.sreecharandesu.in | bash';

export const archivedCertifications: any[] = [
  {
    title: 'Artificial Intelligence: Search Methods for Problem Solving',
    issuer: 'NPTEL',
    date: 'November 2025',
    credentialId: 'NPTEL25CS88S3465700076',
    skills: ['Artificial Intelligence (AI)'],
    link: 'https://res.cloudinary.com/dy2fjgt46/image/upload/v1768635928/1763999111197_rtc4y0.jpg',
    image: 'https://res.cloudinary.com/dy2fjgt46/image/upload/v1768635928/1763999111197_rtc4y0.jpg',
    description: (
      <>
        A study of domain-independent search algorithms for intelligent problem solving, covering
        State Space Search and Heuristic Search.
      </>
    ),
  },
  {
    title: 'Cloud Computing',
    issuer: 'NPTEL',
    date: 'November 2025',
    credentialId: 'NPTEL25CS107S3365700018',
    description: (
      <>
        An exploration of cloud architecture, resource management, and service models (SaaS, PaaS,
        IaaS).
      </>
    ),
    skills: ['Cloud Computing'],
    link: 'https://www.imprzd.com/bi/NPTEL369446.html?channel=4',
    badge: 'Top 1%',
    image: 'https://res.cloudinary.com/dy2fjgt46/image/upload/v1768635965/1763999315281_h897bi.jpg',
  },
];

export const certifications: any[] = [];

export const leadershipHistory = [
  {
    role: 'Office Bearer',
    organization: 'TechXcel (University Technical Chapter)',
    period: '2023 – Present',
    description:
      'Orchestrating large-scale technical symposia (Ornate 2K24/25) and leading knowledge exchange platforms for Distributed Computing and Systems Research.',
    url: 'https://www.linkedin.com/company/101770534/',
  },
];
