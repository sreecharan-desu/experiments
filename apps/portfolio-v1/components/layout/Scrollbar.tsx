import { useRef } from 'react';
import Image from 'next/image';
import { slides } from '@/lib/socials';

const SmoothMarquee = () => {
  const marqueeRef = useRef<HTMLDivElement>(null);
  const duplicatedslides = [...slides, ...slides];

  const SlideCard = ({ course, priority }: any) => {
    return (
      <div
        className="flex-shrink-0 w-[24rem] sm:w-[30rem] md:w-[36rem] h-[14rem] sm:h-[18rem] md:h-[22rem] mx-12 relative overflow-hidden rounded-2xl border border-white/10 group/card bg-gray-900/20"
        aria-label={`Details for ${course.title}: ${course.subtitle}`}
      >
        <Image
          src={course.image}
          alt={course.title}
          fill
          className="object-cover transition-transform duration-700 group-hover/card:scale-105"
          sizes="(max-width: 640px) 24rem, (max-width: 768px) 30rem, 36rem"
          loading={priority ? undefined : 'lazy'}
          priority={priority}
        />
        {/* Lighter Gradient Overlay - Only at the bottom */}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

        <div className="relative z-10 p-6 sm:p-8 h-full flex flex-col justify-end text-white">
          <div className="transform transition-transform duration-500 translate-y-2 group-hover/card:translate-y-0">
            <div className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-sky-400 mb-1">
              {course.subtitle}
            </div>
            <h3 className="text-xl sm:text-3xl font-bold leading-none tracking-tight mb-2 text-white drop-shadow-sm">
              {course.title}
            </h3>
            <p className="text-sm sm:text-base text-gray-200 line-clamp-2 font-light leading-relaxed opacity-90 group-hover/card:opacity-100 transition-opacity">
              {course.description}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full py-20 overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black z-0 pointer-events-none" />
      <div className="w-full relative z-10">
        <div
          ref={marqueeRef}
          className="relative max-w-[100vw] mx-auto overflow-hidden group"
          role="region"
          aria-label="Showcase of milestones and moments"
        >
          {/* Reduced side gradients for cleaner edge visibility */}
          <div className="absolute left-0 top-0 w-12 sm:w-20 h-full bg-gradient-to-r from-black to-transparent z-20 pointer-events-none" />
          <div className="absolute right-0 top-0 w-12 sm:w-20 h-full bg-gradient-to-l from-black to-transparent z-20 pointer-events-none" />

          <div
            className="flex animate-marquee group-hover:[animation-play-state:paused] active:[animation-play-state:paused] will-change-transform"
            style={{
              width: 'max-content',
              animationDuration: '40s',
              animationTimingFunction: 'linear',
              animationIterationCount: 'infinite',
            }}
          >
            {duplicatedslides.map((course, index) => (
              <SlideCard
                key={`${course.id}-${Math.floor(index / slides.length)}`}
                course={course}
                priority={index === 0 || course.image === '/scroll-bar/dance-performance.webp'}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SmoothMarquee;
