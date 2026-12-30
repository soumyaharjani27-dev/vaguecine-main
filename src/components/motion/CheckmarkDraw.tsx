import { motion, useReducedMotion } from 'framer-motion';

interface CheckmarkDrawProps {
  className?: string;
  strokeWidth?: number;
}

/**
 * Self-drawing SVG checkmark used for completed briefs, confirmed requirements, and success actions.
 */
export function CheckmarkDraw({ className = 'w-3.5 h-3.5', strokeWidth = 2.2 }: CheckmarkDrawProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <motion.circle
        cx="8"
        cy="8"
        r="6.25"
        stroke="currentColor"
        strokeWidth={1.35}
        strokeOpacity={0.35}
        initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M 5 8.2 L 7.1 10.3 L 11.2 5.9"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.42, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}
