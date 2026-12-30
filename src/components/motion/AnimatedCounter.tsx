import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface AnimatedCounterProps {
  value: number | null;
  suffix?: string;
  className?: string;
}

export function AnimatedCounter({ value, suffix, className = '' }: AnimatedCounterProps) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState<number>(value ?? 0);

  useEffect(() => {
    if (value === null) return;
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }

    const startValue = 0;
    const duration = 680;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out for calm luxury deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startValue + (value - startValue) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, prefersReducedMotion]);

  if (value === null) {
    return <span className={className}>—</span>;
  }

  return (
    <span className={`tabular-nums ${className}`}>
      {display}
      {suffix && (
        <span className="ml-1.5 text-[13px] font-normal text-[#6E6E68] dark:text-[#767671]">
          {suffix}
        </span>
      )}
    </span>
  );
}
