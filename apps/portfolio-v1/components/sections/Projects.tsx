'use client';

import { Element } from 'react-scroll';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { FaGithub, FaExternalLinkAlt, FaTimes } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { devopsProjects, Web2Projects } from '@/lib/socials';

export interface GitHubData {
  stars: number;
  forks: number;
  languages: { name: string; size: number }[];
  topics: string[];
  lastPushed: string;
}

export interface Project {
  title: string;
  description: string | any;
  liveUrl: string;
  githubUrl: string;
  tech: string[];
  image: string;
  isPdf?: boolean;
  pdfUrl?: string;
  status: 'online' | 'offline' | 'working';
  achievements?: string[];
  githubData?: GitHubData;
}

const ProjectCard = ({ project }: { project: Project }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Keyboard accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <div
        className="flex flex-col bg-black border border-white/20 rounded-lg overflow-hidden w-full max-w-md mx-auto h-full"
      >
        {/* Image Container */}
        <div
          className="relative w-full h-48 shrink-0 overflow-hidden cursor-pointer flex items-center justify-center bg-zinc-900"
          onClick={() => {
            if (project.isPdf && project.pdfUrl) {
              window.open(project.pdfUrl, '_blank');
            } else {
              setIsModalOpen(true);
            }
          }}
        >
          {project.image ? (
            <Image
              src={project.image}
              alt={project.title}
              fill
              className="object-cover object-center"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              quality={85}
              loading="lazy"
            />
          ) : (
            <span className="text-zinc-600 font-medium">No Image</span>
          )}
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col flex-1 justify-between gap-4">
          <div className="flex flex-col space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-semibold text-white truncate">{project.title}</h3>

              {project.title === 'Sanchara' && (
                <>
                  <span
                    className="inline-block w-3.5 h-3.5 rounded-full border border-white/20"
                    style={{
                      background:
                        'linear-gradient(to right, #FF9933 33%, #FFFFFF 33% 66%, #138808 66%)',
                    }}
                  />
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 uppercase shadow-sm">
                    SIH 2025
                  </span>
                </>
              )}

              {project.title === 'UIDAI Systems' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 uppercase shadow-sm">
                  GovTech
                </span>
              )}

              {project.title === 'BB84 Protocol' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-sky-400 bg-sky-500/10 border border-sky-500/20 uppercase shadow-sm">
                  Research
                </span>
              )}

              {project.title === 'SynapStore' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-orange-400 bg-orange-500/10 border border-orange-500/20 uppercase shadow-sm">
                  Hackathon
                </span>
              )}

              {project.title === 'UniZ' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/20 uppercase shadow-sm">
                  Real-world
                </span>
              )}

              {project.title === 'DocgenAI' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 uppercase shadow-sm">
                  Intern
                </span>
              )}

              {project.title === 'VisionixAI' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-rose-400 bg-rose-500/10 border border-rose-500/20 uppercase shadow-sm">
                  AI Vision
                </span>
              )}

              {project.title === 'reXa' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 uppercase shadow-sm">
                  Community
                </span>
              )}

              {project.title === 'Saber' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-orange-400 bg-orange-500/10 border border-orange-500/20 uppercase shadow-sm">
                  Hackathon
                </span>
              )}

              {project.title === 'CampusShield' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-red-400 bg-red-500/10 border border-red-500/20 uppercase shadow-sm">
                  Safety
                </span>
              )}

              {project.title === 'StudySpace' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 uppercase shadow-sm">
                  PWA
                </span>
              )}

              {project.title === 'HHO Site' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-teal-400 bg-teal-500/10 border border-teal-500/20 uppercase shadow-sm">
                  NGO
                </span>
              )}

              <span
                className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  project.status === 'online'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-yellow-500/20 text-yellow-400'
                }`}
              >
                {project.status}
              </span>
            </div>

            <div className="text-sm text-white/70 line-clamp-3">{project.description}</div>

            <div className="flex flex-wrap gap-2">
              {project.tech.slice(0, 6).map((tech, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 bg-white/10 text-white/70 text-xs font-medium rounded-md border border-white/20"
                >
                  {tech}
                </span>
              ))}
              {project.tech.length > 6 && (
                <span className="px-2.5 py-1 bg-white/10 text-white/50 text-xs font-medium rounded-md border border-white/20">
                  +{project.tech.length - 6} more
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/20">
            <div className="flex items-center gap-4">
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-white/70 hover:text-white/80"
                  aria-label={`View ${project.title} on GitHub`}
                >
                  <FaGithub className="text-lg" />
                  <span className="text-sm font-medium">Code</span>
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-white/70 hover:text-white/80"
                  aria-label={`View live demo of ${project.title}`}
                >
                  <FaExternalLinkAlt className="text-sm" />
                  <span className="text-sm font-medium">Live Demo</span>
                </a>
              )}
            </div>
            <button
              onClick={() => {
                if (project.isPdf && project.pdfUrl) {
                  window.open(project.pdfUrl, '_blank');
                } else {
                  setIsModalOpen(true);
                }
              }}
              className="text-xs text-white/70 hover:text-white/80"
            >
              {project.isPdf ? 'View Report' : 'View Image'}
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] overflow-auto rounded-lg border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-4 right-4 text-white bg-black/80 rounded-full p-2 hover:bg-black/90"
              onClick={() => setIsModalOpen(false)}
              aria-label="Close image modal"
            >
              <FaTimes className="text-lg" />
            </button>
            <div className="relative bg-black rounded-lg overflow-hidden min-h-[50vh] flex items-center justify-center">
              {project.image ? (
                <Image
                  width={1200}
                  height={800}
                  src={project.image}
                  alt={project.title}
                  className="object-contain w-full h-full"
                  sizes="90vw"
                  quality={95}
                  priority
                />
              ) : (
                <span className="text-zinc-600 font-medium text-2xl">No Image</span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const Projects = () => {
  const [currentView, setCurrentView] = useState<'Web2' | 'devops'>('Web2');
  const [showMoreSerious, setShowMoreSerious] = useState(true);
  const [showMoreFun, setShowMoreFun] = useState(true);
  const currentProjects = currentView === 'Web2' ? Web2Projects : devopsProjects;
  const seriousProjects = currentProjects.slice(0, 6);
  const funProjects = currentProjects.slice(6);

  return (
    <Element name="projects" className="py-12 sm:py-16 bg-transparent">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-10 sm:mb-12">
          <motion.h2
            className="text-4xl sm:text-5xl font-bold text-white mb-4 tracking-tight"
            initial={{ opacity: 0, y: -20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Projects
          </motion.h2>
        </div>

        {/* Project Sections */}
        <section className="text-white">
          <div className="max-w-7xl mx-auto px-2 sm:px-4">
            {/* Serious Projects */}
            <h3 className="text-lg sm:text-2xl font-semibold mb-4 sm:mb-6">Serious Projects</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              {(showMoreSerious ? seriousProjects : seriousProjects.slice(0, 3)).map((project) => (
                <ProjectCard key={project.title} project={project} />
              ))}
            </div>
            {currentProjects.length > 3 && (
              <div className="text-center mb-12">
                <button
                  onClick={() => setShowMoreSerious((prev) => !prev)}
                  className="px-6 py-2 rounded-full text-sm font-medium text-white border border-white/30 hover:bg-white/10 transition"
                >
                  {showMoreSerious ? 'Show Less' : 'Show More'}
                </button>
              </div>
            )}

            {/* Personal Milestones */}
            {/* <h3 className="text-lg sm:text-2xl font-semibold mb-4 sm:mb-6">Personal Milestones</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              {(showMoreFun ? funProjects : funProjects.slice(0, 3)).map((project) => (
                <ProjectCard key={project.title} project={project} />
              ))}
            </div> */}
            {funProjects.length > 3 && (
              <div className="text-center">
                <button
                  onClick={() => setShowMoreFun((prev) => !prev)}
                  className="px-6 py-2 rounded-full text-sm font-medium text-white border border-white/30 hover:bg-white/10 transition"
                >
                  {showMoreFun ? 'Show Less' : 'Show More'}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <div className="text-center mt-12 pt-6 border-t border-white/20">
          <p className="text-white/50 text-sm">
            More projects on github•{' '}
            <a
              href="https://github.com/sreecharan-desu"
              className="text-white/70 hover:text-white/80"
              target="_blank"
              rel="noopener noreferrer"
            >
              View all on GitHub
            </a>
          </p>
        </div>
      </div>
    </Element>
  );
};

export default Projects;
