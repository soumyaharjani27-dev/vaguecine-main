import { motion, useReducedMotion } from 'framer-motion';

/**
 * 8 solid SVG semicircles (4 left D-halves + 4 right D-halves) inspired by
 * Nilothpol Bose's "Dots Preloader Animation":
 *   01. Resting 2-row emblem (left crescents + circle / circle + right crescents)
 *   02. Crescent shutter peel (outer halves expand into crisp breathing moons)
 *   03. 4-dot horizontal collapse (all 8 halves fuse on y=0 with sleek inner twist)
 *   04. Symmetric wide split (mirrored half-circle breath)
 *   05. Seamless return to resting emblem
 */
const R = 26;

// Slight 0.6px flat-edge extension prevents subpixel hairline seams when two halves fuse into a circle.
const LEFT_HALF_D = `M 0.6 ${-R} A ${R} ${R} 0 0 0 0.6 ${R} Z`;
const RIGHT_HALF_D = `M -0.6 ${-R} A ${R} ${R} 0 0 1 -0.6 ${R} Z`;

interface HalfSpec {
  id: string;
  side: 'left' | 'right';
  x: number[];
  y: number[];
  rotate: number[];
  scale: number[];
}

const HALVES: HalfSpec[] = [
  // Top row left-most crescent (L0)
  {
    id: 'L0',
    side: 'left',
    x: [-35, -72, -66, -56, -35],
    y: [-31, -31, 0, -31, -31],
    rotate: [0, 0, 0, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
  // Top row inner crescent (L1)
  {
    id: 'L1',
    side: 'left',
    x: [-1, -30, -22, -16, -1],
    y: [-31, -31, 0, -31, -31],
    rotate: [0, 0, 180, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
  // Top-right circle left half (L2)
  {
    id: 'L2',
    side: 'left',
    x: [35, 14, 22, 20, 35],
    y: [-31, -31, 0, -31, -31],
    rotate: [0, 0, -180, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
  // Top-right circle right half (R0)
  {
    id: 'R0',
    side: 'right',
    x: [35, 42, 66, 56, 35],
    y: [-31, -31, 0, -31, -31],
    rotate: [0, 0, 0, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
  // Bottom-left circle left half (L3)
  {
    id: 'L3',
    side: 'left',
    x: [-35, -42, -66, -56, -35],
    y: [31, 31, 0, 31, 31],
    rotate: [0, 0, 0, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
  // Bottom-left circle right half (R1)
  {
    id: 'R1',
    side: 'right',
    x: [-35, -14, -22, -20, -35],
    y: [31, 31, 0, 31, 31],
    rotate: [0, 0, -180, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
  // Bottom row inner crescent (R2)
  {
    id: 'R2',
    side: 'right',
    x: [1, 30, 22, 16, 1],
    y: [31, 31, 0, 31, 31],
    rotate: [0, 0, 180, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
  // Bottom row right-most crescent (R3)
  {
    id: 'R3',
    side: 'right',
    x: [35, 72, 66, 56, 35],
    y: [31, 31, 0, 31, 31],
    rotate: [0, 0, 0, 0, 0],
    scale: [1, 1, 0.78, 1, 1],
  },
];

const CYCLE_DURATION_SEC = 3.2;
const KEYFRAME_TIMES = [0, 0.24, 0.5, 0.76, 1];
const MORPH_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

export function GeometricPreloader() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      key="vaguecine-preloader"
      role="status"
      aria-live="polite"
      aria-label="Loading Vaguecine"
      data-testid="geometric-preloader"
      initial={{ opacity: 1 }}
      exit={
        prefersReducedMotion
          ? { opacity: 0, transition: { duration: 0.2 } }
          : {
              opacity: 0,
              scale: 0.985,
              transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
            }
      }
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAFAF8] dark:bg-[#080808] text-[#0B0B0B] dark:text-[#F5F5F3] select-none"
    >
      <div className="flex flex-col items-center gap-9">
        <svg
          width="260"
          height="168"
          viewBox="-130 -84 260 168"
          className="overflow-visible text-[#0B0B0B] dark:text-[#F5F5F3]"
          aria-hidden="true"
          shapeRendering="geometricPrecision"
        >
          {HALVES.map((half) => (
            <motion.path
              key={half.id}
              data-half={half.id}
              d={half.side === 'left' ? LEFT_HALF_D : RIGHT_HALF_D}
              fill="currentColor"
              style={{ transformOrigin: '0px 0px' }}
              initial={{
                x: half.x[0],
                y: half.y[0],
                rotate: half.rotate[0],
                scale: half.scale[0],
              }}
              animate={
                prefersReducedMotion
                  ? {
                      x: half.x[0],
                      y: half.y[0],
                      rotate: 0,
                      scale: 1,
                    }
                  : {
                      x: half.x,
                      y: half.y,
                      rotate: half.rotate,
                      scale: half.scale,
                    }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: CYCLE_DURATION_SEC,
                      times: KEYFRAME_TIMES,
                      ease: MORPH_EASE,
                      repeat: Infinity,
                    }
              }
            />
          ))}
        </svg>

        <span className="font-sans text-[11.5px] font-semibold uppercase tracking-[0.3em] text-[#0B0B0B] dark:text-[#F5F5F3] pl-[0.3em]">
          Vaguecine
        </span>
      </div>
    </motion.div>
  );
}
