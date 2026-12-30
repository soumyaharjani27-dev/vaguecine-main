import { motion, useReducedMotion } from 'framer-motion';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

interface NumberOdometerProps {
  value: number | null;
  suffix?: string;
  className?: string;
  suffixClassName?: string;
}

/**
 * Rolling mechanical odometer digit display.
 * Each digit smoothly scrolls a vertical 0-9 reel with crisp spring deceleration.
 */
export function NumberOdometer({
  value,
  suffix,
  className = '',
  suffixClassName = 'ml-1.5 text-[13px] font-normal text-[#6E6E68] dark:text-[#767671]',
}: NumberOdometerProps) {
  const prefersReducedMotion = useReducedMotion();

  if (value === null) {
    return <span className={className}>—</span>;
  }

  const chars = String(Math.max(0, Math.round(value))).split('');

  return (
    <span
      className={`inline-flex items-baseline tabular-nums ${className}`}
      aria-label={suffix ? `${value} ${suffix}` : String(value)}
    >
      <span className="inline-flex overflow-hidden leading-[1.08]" aria-hidden="true">
        {chars.map((ch, idx) => {
          const digit = Number(ch);
          if (Number.isNaN(digit) || prefersReducedMotion) {
            return (
              <span key={`${idx}-${ch}`} className="inline-block">
                {ch}
              </span>
            );
          }

          return (
            <span
              key={`slot-${chars.length - idx}`}
              className="relative inline-block h-[1.08em] overflow-hidden"
            >
              {/* Invisible placeholder keeps exact natural digit width */}
              <span className="invisible block leading-[1.08]">8</span>
              <motion.span
                initial={{ y: '0%' }}
                animate={{ y: `${-digit * 10}%` }}
                transition={{
                  type: 'spring',
                  stiffness: 180,
                  damping: 24,
                  mass: 0.9,
                  delay: idx * 0.06,
                }}
                className="absolute left-0 right-0 top-0 flex flex-col items-center leading-[1.08]"
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1.08em] leading-[1.08]">
                    {d}
                  </span>
                ))}
              </motion.span>
            </span>
          );
        })}
      </span>

      {suffix && (
        <span className={suffixClassName} aria-hidden="true">
          {suffix}
        </span>
      )}
    </span>
  );
}
