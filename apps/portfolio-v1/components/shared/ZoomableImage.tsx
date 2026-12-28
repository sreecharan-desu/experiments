'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ZoomIn } from 'lucide-react';

interface ZoomableImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  alt: string;
}

export function ZoomableImage({ src, alt, className, ...props }: ZoomableImageProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <span
        className={`block relative group cursor-zoom-in overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 ${className}`}
        onClick={() => setIsOpen(true)}
      >
        <img
          src={src}
          alt={alt}
          className="w-full h-auto transition-transform duration-500 group-hover:scale-[1.02] grayscale"
          {...props}
        />
        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full backdrop-blur-sm">
          <ZoomIn size={20} />
        </div>
        {alt && (
          <span className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 block">
            <span className="text-white text-sm font-medium truncate block">{alt}</span>
          </span>
        )}
      </span>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-8"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="relative max-w-7xl max-h-[90vh] w-full flex items-center justify-center p-1"
              onClick={(e) => e.stopPropagation()} // Prevent closing when clicking image wrapper
            >
              <button
                onClick={() => setIsOpen(false)}
                className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md"
              >
                <X size={24} />
              </button>

              <img
                src={src}
                alt={alt}
                className="w-full h-full max-h-[85vh] object-contain rounded-lg shadow-2xl grayscale"
              />

              {alt && (
                <div className="absolute -bottom-10 left-0 right-0 text-center">
                  <p className="text-white/80 font-medium text-lg">{alt}</p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
