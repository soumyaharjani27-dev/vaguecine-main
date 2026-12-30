import { motion } from 'framer-motion';
import { getImmunityDescriptor } from '../../utils/projectLogic';
import { NumberOdometer } from './NumberOdometer';

interface CircularImmunityGaugeProps {
  score: number | null;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
}

export function CircularImmunityGauge({
  score,
  size = 132,
  strokeWidth = 6,
  showLabel = true,
}: CircularImmunityGaugeProps) {
  const descriptor = getImmunityDescriptor(score);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = score === null ? 0 : Math.max(0, Math.min(100, score));
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center gap-2.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="progressbar"
          aria-label={
            score === null
              ? 'Immunity score awaiting diagnosis'
              : `Immunity score ${score} out of 100`
          }
          aria-valuenow={score ?? undefined}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={descriptor.strokeVar}
            strokeWidth={strokeWidth}
            strokeLinecap="butt"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <NumberOdometer
            value={score}
            className="font-mono text-[26px] font-semibold tracking-[-0.03em] text-[#0B0B0B] dark:text-[#F5F5F3] leading-none"
          />
          {score !== null && (
            <span className="font-mono text-[10.5px] text-[#6E6E68] dark:text-[#767671] mt-1">
              / 100
            </span>
          )}
        </div>
      </div>

      {showLabel && (
        <span className={`text-[12px] font-medium ${descriptor.textClass}`}>
          {descriptor.label}
        </span>
      )}
    </div>
  );
}
