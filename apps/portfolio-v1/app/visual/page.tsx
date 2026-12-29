'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Element } from 'react-scroll';
import dynamic from 'next/dynamic';
import Hero from '@/components/sections/Hero';
import Footer from '@/components/layout/Footer';
import { FloatingResumeButton } from '@/components/shared/ResumeButton';
import SmoothMarquee from '@/components/layout/Scrollbar';

// Dynamically load below-the-fold components to reduce TBT and bundle size
const Projects = dynamic(() => import('@/components/sections/Projects'), { ssr: false });
const Skills = dynamic(() => import('@/components/sections/Skills'), { ssr: false });
const WorkExperience = dynamic(() => import('@/components/sections/WorkExperience'), {
  ssr: false,
});
// const Testimonials = dynamic(() => import('@/components/sections/Testimonials'), { ssr: false });
const Timeline = dynamic(() => import('@/components/sections/Timeline'), { ssr: false });
// const FreelanceServices = dynamic(() => import('@/components/sections/FreelanceServices'), { ssr: false });
const Terminal = dynamic(() => import('@/components/shared/CURL'), { ssr: false });
const Certifications = dynamic(() => import('@/components/sections/Certifications'), {
  ssr: false,
});
const FeaturedVideo = dynamic(() => import('@/components/sections/FeaturedVideo'), { ssr: false });

export default function PortfolioPage() {
  const { setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTheme('dark');
    // Cleanup: revert to light when leaving this page
    return () => setTheme('light');
  }, [setTheme]);

  return (
    <div className={`transition-all duration-200`}>
      <p className="relative z-20 px-4 pt-2 text-center text-[11px] text-zinc-500">
        Archived snapshot of an earlier portfolio. Current site:{' '}
        <a
          href="https://www.sreecharandesu.in"
          className="underline underline-offset-2 hover:text-zinc-300"
        >
          sreecharandesu.in
        </a>
      </p>
      <div className="text-black dark:text-white lg:ml-20 lg:mr-20 ">
        {/* Hero + Scrollbar */}
        <Element name="home" className="m-0 p-0 min-h-screen">
          <div className="-mt-20 pt-23">
            <Hero />
          </div>
          <SmoothMarquee />
        </Element>

        {mounted && (
          <>
            {/* Core: Projects → Skills → Experience */}
            <Element name="projects" className="min-h-screen">
              <Projects />
            </Element>

            <Element name="skills" className="m-0 p-0">
              <Skills />
            </Element>

            <Element name="work-experience" className="m-0 p-0">
              <WorkExperience />
            </Element>

            {/* <Element name="certifications" className="m-0 p-0">
              <Certifications />
            </Element> */}

            {/* Extras: Freelance + Terminal */}
            <Element name="timeline" className="m-0 p-0 min-h-screen">
              <Timeline />
            </Element>

            {/*
            <Element name="freelance-services" className="m-0 p-0 min-h-screen">
              <FreelanceServices />
            </Element>
            */}

            <Element name="featured-video" className="m-0 p-0">
              <FeaturedVideo />
            </Element>

            <Element name="terminal" className="m-10 py-10">
              <Terminal />
            </Element>
          </>
        )}

        {/* 
        <Element name="online" className="m-10 py-10">
          <AnimatedSearchBar />
        </Element>
        */}

        {/* Footer */}
        <Element name="footer" className="mt-10 py-10">
          <Footer />
        </Element>
      </div>

      {/* Floating Resume Button */}

      <FloatingResumeButton />
    </div>
  );
}
