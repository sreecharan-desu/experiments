import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface DockProps {
  className?: string;
  enableThemeSupport?: boolean;
  items: {
    icon: LucideIcon;
    label: string;
    href?: string;
    onClick?: () => void;
  }[];
}

interface DockIconButtonProps {
  mouseY: any; // MotionValue<number>
  icon: LucideIcon;
  label: string;
  href?: string;
  onClick?: () => void;
  className?: string;
  enableThemeSupport?: boolean;
}

const DockIconButton = ({
  mouseY,
  icon: Icon,
  label,
  href,
  onClick,
  className,
  enableThemeSupport,
}: DockIconButtonProps) => {
  const ref = React.useRef<HTMLDivElement>(null);

  const distance = useTransform(mouseY, (val: number) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { y: 0, height: 0 };
    return val - bounds.y - bounds.height / 2;
  });

  // Width logic: constant size now, no expansion
  const width = 56;

  // Icon size logic: slightly larger base, still animates
  const iconSizeSync = useTransform(distance, [-150, 0, 150], [22, 34, 22]);
  const iconSize = useSpring(iconSizeSync, { mass: 0.1, stiffness: 150, damping: 12 });

  const [isHovered, setIsHovered] = React.useState(false);

  const content = (
    <>
      <motion.div style={{ width: iconSize, height: iconSize }}>
        <Icon
          className={cn('w-full h-full text-zinc-700', enableThemeSupport && 'dark:text-zinc-300')}
        />
      </motion.div>

      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, x: 10, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 5, scale: 0.95 }}
            transition={{ duration: 0.1 }}
            className={cn(
              'hidden md:block absolute left-full ml-3 top-1/2 -translate-y-1/2', // Right side tooltip (desktop)
              'px-3 py-1.5 rounded-lg text-sm font-medium',
              'bg-zinc-900/95 text-white shadow-xl backdrop-blur-md',
              enableThemeSupport && 'dark:bg-zinc-100 dark:text-zinc-900',
              'whitespace-nowrap z-50 pointer-events-none'
            )}
          >
            {label}
            {/* Tiny arrow pointing left */}
            <div
              className={cn(
                'absolute top-1/2 -translate-y-1/2 -left-1 w-2 h-2 bg-zinc-900/95 rotate-45',
                enableThemeSupport && 'dark:bg-zinc-100'
              )}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  const buttonClasses = cn(
    'aspect-square flex items-center justify-center rounded-2xl relative cursor-pointer',
    'bg-white/0 hover:bg-zinc-100/50 transition-colors',
    enableThemeSupport && 'dark:hover:bg-zinc-800/50',
    className
  );

  if (href) {
    return (
      <Link
        href={href}
        ref={ref as any}
        style={{ width, height: width }}
        className={buttonClasses}
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {content}
      </Link>
    );
  }

  return (
    <motion.div
      ref={ref}
      style={{ width, height: width }}
      className={buttonClasses}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {content}
    </motion.div>
  );
};

const Dock = React.forwardRef<HTMLDivElement, DockProps>(
  ({ items, className, enableThemeSupport }, ref) => {
    const mouseY = useMotionValue(Infinity);

    return (
      <div
        ref={ref}
        className={cn(
          'fixed z-50 flex pointer-events-none',
          // Mobile: Bottom fixed, horizontal
          'bottom-6 left-0 right-0 flex-row justify-center',
          // Desktop: Left fixed, vertical
          'md:left-6 md:top-0 md:bottom-0 md:right-auto md:flex-col md:justify-center',
          className
        )}
        onMouseMove={(e) => mouseY.set(e.pageY)}
        onMouseLeave={() => mouseY.set(Infinity)}
      >
        <div className="pointer-events-auto">
          <motion.div
            // Mobile: floating Y animation
            // Desktop: floating X animation
            className={cn(
              'flex rounded-3xl backdrop-blur-2xl border border-white/40 ring-1 ring-black/5 bg-white/70',
              enableThemeSupport &&
                'dark:border-zinc-800/40 dark:ring-white/10 dark:bg-zinc-900/70',
              // Mobile styles
              'flex-row items-center gap-2 px-4 py-3 shadow-[0_20px_40px_-5px_rgba(0,0,0,0.1)]',
              enableThemeSupport && 'dark:shadow-[0_20px_40px_-5px_rgba(0,0,0,0.5)]',
              // Desktop styles
              'md:flex-col md:gap-3 md:px-3 md:py-4 md:shadow-[20px_0_40px_-5px_rgba(0,0,0,0.1),_0_0_10px_-1px_rgba(0,0,0,0.05)]',
              enableThemeSupport &&
                'dark:md:shadow-[20px_0_40px_-5px_rgba(0,0,0,0.3),_0_0_10px_-1px_rgba(0,0,0,0.2)]'
            )}
          >
            {items.map((item) => (
              <DockIconButton
                key={item.label}
                mouseY={mouseY}
                {...item}
                enableThemeSupport={enableThemeSupport}
              />
            ))}
          </motion.div>
        </div>
      </div>
    );
  }
);
Dock.displayName = 'Dock';

export { Dock };
