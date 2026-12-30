import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface AvatarFanOutProps {
  primaryInitials: string;
  secondaryInitials?: string[];
  className?: string;
}

/**
 * Monochrome collaborator avatar stack that gently fans outward on hover/focus.
 * Keeps a compact footprint matching the existing sidebar profile footer.
 */
export function AvatarFanOut({
  primaryInitials,
  secondaryInitials = ['AI'],
  className = '',
}: AvatarFanOutProps) {
  const prefersReducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={() => setExpanded(false)}
      className={`relative inline-flex items-center shrink-0 ${className}`}
      style={{ width: expanded && !prefersReducedMotion ? 32 + secondaryInitials.length * 16 : 32, height: 32, transition: 'width 240ms cubic-bezier(0.16, 1, 0.3, 1)' }}
    >
      {secondaryInitials.map((initials, idx) => (
        <motion.span
          key={initials}
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? { x: 0, opacity: 0 }
              : {
                  x: expanded ? (idx + 1) * 16 : 0,
                  scale: expanded ? 0.88 : 0.72,
                  opacity: expanded ? 1 : 0,
                  rotate: expanded ? (idx + 1) * 4 : 0,
                }
          }
          transition={{ type: 'spring', stiffness: 420, damping: 28, delay: idx * 0.04 }}
          className="absolute left-0 top-0 w-8 h-8 flex items-center justify-center bg-[#E4E4DF] text-[#0B0B0B] dark:bg-[#262626] dark:text-[#F5F5F3] border border-white dark:border-[#0D0D0D] text-[10px] font-mono font-semibold"
        >
          {initials}
        </motion.span>
      ))}
      <motion.span
        aria-hidden="true"
        animate={
          prefersReducedMotion ? undefined : { scale: expanded ? 0.96 : 1 }
        }
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className="relative z-10 w-8 h-8 shrink-0 flex items-center justify-center bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] text-[11px] font-semibold tracking-wider border border-transparent"
      >
        {primaryInitials}
      </motion.span>
    </div>
  );
}
