'use client';

import { useState, useRef, useEffect } from 'react';
import { FaGithub, FaLinkedin, FaEnvelope, FaGlobe } from 'react-icons/fa';
import { SiOrcid } from 'react-icons/si';
import { Download, ChevronLeft, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';

const ResearchResumeContent = () => (
  <>
    {/* TECHNICAL & RESEARCH SKILLS */}
    <section className="mb-1.5">
      <h2
        className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-0.5"
        style={{ fontFamily: "'EB Garamond', serif" }}
      >
        Technical & Research Skills
      </h2>
      <div className="text-[10px] space-y-0.5">
        <div>
          <strong className="font-semibold">Mathematical & Theoretical:</strong> Linear Algebra,
          Probability, Algorithmic Analysis, Discrete Mathematics
        </div>
        <div>
          <strong className="font-semibold">Programming:</strong> C, C++, Python (NumPy, SciPy),
          TypeScript, JavaScript, Java, SQL, Shell
        </div>
        <div>
          <strong className="font-semibold">Systems & Infrastructure:</strong> Operating Systems,
          Networking fundamentals, Concurrency, Linux, Docker, PostgreSQL
        </div>
      </div>
    </section>

    {/* RESEARCH INTERESTS */}
    <section className="mb-1.5">
      <h2
        className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-0.5"
        style={{ fontFamily: "'EB Garamond', serif" }}
      >
        Research Interests
      </h2>
      <ul className="list-disc ml-4 text-[10px] space-y-0.5 text-zinc-700">
        <li>Quantum Cryptography and the BB84 secure key exchange protocol</li>
        <li>Numerical simulation of photon polarization and quantum cybersecurity frameworks</li>
        <li>Distributed systems design and high-reliability backend architecture</li>
        <li>Systems-level programming and formal methods in computation</li>
      </ul>
    </section>

    {/* RESEARCH & SYSTEMS PROJECTS */}
    <section className="mb-1.5">
      <h2
        className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-0.5"
        style={{ fontFamily: "'EB Garamond', serif" }}
      >
        Research & Systems Projects
      </h2>

      <div className="mb-0.5 text-[10px]">
        <div className="flex justify-between items-baseline mb-0.5">
          <div>
            <strong className="font-semibold text-[11px]">UIDAI Data Engine Architecture</strong>
            {' | '}
            <span className="text-zinc-600">Python, Domain-Driven Design, Distributed Scaling</span>
          </div>
        </div>
        <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-700">
          <li>
            <strong>Problem:</strong> Processing large-scale demographic & biometric data APIs
            reliably at scale.
          </li>
          <li>
            <strong>Approach:</strong> Architected a concurrent pipeline utilizing DDD principles;
            integrated multi-tier caching for optimized retrieval.
          </li>
          <li>
            <strong>Outcome:</strong> Deployed a high-performance API system minimizing
            computational query overhead significantly.
          </li>
        </ul>
      </div>

      <div className="mb-0.5 text-[10px]">
        <div className="flex justify-between items-baseline mb-0.5">
          <div>
            <strong className="font-semibold text-[11px]">UniZ Campus Automation Base</strong>
            {' | '}
            <span className="text-zinc-600">PostgreSQL, Concurrency, Systems Design</span>
          </div>
        </div>
        <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-700">
          <li>
            <strong>Problem:</strong> Inefficient real-time querying and tracking of 1,500+
            institutional records.
          </li>
          <li>
            <strong>Approach:</strong> Structured a role-based concurrent backend; implemented
            normalized relational schemas in PostgreSQL.
          </li>
          <li>
            <strong>Outcome:</strong> Achieved a 25% query latency reduction and improved system
            orchestration reliability.
          </li>
        </ul>
      </div>

      <div className="mb-0.5 text-[10px]">
        <div className="flex justify-between items-baseline mb-0.5">
          <div>
            <strong className="font-semibold text-[11px]">DocgenAI Semantic Parser</strong>
            {' | '}
            <span className="text-zinc-600">Analytical Parsing, Memory Optimization, Redis</span>
          </div>
        </div>
        <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-700">
          <li>
            <strong>Problem:</strong> Automated parsing and abstraction of complex codebases into
            structured semantic documents.
          </li>
          <li>
            <strong>Approach:</strong> Engineered fast-inference backend with advanced layer caching
            for large text block processing.
          </li>
          <li>
            <strong>Outcome:</strong> Decreased repeat computational evaluation costs by 35% and
            optimized pipeline latency.
          </li>
        </ul>
      </div>
    </section>

    {/* CERTIFICATIONS */}
    <section className="mb-1.5">
      <h2
        className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-0.5"
        style={{ fontFamily: "'EB Garamond', serif" }}
      >
        Certifications
      </h2>
      <ul className="list-disc ml-4 text-[10px] space-y-0.5 text-zinc-700">
        <li>Artificial Intelligence: Search Methods for Problem Solving — NPTEL (November 2025)</li>
        <li>Cloud Computing — NPTEL (November 2025)</li>
        <li>
          Career Essentials in Generative AI by Microsoft and LinkedIn — Microsoft (February 2025)
        </li>
        <li>Introduction to Artificial Intelligence — LinkedIn (February 2025)</li>
      </ul>
    </section>

    {/* ACHIEVEMENTS & LEADERSHIP */}
    <section className="mb-1.5">
      <h2
        className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-0.5"
        style={{ fontFamily: "'EB Garamond', serif" }}
      >
        Achievements & Leadership
      </h2>
      <ul className="list-disc ml-4 text-[10px] space-y-0.5 text-zinc-700">
        <li>
          <strong>Open Source (Mozilla):</strong> Improved production-grade authentication systems;
          merged upstream fixes (PRs #19929, #19930).
        </li>
        <li>
          <strong>Hackathons:</strong> 1st Place — ZENITH Hackathon (Top 1 of 38 teams); Cleared
          First Round — Flipkart GRID 7.0 (2025).
        </li>
        <li>
          <strong>NSS Volunteer & HHO Head Representative:</strong> Organized community events and
          led social impact initiatives (2023–Present).
        </li>
        <li>
          <strong>Academic Merit:</strong> Top 1% in RGUKT Entrance Exam (967/73,548); consistently
          in top academic percentiles.
        </li>
      </ul>
    </section>

    {/* EDUCATION */}
    <section className="mb-1.5">
      <h2
        className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-0.5"
        style={{ fontFamily: "'EB Garamond', serif" }}
      >
        Education
      </h2>

      <div className="mb-0.5 text-[10px]">
        <div className="flex justify-between">
          <strong className="font-semibold text-[11px]">
            Rajiv Gandhi University of Knowledge Technologies
          </strong>
          <strong className="font-medium">2023 – 2027</strong>
        </div>
        <div className="text-zinc-800">B.Tech in Computer Science and Engineering — CGPA: 9.3</div>
      </div>

      <div className="mb-0.5 text-[10px]">
        <div className="flex justify-between">
          <strong className="font-semibold text-[11px]">RGUKT Pre-University Course</strong>
          <strong className="font-medium">2021 – 2023</strong>
        </div>
        <div className="text-zinc-800">
          Specialization in Mathematics, Physics, and Chemistry — Score: 97%
        </div>
      </div>

      <div className="mb-0.5 text-[10px]">
        <div className="flex justify-between">
          <strong className="font-semibold text-[11px]">Pragathi High School</strong>
          <strong className="font-medium">2020 – 2021</strong>
        </div>
        <div className="text-zinc-800">Secondary School Education (Class X — 10/10 CGPA)</div>
      </div>
    </section>

    {/* RELEVANT COURSEWORK */}
    <section>
      <h2
        className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-0.5"
        style={{ fontFamily: "'EB Garamond', serif" }}
      >
        Relevant Coursework
      </h2>
      <div className="text-[10px] leading-[1.3] flex flex-wrap gap-x-3 gap-y-0.5 text-zinc-700">
        <span>Linear Algebra</span>
        <span>·</span>
        <span>Probability & Statistics</span>
        <span>·</span>
        <span>Discrete Mathematics</span>
        <span>·</span>
        <span>Data Structures & Algorithms</span>
        <span>·</span>
        <span>Operating Systems</span>
        <span>·</span>
        <span>Computer Networks</span>
        <span>·</span>
        <span>Database Systems</span>
      </div>
    </section>
  </>
);

const sectionHeading = (title: string) => (
  <h2
    className="text-[11px] font-semibold uppercase tracking-[0.02em] border-b border-black mb-1.5 pb-0.5"
    style={{ fontFamily: "'EB Garamond', serif" }}
  >
    {title}
  </h2>
);

const SWEResumeContent = () => (
  <>
    <section className="mb-2.5">
      {sectionHeading('Summary')}
      <p className="text-[10px] leading-[1.45] text-zinc-800">
        Software Engineer building products, contributing to open source, and learning across backend
        systems, AI, and SaaS. Own features end-to-end: requirements, API design, authentication,
        database modeling, frontend integration, deployment, and iteration with real users. Fit for
        startup/product engineering roles that need speed, ownership, and reliability.
      </p>
    </section>

    <section className="mb-2.5">
      {sectionHeading('Technical Skills')}
      <div className="text-[10px] space-y-0.5 leading-[1.4] text-zinc-800">
        <div>
          <strong className="font-semibold">Languages:</strong> TypeScript, JavaScript, Python, Go,
          Java, SQL
        </div>
        <div>
          <strong className="font-semibold">Backend & APIs:</strong> Node.js, Express, FastAPI, REST
          API design, WebSockets, JWT auth, RBAC, Prisma ORM, rate limiting, caching strategies,
          system design
        </div>
        <div>
          <strong className="font-semibold">Frontend:</strong> React, Next.js (App Router, SSR),
          Tailwind CSS, responsive & accessible UI
        </div>
        <div>
          <strong className="font-semibold">Databases & Infrastructure:</strong> PostgreSQL (Neon),
          MongoDB, Redis, Docker, AWS, Cloudflare, NGINX, Linux, Git, GitHub Actions CI/CD, Vercel
        </div>
        <div>
          <strong className="font-semibold">AI & Product:</strong> AI API integration, OCR pipelines,
          deep learning fundamentals, SaaS billing & subscriptions (Razorpay), webhooks, developer
          tooling
        </div>
      </div>
    </section>

    <section className="mb-2.5">
      {sectionHeading('Experience')}

      <div className="mb-2 text-[10px]">
        <div className="flex justify-between items-baseline gap-2">
          <p className="font-semibold text-[11px] text-zinc-950">
            Open Source Contributor | Mozilla FxA, Cal.DIY, OpenSRE
          </p>
          <p className="font-medium whitespace-nowrap">February 2026 - Present</p>
        </div>
        <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-800">
          <li>
            Landed merged contributions in Mozilla Firefox Accounts (FxA), touching production
            authentication and metrics systems after maintainer code review.
          </li>
          <li>
            Shipped merged fixes to Cal.DIY scheduling infrastructure and OpenSRE AI SRE tooling —
            real upstream projects, not portfolio-only forks (
            <a
              href="https://github.com/mozilla/fxa/pulls?q=is%3Apr+is%3Amerged+author%3Asreecharan-desu"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-zinc-300 underline-offset-2"
            >
              merged PRs
            </a>
            : fxa#19929, fxa#20799, cal.diy#29673, opensre#3240).
          </li>
        </ul>
      </div>

      <div className="mb-2 text-[10px]">
        <div className="flex justify-between items-baseline gap-2">
          <p className="font-semibold text-[11px] text-zinc-950">
            Software Engineer |{' '}
            <a
              href="https://abcchess.org"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-zinc-300 underline-offset-2"
            >
              ABC Chess
            </a>
          </p>
          <p className="font-medium whitespace-nowrap">March 2026 - June 2026</p>
        </div>
        <p className="text-zinc-700">Contract · Chess education SaaS</p>
        <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-800">
          <li>
            Shipped production features across backend APIs, authentication, and full-stack workflows
            serving coaches, parents, and students.
          </li>
          <li>
            Partnered with founders to take product requirements from scope to release, owning the full
            build-and-iterate loop.
          </li>
          <li>
            Streamlined curriculum and app-integration paths, cutting frontend-to-backend latency and
            simplifying production API contracts.
          </li>
        </ul>
      </div>

      <div className="text-[10px]">
        <div className="flex justify-between items-baseline gap-2">
          <p className="font-semibold text-[11px] text-zinc-950">
            Software Engineer Intern | DocGen
          </p>
          <p className="font-medium whitespace-nowrap">March 2025 - April 2025</p>
        </div>
        <p className="text-zinc-700">AI documentation startup</p>
        <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-800">
          <li>
            Owned frontend-to-API integration for an AI documentation product and reduced critical-path
            request latency by 40%.
          </li>
          <li>
            Implemented JWT authentication and secure API handling for production feature work.
          </li>
          <li>
            Shipped user-facing features in a founder-led environment where speed and product feedback
            mattered daily.
          </li>
        </ul>
      </div>
    </section>

    <section className="mb-2.5">
      {sectionHeading('Selected Projects')}

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[9.5px] leading-[1.32]">
        <div>
          <p className="font-semibold text-[10.5px] text-zinc-950">
            GetPGN | Next.js, PostgreSQL, Redis, AI APIs
          </p>
          <p className="text-zinc-700">
            <a
              href="https://getpgn.in"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-zinc-300 underline-offset-2"
            >
              getpgn.in
            </a>
          </p>
          <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-800">
            <li>
              Built paid AI SaaS converting handwritten chess scoresheets into validated PGN files,
              reducing digitization from minutes to seconds.
            </li>
            <li>
              Designed auth, Razorpay Free/Pro subscriptions, cloud storage, board replays, and
              Redis-backed APIs on PostgreSQL.
            </li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-[10.5px] text-zinc-950">
            SynapStore | TypeScript, React, PostgreSQL, Docker
          </p>
          <p className="text-zinc-700">
            <a
              href="https://synapstore.sreecharandesu.in"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-zinc-300 underline-offset-2"
            >
              synapstore.sreecharandesu.in
            </a>
          </p>
          <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-800">
            <li>
              Architected pharmacy inventory backend handling 10k+ concurrent transactions without
              race conditions.
            </li>
            <li>
              Cut search latency by 45% with role-based schemas and containerized deployments for
              reproducible environments.
            </li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-[10.5px] text-zinc-950">
            SABER | TypeScript, Node.js, PostgreSQL
          </p>
          <p className="text-zinc-700">
            <a
              href="https://saber.sreecharandesu.in"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-zinc-300 underline-offset-2"
            >
              saber.sreecharandesu.in
            </a>
          </p>
          <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-800">
            <li>
              Built swipe-based job marketplace with matching APIs, real-time job discovery, and
              candidate/job interaction models.
            </li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-[10.5px] text-zinc-950">
            UniZ | Next.js, Prisma, PostgreSQL, Redis
          </p>
          <p className="text-zinc-700">
            <a
              href="https://uniz.rguktong.in"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-zinc-300 underline-offset-2"
            >
              uniz.rguktong.in
            </a>
          </p>
          <ul className="list-disc ml-4 mt-0.5 space-y-0.5 text-zinc-800">
            <li>
              Built adopted campus infrastructure for 1,500+ student records, JWT RBAC, and indexed
              PostgreSQL schemas.
            </li>
            <li>Reduced admin effort by 40% and improved query speed by 25%.</li>
          </ul>
        </div>
      </div>
    </section>

    <section className="mb-2.5">
      {sectionHeading('Achievements')}
      <ul className="list-disc ml-4 text-[10px] space-y-0.5 text-zinc-800">
        <li>Winner — Zenith Hackathon (MLRIT), ranked #1 of 38 teams (National Level)</li>
        <li>3rd Place — VR Siddhartha National Hackathon · Smart India Hackathon Finalist</li>
        <li>Cleared Round 1 — Flipkart GRID 7.0 Coding Challenge (2025)</li>
        <li>Merged open-source contributions to Mozilla FxA, Cal.DIY, and OpenSRE</li>
        <li>Top 1% in state entrance examination — Rank 967 of 73,500+ candidates</li>
      </ul>
    </section>

    <section className="mb-2.5">
      {sectionHeading('Certifications')}
      <ul className="list-disc ml-4 text-[10px] space-y-0.5 text-zinc-800">
        <li>
          <a
            href="https://ibb.co/VYRRkYtZ"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-zinc-300 underline-offset-2"
          >
            Foundations of Deep Learning: Concepts and Applications
          </a>{' '}
          — NPTEL, IISc Bangalore (May 2026)
        </li>
        <li>
          <a
            href="https://ibb.co/MmYh9MV"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-zinc-300 underline-offset-2"
          >
            Object Oriented System Development Using UML, Java and Patterns
          </a>{' '}
          — NPTEL, IIT Kharagpur (May 2026)
        </li>
        <li>
          <a
            href="https://www.imprzd.com/bi/NPTEL369446.html?channel=4"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-zinc-300 underline-offset-2"
          >
            Cloud Computing
          </a>{' '}
          — NPTEL, IIT Kharagpur (November 2025) · Top 1% badge
        </li>
      </ul>
    </section>

    <section className="mb-2.5">
      {sectionHeading('Education')}
      <div className="mb-1 text-[10px]">
        <div className="flex justify-between items-baseline gap-2">
          <p className="font-semibold text-[11px] text-zinc-950">
            B.Tech, Computer Science and Engineering | IIIT AP | CGPA 9.3/10
          </p>
          <p className="font-medium whitespace-nowrap">2023 - 2027</p>
        </div>
        <p className="text-zinc-700 leading-[1.4]">
          Coursework: Distributed Systems, Databases, Data Structures and Algorithms, Operating
          Systems, Computer Networks
        </p>
      </div>
      <div className="text-[10px]">
        <div className="flex justify-between items-baseline gap-2">
          <p className="font-semibold text-[11px] text-zinc-950">
            Pre-University Course (MPC) | IIIT AP | CGPA 9.74/10
          </p>
          <p className="font-medium whitespace-nowrap">2021 - 2023</p>
        </div>
      </div>
    </section>

    <section>
      {sectionHeading('Interests')}
      <p className="text-[10px] leading-[1.4] text-zinc-800">
        Backend Systems · Distributed Systems · Open Source · AI Engineering · Tech content creation
        (YouTube) · Chess · Reading · Music · Dancing
      </p>
    </section>
  </>
);

export default function ResumeClient({ view }: { view: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [copySuccess, setCopySuccess] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (typeof window === 'undefined') return;

    setIsGenerating(true);
    try {
      // @ts-ignore
      const html2pdf = (await import('html2pdf.js')).default;
      const element = containerRef.current;
      if (!element) return;

      const opt = {
        margin: 0,
        filename: 'DESU_SREECHARAN_RESUME.pdf',
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
        },
        jsPDF: {
          unit: 'mm' as const,
          format: 'a4' as const,
          orientation: 'portrait' as const,
        },
      };

      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error('PDF Generation Error:', error);
      window.print();
    } finally {
      setIsGenerating(false);
    }
  };



  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const isClean = view === 'clean';

  return (
    <div className="min-h-screen print:min-h-0 bg-[#f8f9fa] flex flex-col items-center print:block pt-24 print:pt-0 pb-12 md:py-24 relative font-['Inter',sans-serif] text-zinc-900 overflow-y-auto print:p-0 print:bg-white print:overflow-visible overflow-x-hidden">
      {/* BACKGROUND (Hidden on print) */}
      <div className="fixed inset-0 z-0 pointer-events-none print:hidden overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
        <div
          className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-zinc-200/40 rounded-full blur-[120px] animate-pulse"
          style={{ animationDuration: '8s' }}
        />
        <div
          className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-zinc-100/60 rounded-full blur-[120px] animate-pulse"
          style={{ animationDuration: '12s' }}
        />
      </div>

      {/* ARCHIVE NOTE (Hidden on print) */}
      <p className="relative z-10 mb-4 px-4 text-center text-[11px] text-zinc-500 print:hidden">
        Archived snapshot. For the current resume, see{' '}
        <a
          href="https://www.sreecharandesu.in/resume"
          className="underline underline-offset-2 hover:text-zinc-800"
        >
          sreecharandesu.in/resume
        </a>
        .
      </p>

      {/* UNIFIED UI ACTIONS BAR */}
      <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-fit print:hidden scale-90 sm:scale-100 origin-top">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex items-center gap-1 p-1 bg-white/80 backdrop-blur-xl border border-white shadow-[0_8px_32px_rgba(0,0,0,0.08)] rounded-full ring-1 ring-black/[0.03]"
        >
          {/* Back Button */}
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 pl-3 pr-4 py-1.5 text-xs sm:text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80 rounded-full transition-all group"
          >
            <ChevronLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>Portfolio</span>
          </button>

          <div className="w-[1px] h-3 bg-zinc-200 mx-1" />
          <button
            onClick={handleDownload}
            disabled={isGenerating}
            className={`flex items-center gap-2 px-3 sm:pl-3 sm:pr-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-all active:scale-[0.98] ${
              isGenerating
                ? 'bg-zinc-400 cursor-wait'
                : 'bg-zinc-900 hover:bg-zinc-800 shadow-md hover:shadow-lg text-white'
            }`}
          >
            {isGenerating ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            <span className="hidden sm:inline">
              {isGenerating ? 'Generating...' : 'Download PDF'}
            </span>
          </button>
        </motion.div>
      </nav>

      <style jsx global>{`
        @page {
          size: A4 portrait;
          margin: 0;
        }
        @media print {
          body {
            background: white !important;
            -webkit-print-color-adjust: exact;
          }
          .print\\:hidden {
            display: none !important;
          }
          .resume-container {
            box-shadow: none !important;
            margin: 0 !important;
            padding: 9mm !important;
            border: none !important;
            width: 210mm !important;
            min-height: auto !important;
            height: auto !important;
            max-height: 297mm !important;
            overflow: hidden !important;
            transform: none !important;
          }
        }
      `}</style>

      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
        ref={containerRef}
        className="resume-container relative z-10 bg-white px-6 py-7 md:px-[11mm] md:py-[8mm] w-full max-w-[210mm] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] border border-zinc-100 print:shadow-none print:w-[210mm] print:max-h-[297mm] print:overflow-hidden print:p-[9mm] print:mx-0 print:my-0 text-left hyphens-none text-zinc-900 scale-[0.48] sm:scale-[0.85] md:scale-100 origin-top print:scale-100 print:origin-top-left"
        style={{ lineHeight: '1.4', fontFamily: "'Inter', sans-serif" }}
      >
        {/* HEADER */}
        {isClean ? (
          <header className="text-center mb-4">
            <h1
              className="text-[26px] font-medium tracking-[0.03em] uppercase leading-[1.1]"
              style={{ fontFamily: "'EB Garamond', serif" }}
            >
              Sreecharan Desu
            </h1>
            <div className="flex justify-center flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium mt-2 text-zinc-800">
              <span className="flex items-center gap-1">
                <FaEnvelope size={9} />{' '}
                <a href="mailto:sreecharan309@gmail.com" className="hover:underline">
                  sreecharan309@gmail.com
                </a>
              </span>
              <span className="flex items-center gap-1">
                <FaLinkedin size={9} />{' '}
                <a
                  href="https://linkedin.com/in/sreecharan-desu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  linkedin.com/in/sreecharan-desu
                </a>
              </span>
              <span className="flex items-center gap-1">
                <FaGithub size={9} />{' '}
                <a
                  href="https://github.com/sreecharan-desu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  github.com/sreecharan-desu
                </a>
              </span>
              <span className="flex items-center gap-1">
                <SiOrcid size={9} color="#A6CE39" />{' '}
                <a
                  href="https://orcid.org/0009-0005-7526-0557"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  0009-0005-7526-0557
                </a>
              </span>
            </div>
          </header>
        ) : (
          <header className="text-center mb-2.5">
            <h1
              className="text-[26px] font-medium tracking-[0.03em] uppercase leading-[1.1] mb-0.5"
              style={{ fontFamily: "'EB Garamond', serif" }}
            >
              Sreecharan Desu
            </h1>
            <p className="text-[10px] font-semibold text-zinc-800 mb-0.5">
              Software Engineer · Backend Systems · AI Products · SaaS
            </p>
            <p className="text-[10px] font-medium text-zinc-600 mb-1.5">
              Ongole, India · Open to onsite, hybrid & remote
            </p>
            <div className="flex justify-center flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-zinc-800">
              <span className="flex items-center gap-1">
                <FaEnvelope size={9} />{' '}
                <a href="mailto:sreecharan309@gmail.com" className="hover:underline">
                  sreecharan309@gmail.com
                </a>
              </span>
              <span className="flex items-center gap-1">
                <FaLinkedin size={9} />{' '}
                <a
                  href="https://linkedin.com/in/sreecharan-desu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  linkedin.com/in/sreecharan-desu
                </a>
              </span>
              <span className="flex items-center gap-1">
                <FaGithub size={9} />{' '}
                <a
                  href="https://github.com/sreecharan-desu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  github.com/sreecharan-desu
                </a>
              </span>
              <span className="flex items-center gap-1">
                <FaGlobe size={9} />{' '}
                <a
                  href="https://sreecharandesu.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  sreecharandesu.in
                </a>
              </span>
            </div>
          </header>
        )}

        {isClean ? <ResearchResumeContent /> : <SWEResumeContent />}
      </motion.div>
    </div>
  );
}
