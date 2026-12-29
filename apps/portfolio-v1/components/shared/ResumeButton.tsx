'use client';

import { useState } from 'react';
import { Newspaper, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface FloatingButtonProps {
  onClick?: (e: any) => void;
  href?: string;
  download?: boolean;
  icon: React.ElementType;
  label: string;
  theme?: 'light' | 'dark';
  position?: 'bottom-right' | 'bottom-right-stacked';
}

export const FloatingButton = ({
  onClick,
  href,
  download,
  icon: Icon,
  label,
  theme = 'light',
  position = 'bottom-right',
}: FloatingButtonProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const router = useRouter();

  const isDark = theme === 'dark';

  // Refined styles for "Premium" feel
  const baseClasses =
    'fixed z-50 flex items-center justify-start overflow-hidden backdrop-blur-2xl backdrop-saturate-200 border shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-full cursor-pointer hover:shadow-[0_20px_40px_rgba(0,0,0,0.4)] active:scale-95 transition-shadow print:hidden';

  // Theme variants
  const themeClasses = isDark
    ? 'bg-black/80 text-white border-white/10 hover:border-white/30'
    : 'bg-white/90 text-zinc-900 border-white/50 hover:border-white shadow-sm ring-1 ring-black/5';

  const positionClasses =
    position === 'bottom-right-stacked'
      ? 'bottom-24 right-6 md:bottom-28 md:right-8'
      : 'bottom-6 right-6 md:bottom-10 md:right-10';

  const Component = href ? motion.a : motion.button;
  const props = href ? { href, download, onClick } : { onClick };

  return (
    <Component
      {...props}
      className={`${baseClasses} ${themeClasses} ${positionClasses}`}
      initial={{ width: 56, height: 56 }}
      whileHover={{
        width: 'auto',
        transition: { type: 'spring', stiffness: 400, damping: 25 },
      }}
      whileTap={{ scale: 0.95 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={label}
      layout
    >
      <div className="w-14 h-14 flex items-center justify-center shrink-0 relative z-10">
        <motion.div
          animate={{ rotate: isHovered ? 15 : 0, scale: isHovered ? 1.1 : 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        >
          <Icon
            size={22}
            strokeWidth={2}
            className={`${isDark ? 'text-white' : 'text-zinc-800'}`}
          />
        </motion.div>
      </div>

      <AnimatePresence>
        {isHovered && (
          <motion.span
            className={`text-sm font-semibold pr-6 whitespace-nowrap ${isDark ? 'text-zinc-100' : 'text-zinc-800'}`}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </Component>
  );
};

export const FloatingResumeButton = ({ theme = 'light' }: { theme?: 'light' | 'dark' }) => {
  const handleClick = (e: React.MouseEvent) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      e.preventDefault();
      const link = document.createElement('a');
      link.href = 'https://www.sreecharandesu.in/resume';
      link.download = 'Sreecharan_Desu_Resume.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <FloatingButton
      href="https://www.sreecharandesu.in/resume"
      onClick={handleClick}
      icon={FileText}
      label="View Resume"
      theme={theme}
    />
  );
};

export const FloatingBlogsButton = ({ theme = 'light' }: { theme?: 'light' | 'dark' }) => {
  const router = useRouter();
  return (
    <FloatingButton
      onClick={() => router.push('/blogs')}
      icon={Newspaper}
      label="Read Blogs"
      theme={theme}
      position="bottom-right-stacked"
    />
  );
};
