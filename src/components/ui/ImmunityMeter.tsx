import { motion, useReducedMotion } from 'framer-motion';
import { getImmunityDescriptor } from '../../utils/projectLogic';

interface ImmunityMeterProps {
  score: number | null;
  compact?: boolean;
  showDescriptor?: boolean;
}

export function ImmunityMeter({
  score,
  compact = false,
  showDescriptor = false,
}: ImmunityMeterProps) {
  const prefersReducedMotion = useReducedMotion();
  const descriptor = getImmunityDescriptor(score);
  const fillFraction = score === null ? 0 : Math.max(0, Math.min(100, score)) / 100;

  return (
    <div className={compact ? 'inline-flex items-center gap-3' : 'flex flex-col gap-1.5 w-full'}>
      <div
        className={`flex items-baseline gap-2 ${
          compact ? 'min-w-[68px] justify-end text-right' : 'w-full justify-between'
        }`}
      >
        <span
          className={`font-mono text-[13px] font-medium tabular-nums whitespace-nowrap ${
            score === null
              ? 'text-[#6E6E68] dark:text-[#767671]'
              : 'text-[#0B0B0B] dark:text-[#F5F5F3]'
          }`}
        >
          {score === null ? '—' : `${score}`}
          {score !== null && (
            <span className="text-[11px] text-[#6E6E68] dark:text-[#767671] font-normal">
              {' '}
              / 100
            </span>
          )}
        </span>
        {showDescriptor && (
          <span className={`text-[11px] font-medium whitespace-nowrap ${descriptor.textClass}`}>
            {descriptor.label}
          </span>
        )}
      </div>
      <div
        className={`h-[3px] bg-[#E4E4DF] dark:bg-[#242424] overflow-hidden shrink-0 ${
          compact ? 'w-16' : 'w-full'
        }`}
        role="progressbar"
        aria-label={
          score === null ? 'Immunity score pending diagnosis' : `Immunity score ${score} out of 100`
        }
        aria-valuenow={score ?? undefined}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          initial={prefersReducedMotion ? { scaleX: fillFraction } : { scaleX: 0 }}
          whileInView={{ scaleX: fillFraction }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: 'left center' }}
          className={`h-full w-full ${descriptor.barClass}`}
        />
      </div>
    </div>
  );
}
