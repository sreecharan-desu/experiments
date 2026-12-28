'use client';

import { Dock } from '@/components/ui/dock-two';
import { Home, LayoutTemplate, BookOpen, Github, Briefcase, FolderGit2, MonitorPlay, Cpu, AtSign, HeartHandshake, Star, Award, Quote, History, Laptop } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export function DockNavbar({ view }: { view?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  if (pathname === '/visual') return null;
  if (view === 'visual' && pathname === '/') return null;

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isHome = pathname === '/';

  const homeItems = [
    {
      icon: Home,
      label: 'Home',
      href: '/',
      onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
    },
    {
      icon: BookOpen,
      label: 'Blogs',
      href: '/blogs',
    },
    {
      icon: HeartHandshake,
      label: 'Volunteering',
      href: '#volunteering',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('volunteering');
      },
    },
    {
      icon: Briefcase,
      label: 'Experience',
      href: '#experience',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('experience');
      },
    },
    {
      icon: FolderGit2,
      label: 'Projects',
      href: '#projects',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('projects');
      },
    },
    {
      icon: MonitorPlay,
      label: 'Communication',
      href: '#communication',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('communication');
      },
    },
    {
      icon: Star,
      label: 'Highlights',
      href: '#highlights',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('highlights');
      },
    },
    {
      icon: Cpu,
      label: 'Skills',
      href: '#skills',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('skills');
      },
    },
    {
      icon: Laptop,
      label: 'Services',
      href: '#services',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('services');
      },
    },
    {
      icon: Quote,
      label: 'References',
      href: '#references',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('references');
      },
    },
    {
      icon: Award,
      label: 'Certifications',
      href: '#certifications',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('certifications');
      },
    },
    {
      icon: History,
      label: 'Timeline',
      href: '#timeline',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('timeline');
      },
    },
    {
      icon: AtSign,
      label: 'Connect',
      href: '#contact',
      onClick: (e: any) => {
        e.preventDefault();
        scrollToSection('contact');
      },
    },
  ];

  const defaultItems = [
    {
      icon: Home,
      label: 'Home',
      href: '/',
    },
    {
      icon: LayoutTemplate,
      label: 'Visual',
      href: '/visual',
    },
    {
      icon: BookOpen,
      label: 'Blogs',
      href: '/blogs',
    },
    {
      icon: Github,
      label: 'GitHub',
      href: 'https://github.com/sreecharan-desu',
    },
  ];

  const isBlogs = pathname?.startsWith('/blogs');

  const shouldHideVisual = pathname?.startsWith('/blogs') || pathname === '/resume';

  const filteredDefaultItems = shouldHideVisual
    ? defaultItems.filter((item) => item.label !== 'Visual')
    : defaultItems;

  return (
    <div className="hidden md:flex pointer-events-none fixed inset-0 z-50 items-end justify-center md:justify-start">
      <Dock items={isHome ? homeItems : filteredDefaultItems} enableThemeSupport={isBlogs} />
    </div>
  );
}
