'use client';

import { Github, Twitter, Mail, Linkedin, ExternalLink, ArrowUpRight, X, FileText, ChevronRight, Calendar, GitFork, Star as StarIcon, Clock, Database, Layers, Home, BookOpen, Youtube } from 'lucide-react';
import { FaGithub, FaLinkedin, FaDocker, FaAws, FaNodeJs, FaReact, FaPython, FaMicrosoft } from 'react-icons/fa6';
import { SiTypescript, SiNextdotjs, SiTailwindcss, SiPostgresql, SiMongodb, SiPrisma, SiFramer, SiVercel, SiExpress, SiVite, SiJavascript, SiFlutter, SiNginx, SiOrcid } from 'react-icons/si';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

const GenerativeArtScene = dynamic(
  () =>
    import('@/components/ui/clean-page-generative-art').then(
      (mod) => mod.CleanPageGenerativeArtScene
    ),
  {
    ssr: false,
    loading: () => <div className="w-full h-full bg-transparent" />,
  }
);

import { motion, AnimatePresence } from 'framer-motion';
import { socialLinks, Web2Projects, archivedCertifications, clean_experiences } from '@/lib/socials';

// --- Types & Config ---

const profile = {
  name: 'sreecharan.',
  role: 'Final Year UG',
  location: 'IIIT AP, India',
  description:
    'Full-stack engineer specializing in backend systems, API design, and scalable Node.js architectures with real-world production experience. Focused on high-reliability systems and distributed architectures.',
  contactEmails: ['sreecharan309@gmail.com'],
};

const AllProjects = [...Web2Projects];

const navItems = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'notes', label: 'Certifications' },
];

/**
 * Hook to Scrape/Fetch Image for a Certification URL
 */
const useScrapedCertImage = (cert: any) => {
  const [imageUrl, setImageUrl] = useState<string | null>(cert.image || null);
  const [loading, setLoading] = useState(!cert.image && !!cert.link);

  useEffect(() => {
    if (imageUrl) {
      setLoading(false);
      return;
    }

    if (!cert.link || !cert.link.startsWith('http')) {
      setLoading(false);
      return;
    }

    const cacheKey = `cert_meta_${cert.link}`;
    const cachedData = localStorage.getItem(cacheKey);

    if (cachedData) {
      setImageUrl(cachedData);
      setLoading(false);
      return;
    }

    const fetchImage = async () => {
      try {
        const res = await fetch(`/api/certificate?url=${encodeURIComponent(cert.link)}`);
        const data = await res.json();
        if (data.image) {
          setImageUrl(data.image);
          localStorage.setItem(cacheKey, data.image);
        }
      } catch (e) {
        // silent failure
      } finally {
        setLoading(false);
      }
    };

    fetchImage();
  }, [cert.link, imageUrl]);

  return { imageUrl, loading };
};

const Dock = ({
  activeSection,
  onNavigate,
}: {
  activeSection: string;
  onNavigate: (id: string) => void;
}) => {
  return (
    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 w-auto max-w-[95vw] no-scrollbar rounded-full transition-all duration-500">
      <div className="flex items-center gap-1 px-3 py-2 bg-white/70 backdrop-blur-2xl border border-zinc-200/40 shadow-[0_12px_40px_rgb(0,0,0,0.08)] rounded-full hover:shadow-[0_12px_40px_rgb(0,0,0,0.12)] transition-all">
        {/* Home Section */}
        <button
          onClick={() => onNavigate('about')}
          className={`relative p-2.5 rounded-full transition-all duration-300 group ${activeSection === 'about' ? 'bg-zinc-100/80 shadow-inner' : 'hover:bg-zinc-50'}`}
        >
          <Home
            size={18}
            strokeWidth={1.5}
            className={`transition-colors duration-300 ${activeSection === 'about' ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-600'}`}
          />
          <span className="absolute -top-12 left-1/2 -translate-x-1/2 px-2.5 py-1.5 bg-zinc-900/90 backdrop-blur text-white text-[10px] font-medium rounded-lg opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all whitespace-nowrap pointer-events-none shadow-xl border border-white/10 uppercase tracking-widest">
            Home
          </span>
        </button>

        <div className="w-px h-5 bg-zinc-200/60 mx-1.5" />

        {/* Resume Link commented out as requested */}
        {/* <a
          href="https://www.sreecharandesu.in/resume"
          target="_blank"
          className="relative p-2.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50 rounded-full transition-all duration-300 group"
        >
          <FileText size={18} strokeWidth={1.5} />
          <span className="absolute -top-12 left-1/2 -translate-x-1/2 px-2.5 py-1.5 bg-zinc-900/90 backdrop-blur text-white text-[10px] font-medium rounded-lg opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all whitespace-nowrap pointer-events-none shadow-xl border border-white/10 uppercase tracking-widest">
            Resume
          </span>
        </a>

        <div className="w-px h-5 bg-zinc-200/60 mx-1.5" /> */}

        {/* Connections bar */}
        <div className="flex items-center gap-0.5">
          {socialLinks.map((link) => {
            const Icon =
              link.name === 'GitHub'
                ? Github
                : link.name === 'X'
                  ? Twitter
                  : link.name === 'LinkedIn'
                    ? Linkedin
                    : link.name === 'YouTube'
                      ? Youtube
                      : Mail;
            return (
              <a
                key={link.name}
                href={link.url}
                target="_blank"
                className="relative p-2.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50 rounded-full transition-all duration-300 group"
              >
                <Icon size={18} strokeWidth={1.5} />
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 px-2.5 py-1.5 bg-zinc-900/90 backdrop-blur text-white text-[10px] font-medium rounded-lg opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all whitespace-nowrap pointer-events-none shadow-xl border border-white/10 uppercase tracking-widest">
                  {link.name}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// --- Centralized Highlight Engine ---
const HighlightText = ({
  text,
  className = '',
}: {
  text: string | React.ReactNode;
  className?: string;
}) => {
  if (typeof text !== 'string') return <span className={className}>{text}</span>;

  const keywords = [
    'Computer Science',
    'backend infrastructure',
    'system design',
    'scalable software',
    'isro',
    'high-reliability systems',
    'backend architecture',
    'cloud architecture',
    'resource management',
    'distributed systems',
    'data engineering',
    'high-performance',
    'scalability',
    'high-availability',
    'rbac',
    'ci/cd',
    'docker',
    'kubernetes',
    'microservices',
    'edge-infrastructure',
    'distributable data engineering pipeline',
    'biometric trend modeling',
    'scalable university backend infrastructure',
    'role-based access control (rbac)',
    'high-availability tracking systems',
    'ai-driven code analysis infrastructure',
    'distributed inference models',
    'digital infrastructure for natpac',
    'concurrent telemetry streams',
    'distributed state management',
    'transactional backend platform',
    'high-reliability ledger systems',
    'fine-grained authorization protocols',
    'authentication platform',
    'database operations',
    'Quantum Cryptography',
  ];

  let res: any[] = [text];
  keywords.forEach((word, wordIdx) => {
    let nextRes: any[] = [];
    res.forEach((part, partIdx) => {
      if (typeof part !== 'string') {
        nextRes.push(part);
        return;
      }
      const regex = new RegExp(`(${word.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')})`, 'gi');
      const pieces = part.split(regex);
      pieces.forEach((piece, i) => {
        if (piece.toLowerCase() === word.toLowerCase()) {
          nextRes.push(
            <span
              key={`${wordIdx}-${partIdx}-${i}`}
              className="bg-yellow-100/80 px-1 rounded-sm text-zinc-900 font-medium cursor-text"
            >
              {piece}
            </span>
          );
        } else if (piece) {
          nextRes.push(piece);
        }
      });
    });
    res = nextRes;
  });

  return <div className={className}>{res}</div>;
};

// --- Detail Panel Component ---
const DetailPanel = ({ item, onClose }: { item: any; onClose: () => void }) => {
  if (!item) {
    return (
      <div className="h-full flex items-center justify-center bg-white border-l border-zinc-100">
        {/* Empty state matches the clean look */}
      </div>
    );
  }

  // Determine content type (Blog vs Project/Exp/Cert)
  const isBlog = item.slug && item.frontmatter;

  const liveLink = item.liveUrl;
  const githubLink = item.githubUrl;
  const certLink = item.link;
  const isPdf = item.isPdf;
  const pdfUrl = item.pdfUrl;

  // Helper to format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Recently';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  return (
    <div className="h-full flex flex-col bg-white border-l border-zinc-200 animate-in slide-in-from-right-4 duration-300 shadow-2xl shadow-zinc-200/50 w-full font-sans">
      {/* Header Section with Image if Available */}
      <div className="relative shrink-0 border-b border-zinc-50 bg-zinc-50/30">
        <div className="p-5 pb-5">
          {/* Generative Art or Main Image */}
          {(item.image || (isBlog && item.frontmatter.image)) && (
            <div className="mb-6 rounded-xl overflow-hidden border border-zinc-200 shadow-sm aspect-video bg-white">
              <img
                src={item.image || item.frontmatter.image}
                alt={isBlog ? item.frontmatter.title : item.title}
                className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-700"
              />
            </div>
          )}

          <div className="pr-8">
            {/* Title */}
            <h2 className="text-3xl font-['EB_Garamond',serif] font-bold text-zinc-900 mb-2 leading-tight">
              {isBlog ? item.frontmatter.title : item.title}
            </h2>

            {/* Meta Line */}
            <div className="flex items-center gap-3 text-xs font-medium text-zinc-500 font-mono mt-3">
              {(item.period || (isBlog && item.frontmatter.date)) && (
                <span className="flex items-center gap-1.5 bg-zinc-100 px-2 py-1 rounded">
                  <Calendar size={12} /> {item.period || item.frontmatter.date}
                </span>
              )}
              {item.status && (
                <span
                  className={`flex items-center gap-1.5 px-2 py-1 rounded capitalize ${item.status === 'online' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${item.status === 'online' ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`}
                  ></span>
                  {item.status}
                </span>
              )}
            </div>

            {/* Action Buttons (Top) */}
            {!isBlog && (liveLink || githubLink || (isPdf && pdfUrl)) && (
              <div className="flex gap-3 mt-6">
                {isPdf && pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm group"
                  >
                    View Report{' '}
                    <ArrowUpRight
                      size={14}
                      className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                    />
                  </a>
                )}
                {liveLink && (
                  <a
                    href={liveLink}
                    target="_blank"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900 text-white rounded-md text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm group"
                  >
                    Visit Site{' '}
                    <ArrowUpRight
                      size={14}
                      className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                    />
                  </a>
                )}
                {githubLink && (
                  <a
                    href={githubLink}
                    target="_blank"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-white border border-zinc-200 text-zinc-700 rounded-md text-sm font-medium hover:bg-zinc-50 transition-colors group"
                  >
                    Source Code{' '}
                    <Github size={14} className="group-hover:rotate-12 transition-transform" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* GitHub Stats Row (If available) */}
        {item.githubData && (
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-zinc-50 rounded-lg border border-zinc-100 flex flex-col items-center justify-center text-center gap-0.5">
              <StarIcon size={14} className="text-amber-500 fill-amber-500" />
              <span className="text-sm font-bold text-zinc-900">{item.githubData.stars}</span>
              <span className="text-[9px] text-zinc-400 uppercase tracking-wider">Stars</span>
            </div>
            <div className="p-2 bg-zinc-50 rounded-lg border border-zinc-100 flex flex-col items-center justify-center text-center gap-0.5">
              <GitFork size={14} className="text-zinc-500" />
              <span className="text-sm font-bold text-zinc-900">{item.githubData.forks}</span>
              <span className="text-[9px] text-zinc-400 uppercase tracking-wider">Forks</span>
            </div>
            <div className="p-2 bg-zinc-50 rounded-lg border border-zinc-100 flex flex-col items-center justify-center text-center gap-0.5">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-[10px] font-medium text-zinc-900 mt-1 line-clamp-1">
                TypeScript
              </span>
              <span className="text-[9px] text-zinc-400 uppercase tracking-wider">Language</span>
            </div>
            <div className="p-2 bg-zinc-50 rounded-lg border border-zinc-100 flex flex-col items-center justify-center text-center gap-0.5">
              <Clock size={14} className="text-zinc-400" />
              <span className="text-[10px] font-bold text-zinc-900 mt-1 whitespace-nowrap">
                {formatDate(item.githubData.lastPushed)}
              </span>
              <span className="text-[9px] text-zinc-400 uppercase tracking-wider">Updated</span>
            </div>
          </div>
        )}

        {/* Description */}
        <div>
          <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-3 flex items-center gap-2">
            <FileText size={14} className="text-zinc-400" /> About
          </h3>
          <div className="prose prose-zinc prose-sm max-w-none text-zinc-600 leading-relaxed font-light">
            {isBlog ? (
              <div className="whitespace-pre-wrap font-sans">{item.content}</div>
            ) : (
              <>
                <div className="text-base">{item.description}</div>

                {item.achievements && item.achievements.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {item.achievements.map((ach: string, i: number) => (
                      <li key={i} className="flex gap-2 items-start text-sm">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 opacity-60" />
                        <span>{ach}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>

        {/* Tech Stack */}
        {!isBlog && (
          <div>
            <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Layers size={14} className="text-zinc-400" /> Technology
            </h3>
            <div className="flex flex-wrap gap-2">
              {item.tech?.map((t: string, idx: number) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 bg-white border border-zinc-200 text-zinc-600 text-xs font-medium rounded-md shadow-sm"
                >
                  {t}
                </span>
              ))}
              {item.skills?.map((t: string, idx: number) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 bg-blue-50 border border-blue-100 text-blue-700 text-xs font-medium rounded-md"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Topics (if GitHub Data) */}
        {item.githubData?.topics && item.githubData.topics.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Database size={14} className="text-zinc-400" /> Topics
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {item.githubData.topics.map((topic: string, idx: number) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 bg-zinc-50 text-zinc-500 border border-zinc-100 text-[10px] rounded-full hover:bg-zinc-100 transition-colors cursor-default"
                >
                  #{topic}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Verify Link for Certs */}
        {certLink && (
          <div className="pt-4 border-t border-zinc-100">
            <a
              href={certLink}
              target="_blank"
              className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
            >
              Verify Credential <ExternalLink size={14} />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default function CleanPage({ blogs = [] }: { blogs?: any[] }) {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('about');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  // Scroll to top on section change
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeSection]);

  useEffect(() => {
    const now = new Date();
    const expiry = new Date('2026-02-07');

    if (now < expiry) {
      setShowAnnouncement(true);
      const timer = setTimeout(() => setShowAnnouncement(false), 5000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Sync with URL for back button support
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && navItems.some((item) => item.id === hash)) {
        setActiveSection(hash);
      } else if (!hash) {
        setActiveSection('about');
      }
    };

    window.addEventListener('popstate', handleHashChange);
    handleHashChange(); // Initial check

    return () => window.removeEventListener('popstate', handleHashChange);
  }, []);

  const handleNavigate = (id: string) => {
    setActiveSection(id);
    if (id === 'about') {
      window.history.pushState(null, '', window.location.pathname);
    } else {
      window.history.pushState(null, '', `#${id}`);
    }
    setSelectedItem(null);
  };

  const AboutContent = () => {
    const [age, setAge] = useState<number>(0);

    useEffect(() => {
      const birthDate = new Date('2006-07-30T00:00:00');
      const updateAge = () => {
        const now = new Date();
        const diff = now.getTime() - birthDate.getTime();
        const years = diff / (1000 * 60 * 60 * 24 * 365.25);
        setAge(years);
        requestAnimationFrame(updateAge);
      };
      const frame = requestAnimationFrame(updateAge);
      return () => cancelAnimationFrame(frame);
    }, []);

    return (
      <div className="py-12 sm:py-24 max-w-6xl">
        {/* Hero / Profile Header - Side-by-Side layout as per reference */}
        <div className="flex flex-row items-center justify-between gap-6 sm:gap-12 mb-16 sm:mb-24">
          <div className="flex-1 min-w-0">
            <p className="text-xl sm:text-2xl font-sans text-zinc-500 lowercase tracking-wide mb-2">
              hi i&apos;m
            </p>
            <h1 className="text-4xl sm:text-7xl font-sans font-bold text-zinc-900 leading-[1.05] tracking-tight mb-4 lowercase">
              sreecharan.
            </h1>
            <div className="text-base sm:text-lg text-zinc-500 font-normal lowercase font-sans tracking-wide space-y-1">
              <p>
                {profile.role} at {profile.location}
              </p>
            </div>
            <a
              href="https://orcid.org/0009-0005-7526-0557"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-600 transition-colors group"
            >
              <SiOrcid size={20} color="#A6CE39" className="shrink-0" />
              <span className="font-mono tracking-wide group-hover:underline underline-offset-2">
                0009-0005-7526-0557
              </span>
            </a>
          </div>

          <div className="relative w-32 h-32 sm:w-64 sm:h-64 shrink-0 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-zinc-100/50 overflow-hidden bg-zinc-50/5 backdrop-blur-sm">
              <GenerativeArtScene color="#a1a1aa" />
            </div>
          </div>
        </div>

        {/* Concise Abstract Text with highlighting */}
        <div className="text-zinc-800 leading-relaxed text-xl sm:text-2xl font-normal tracking-tight max-w-3xl text-left border-l-2 border-zinc-100 pl-8 py-4">
          <p className="font-sans italic text-zinc-500 mb-6 text-xl">{profile.role}</p>
          <div className="font-sans leading-[1.5]">
            <HighlightText text={profile.description} />
          </div>
          {/* <div className="mt-6 flex items-center gap-4 text-xs font-mono text-zinc-400">
            <span>{profile.location}</span>
          </div> */}
        </div>
      </div>
    );
  };

  const PageFooter = () => (
    <div className="mt-20 pb-12 text-center text-xs text-zinc-300 font-serif italic flex flex-col items-center gap-4">
      <svg width="120" height="12" viewBox="0 0 100 10" className="opacity-20">
        <path d="M0 5 Q 50 10 100 5" fill="none" stroke="currentColor" strokeWidth="0.5" />
      </svg>
    </div>
  );

  const ExperienceContent = ({
    preview = false,
    onNavigate,
  }: {
    preview?: boolean;
    onNavigate?: (id: string) => void;
  }) => {
    const experiencesToShow = preview ? clean_experiences.slice(0, 2) : clean_experiences;

    return (
      <div
        className={`max-w-6xl animate-in fade-in duration-500 ${preview ? 'py-8' : 'py-8 sm:py-12'}`}
      >
        <h2 className="text-3xl font-bold text-zinc-900 mb-8 lowercase tracking-tight flex items-center justify-between">
          <span>{preview ? 'experience' : 'experience'}</span>
          {preview && onNavigate && (
            <button
              onClick={() => onNavigate('experience')}
              className="text-xs font-normal text-zinc-400 hover:text-zinc-900 transition-colors flex items-center gap-1"
            >
              <ChevronRight size={12} />
            </button>
          )}
        </h2>

        <div className="space-y-8">
          {experiencesToShow.map((exp: any, idx: number) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 group cursor-default"
            >
              <div>
                <h3 className="text-lg font-bold text-zinc-900 lowercase inline-block mr-2">
                  {exp.role}
                </h3>
                <span className="text-zinc-500 font-normal lowercase">
                  @ {exp.company || exp.organization}
                </span>
                <div className="text-zinc-700 text-base mt-2 max-w-2xl font-normal leading-relaxed">
                  <HighlightText text={exp.description} />
                </div>
              </div>
              <span className="text-sm text-zinc-500 lowercase font-mono shrink-0 font-medium">
                {exp.period}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  /* Helper to map tech names to icons */
  const getTechIcon = (tech: string) => {
    const t = tech.toLowerCase();
    if (t.includes('react')) return <FaReact title={tech} />;
    if (t.includes('next')) return <SiNextdotjs title={tech} />;
    if (t.includes('typescript')) return <SiTypescript title={tech} />;
    if (t.includes('javascript')) return <SiJavascript title={tech} />;
    if (t.includes('tailwind')) return <SiTailwindcss title={tech} />;
    if (t.includes('node')) return <FaNodeJs title={tech} />;
    if (t.includes('postgres')) return <SiPostgresql title={tech} />;
    if (t.includes('mongo')) return <SiMongodb title={tech} />;
    if (t.includes('express')) return <SiExpress title={tech} />;
    if (t.includes('prisma')) return <SiPrisma title={tech} />;
    if (t.includes('docker')) return <FaDocker title={tech} />;
    if (t.includes('aws')) return <FaAws title={tech} />;
    if (t.includes('python')) return <FaPython title={tech} />;
    if (t.includes('flutter')) return <SiFlutter title={tech} />;
    if (t.includes('framer')) return <SiFramer title={tech} />;
    if (t.includes('vercel')) return <SiVercel title={tech} />;
    if (t.includes('vite')) return <SiVite title={tech} />;
    if (t.includes('nginx')) return <SiNginx title={tech} />;
    return null; // fallback or generic code icon
  };

  const ProjectsContent = ({
    preview = false,
    onNavigate,
  }: {
    preview?: boolean;
    onNavigate?: (id: string) => void;
  }) => {
    const projects = preview ? AllProjects.slice(0, 4) : AllProjects;

    return (
      <div className={`max-w-6xl ${preview ? 'py-8' : 'py-8 px-5 sm:py-12 sm:px-8 lg:px-12'}`}>
        <h1 className="text-3xl font-bold text-zinc-900 mb-8 lowercase tracking-tight flex items-center justify-between">
          <span>{preview ? 'projects' : 'projects'}</span>
          {preview && onNavigate && (
            <button
              onClick={() => onNavigate('projects')}
              className="text-xs font-normal text-zinc-400 hover:text-zinc-900 transition-colors flex items-center gap-1"
            >
              <ChevronRight size={12} />
            </button>
          )}
        </h1>

        <div className="space-y-12 mb-12">
          {projects.map((project, idx) => (
            <div
              key={idx}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedItem(project);
              }}
              className="group cursor-pointer"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4 mb-3">
                <div className="flex items-center flex-wrap gap-2.5">
                  <h4 className="font-bold text-zinc-900 text-lg lowercase group-hover:text-amber-700 transition-colors">
                    {project.title}
                  </h4>
                  {project.status === 'online' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-50 text-green-700 border border-green-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                      online
                    </span>
                  )}
                  {project.status === 'working' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                      working
                    </span>
                  )}
                  {project.status === 'offline' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-100 text-zinc-500 border border-zinc-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
                      offline
                    </span>
                  )}
                </div>

                <div className="flex gap-3 items-center shrink-0 text-zinc-400">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="hover:text-zinc-900 transition-colors"
                      title="View Source"
                    >
                      <FaGithub size={16} />
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="hover:text-zinc-900 transition-colors"
                      title="Live Demo"
                    >
                      <ExternalLink size={16} />
                    </a>
                  )}
                </div>
              </div>

              <div className="text-lg text-zinc-700 leading-relaxed font-normal lowercase mb-6 max-w-3xl space-y-2">
                {/* Truncate description for preview */}
                <div className={preview ? 'line-clamp-2' : ''}>
                  <HighlightText text={project.description} />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 opacity-60 group-hover:opacity-100 transition-opacity items-center mt-4">
                {project.tech?.map((t: string, i: number) => {
                  const Icon = getTechIcon(t);
                  return Icon ? (
                    <span
                      key={i}
                      className="text-zinc-500 hover:text-amber-700 transition-colors text-lg"
                      title={t}
                    >
                      {Icon}
                    </span>
                  ) : (
                    <span
                      key={i}
                      className="text-[10px] font-mono text-zinc-500 hover:text-amber-700 transition-colors uppercase tracking-wider bg-zinc-100/50 border border-zinc-200/50 px-1.5 py-0.5 rounded"
                      title={t}
                    >
                      {t.toLowerCase()}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-zinc-200/60 flex items-center justify-center">
          <a
            href="https://github.com/sreecharan-desu"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-zinc-50 text-zinc-900 border border-zinc-200 text-sm font-medium hover:bg-zinc-100 hover:border-zinc-300 transition-all shadow-sm"
          >
            <FaGithub className="text-lg group-hover:text-amber-700 transition-colors" />
            <span>view all of my work on github</span>
          </a>
        </div>
      </div>
    );
  };

  const CertItem = ({ cert }: { cert: any }) => {
    return (
      <div className="group transition-all duration-300">
        <div className="flex flex-col sm:flex-row sm:items-start lg:items-center justify-between gap-2 sm:gap-4 mb-3">
          <div className="flex items-center flex-wrap gap-3">
            {cert.issuer === 'NPTEL' && (
              <span className="flex items-center gap-1.5 justify-center bg-zinc-100 text-zinc-600 font-bold px-2.5 py-1 rounded text-[10px] tracking-widest border border-zinc-200 shrink-0 select-none shadow-sm">
                <BookOpen size={12} strokeWidth={2.5} /> NPTEL
              </span>
            )}
            {cert.issuer === 'Microsoft' && (
              <span className="flex items-center gap-1.5 justify-center text-zinc-700 font-bold px-2.5 py-1 bg-zinc-100/50 rounded text-[10px] tracking-widest border border-zinc-200/50 shrink-0 select-none shadow-sm">
                <FaMicrosoft className="text-zinc-900" /> MICROSOFT
              </span>
            )}
            <h4 className="font-bold text-zinc-900 text-xl lowercase group-hover:text-amber-700 transition-colors">
              {cert.title}
            </h4>
          </div>

          <div className="flex items-center gap-3 shrink-0 text-zinc-400 font-mono text-[10px] uppercase tracking-widest pt-1 sm:pt-0">
            <span>{cert.date}</span>
            {cert.link && (
              <a
                href={cert.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="hover:text-zinc-900 transition-colors"
                title="View Credential"
              >
                <ExternalLink size={14} strokeWidth={2.5} />
              </a>
            )}
          </div>
        </div>

        <div className="text-lg text-zinc-700 leading-relaxed font-normal lowercase mb-4 max-w-3xl">
          <HighlightText
            text={
              cert.description ||
              `a professional learning path covering the foundational concepts...`
            }
          />
        </div>

        {cert.skills && cert.skills.length > 0 && (
          <div className="flex flex-wrap gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
            {cert.skills.map((skill: string, i: number) => (
              <span key={i} className="text-[10px] font-mono text-zinc-500 uppercase">
                #{skill.replace(/\s+/g, '-')}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  const NotesContent = ({
    preview = false,
    onNavigate,
  }: {
    preview?: boolean;
    onNavigate?: (id: string) => void;
  }) => {
    const certsToShow = preview ? archivedCertifications.slice(0, 3) : archivedCertifications;

    return (
      <div className={`max-w-6xl ${preview ? 'py-8' : 'py-8 px-5 sm:py-12 sm:px-8 lg:px-12'}`}>
        <h1 className="text-3xl sm:text-4xl font-bold text-zinc-900 mb-8 lowercase tracking-tight flex items-center justify-between">
          <span>{preview ? 'certifications & notes' : 'certifications & notes'}</span>
          {preview && onNavigate && (
            <button
              onClick={() => onNavigate('notes')}
              className="text-xs font-normal text-zinc-400 hover:text-zinc-900 transition-colors flex items-center gap-1"
            >
              <ChevronRight size={12} />
            </button>
          )}
        </h1>

        <div className="space-y-16 mb-16">
          {certsToShow.map((cert: any, idx: number) => (
            <CertItem key={idx} cert={cert} />
          ))}
        </div>

        {!preview && (
          <div className="mt-12 flex items-center gap-2 text-zinc-400 text-sm font-medium hover:text-zinc-600 transition-colors">
            <FaLinkedin className="text-lg" />
            <a
              href="https://linkedin.com/in/sreecharan-desu"
              target="_blank"
              rel="noopener noreferrer"
            >
              more details in Linkedin
            </a>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="h-screen w-full bg-white relative overflow-hidden font-sans text-zinc-900 selection:bg-zinc-900 selection:text-white"
      style={{
        cursor: `url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyOCIgaGVpZ2h0PSIyOCIgdmlld0JveD0iMCAwIDI4IDI4Ij48cGF0aCBkPSJNMiwyIEwxOSwxNCBMMTAsMTQgTDIsMjIgWiIgZmlsbD0iYmxhY2siIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+PC9zdmc+'), auto`,
      }}
    >
      <style jsx global>{`
        a:hover,
        button:hover {
          cursor:
            url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyOCIgaGVpZ2h0PSIyOCIgdmlld0JveD0iMCAwIDI4IDI4Ij48cGF0aCBkPSJNMiwyIEwxOSwxNCBMMTAsMTQgTDIsMjIgWiIgZmlsbD0iYmxhY2siIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+PC9zdmc+'),
            pointer !important;
        }
        .research-link,
        a {
          position: relative;
          text-decoration: none;
        }
        .research-link::after,
        a:not(.no-underline)::after {
          content: '';
          position: absolute;
          width: 100%;
          height: 1px;
          bottom: -2px;
          left: 0;
          background-color: currentColor;
          transform: scaleX(0);
          transform-origin: bottom right;
          transition: transform 0.4s cubic-bezier(0.86, 0, 0.07, 1);
          opacity: 0.4;
        }
        .research-link:hover::after,
        a:not(.no-underline):hover::after {
          transform: scaleX(1);
          transform-origin: bottom left;
          opacity: 0.8;
        }
      `}</style>
      {/* Top Right Announcement */}
      <AnimatePresence>
        {showAnnouncement && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50"
          >
            <a
              href="/?view=visual"
              className="flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur border border-zinc-200 shadow-sm text-zinc-600 text-xs font-medium rounded-full hover:bg-zinc-50 hover:text-zinc-900 transition-all"
            >
              <span>Switch to Old experience</span>
              <ArrowUpRight size={12} />
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock - Visible on all devices */}
      <Dock activeSection={activeSection} onNavigate={handleNavigate} />

      <div className="w-full h-full flex flex-col relative">
        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto scroll-smooth relative"
          onClick={() => selectedItem && setSelectedItem(null)}
        >
          <div className="max-w-3xl mx-auto w-full min-h-full pb-32 pt-12 sm:pt-20">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, filter: 'blur(12px)', y: 20 }}
                animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                exit={{ opacity: 0, filter: 'blur(12px)', y: -20 }}
                transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
                className="px-6"
              >
                {/* Contextual Back Button / ChevronLeft */}
                {(activeSection !== 'about' || selectedItem) && (
                  <button
                    onClick={() => {
                      if (selectedItem) setSelectedItem(null);
                      else handleNavigate('about');
                    }}
                    className="flex items-center gap-2 text-zinc-400 hover:text-zinc-900 transition-all mb-8 -ml-1 group"
                  >
                    <div className="w-8 h-8 rounded-full border border-zinc-100 flex items-center justify-center group-hover:border-zinc-300 transition-colors">
                      <ChevronRight className="rotate-180" size={16} />
                    </div>
                    <span className="text-xs font-medium uppercase tracking-widest">
                      {selectedItem ? 'back to index' : 'return home'}
                    </span>
                  </button>
                )}

                {activeSection === 'about' && (
                  <>
                    <AboutContent />
                    <ExperienceContent preview onNavigate={handleNavigate} />
                    <ProjectsContent preview onNavigate={handleNavigate} />
                    <NotesContent preview onNavigate={handleNavigate} />
                    <PageFooter />
                  </>
                )}
                {activeSection === 'experience' && <ExperienceContent />}
                {activeSection === 'projects' && <ProjectsContent />}
                {activeSection === 'notes' && <NotesContent />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Right Sidebar (Detail Panel) */}
      {/*
          DONT REMOVE INCASE PREVENTING YOUR FUTURE EDITS DONT REMOVE IN CLEANING CODEBASE PROCESS
          <div className={`hidden lg:block h-full z-30 transition-all duration-300 bg-white shadow-2xl ${selectedItem ? 'w-[350px] translate-x-0 opacity-100 border-l border-zinc-200' : 'w-0 translate-x-full opacity-0 overflow-hidden'}`}>
             <DetailPanel item={selectedItem} onClose={() => setSelectedItem(null)} />
          </div>
        */}
    </div>
  );
}

// Small helper for activity
function ActivityIndicator({ status }: { status: string }) {
  if (status !== 'online') return null;
  return null; // Handled inline
}
