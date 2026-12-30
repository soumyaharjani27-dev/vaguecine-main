import { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import type { MouseEvent, ReactNode } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  tilt?: boolean;
  borderTrace?: boolean;
  aurora?: boolean;
  shimmer?: boolean;
}

/**
 * Monochrome interactive card enhancement:
 * - Cursor-following white/grey/black radial spotlight
 * - Optional whisper-quiet 3D tilt (max ±2.4deg)
 * - Optional monochrome border tracing animation
 * - Optional monochrome aurora ambient highlight
 * Zero neon or rainbow colors; strictly preserves existing borders and layout.
 */
export function SpotlightCard({
  children,
  className = '',
  tilt = false,
  borderTrace = false,
  aurora = false,
  shimmer = false,
}: SpotlightCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 28, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 28, mass: 0.6 });

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;
    setSpot({ x: relX * 100, y: relY * 100 });

    if (tilt) {
      rawRotateY.set((relX - 0.5) * 4.2);
      rawRotateX.set((0.5 - relY) * 4.2);
    }
  };

  const handleMouseEnter = () => {
    if (prefersReducedMotion) return;
    setHovered(true);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={
        tilt && !prefersReducedMotion
          ? { rotateX, rotateY, transformPerspective: 900 }
          : undefined
      }
      className={`relative overflow-hidden ${borderTrace ? 'border-trace-hover' : ''} ${className}`}
    >
      {/* Subtle monochrome aurora ambient layer */}
      {aurora && !prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="aurora-mono pointer-events-none absolute -inset-1/3 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.085), transparent 50%), radial-gradient(circle at 75% 70%, rgba(160,160,155,0.065), transparent 52%)',
          }}
        />
      )}

      {/* Cursor-following monochrome spotlight */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(128,128,124,0.11), transparent 65%)`,
          }}
        />
      )}

      {/* Optional subtle diagonal shimmer sweep on hover */}
      {shimmer && hovered && !prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 sweep-once"
        />
      )}

      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
