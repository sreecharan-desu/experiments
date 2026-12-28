'use client';

import { useState, useEffect, useRef } from 'react';

interface LazyVideoProps {
  src: string;
  poster?: string;
  className?: string;
}

export default function LazyVideo({ src, poster, className = '' }: LazyVideoProps) {
  const [isInView, setIsInView] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const currentContainer = containerRef.current;
    if (!currentContainer) return;

    // Use IntersectionObserver to load the video only when near viewport (rootMargin: 300px)
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect(); // Only load once
          }
        });
      },
      { rootMargin: '300px' }
    );

    observer.observe(currentContainer);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative w-full h-full bg-zinc-950 ${className}`}>
      {isInView ? (
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          poster={poster}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950">
          {poster && (
            <img
              src={poster}
              alt="Video Preview"
              className="absolute inset-0 w-full h-full object-cover opacity-40 blur-xs"
              loading="lazy"
            />
          )}
          <div className="w-12 h-12 rounded-full border-2 border-white/20 border-t-white/80 animate-spin" />
        </div>
      )}
    </div>
  );
}
