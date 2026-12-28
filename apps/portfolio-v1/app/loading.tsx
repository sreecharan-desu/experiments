'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export default function Loading() {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-white dark:bg-black z-[100] overflow-hidden transition-colors duration-300">
      <div className="relative flex items-center justify-center w-32 h-32">
        {/* Background glow */}
        <div className="absolute inset-0 bg-black/5 dark:bg-white/5 blur-3xl rounded-full scale-150 animate-pulse" />

        {/* Outer Ring */}
        <motion.div
          className="absolute inset-0 border-2 border-transparent border-t-black/80 dark:border-t-white/80 border-r-black/30 dark:border-r-white/30 rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />

        {/* Middle Ring (Reverse) */}
        <motion.div
          className="absolute inset-3 border-2 border-transparent border-b-black/60 dark:border-b-white/60 border-l-black/20 dark:border-l-white/20 rounded-full"
          animate={{ rotate: -360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />

        {/* Inner Core */}
        <motion.div
          className="w-4 h-4 bg-black dark:bg-white rounded-full shadow-[0_0_15px_rgba(0,0,0,0.8)] dark:shadow-[0_0_15px_rgba(255,255,255,0.8)]"
          animate={{ scale: [1, 1.2, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </div>
  );
}
