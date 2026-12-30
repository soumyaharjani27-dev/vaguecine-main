import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, CircleAlert, Clock3, FileInput } from 'lucide-react';
import type { ProjectStatus } from '../../types/project';
import { CheckmarkDraw } from '../motion/CheckmarkDraw';

interface StatusLabelProps {
  status: ProjectStatus;
}

const STATUS_META: Record<
  ProjectStatus,
  { className: string; Icon: typeof CheckCircle2 }
> = {
  'Brief Completed': {
    className: 'text-[#15803D] dark:text-[#4ADE80]',
    Icon: CheckCircle2,
  },
  'In Review': {
    className: 'text-[#0B0B0B] dark:text-[#F5F5F3]',
    Icon: Clock3,
  },
  'Pending Clarification': {
    className: 'text-[#A16207] dark:text-[#FBBF24]',
    Icon: CircleAlert,
  },
  'Intake Saved': {
    className: 'text-[#52524D] dark:text-[#A1A19C]',
    Icon: FileInput,
  },
};

export function StatusLabel({ status }: StatusLabelProps) {
  const { className, Icon } = STATUS_META[status];

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={status}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${className}`}
      >
        {status === 'Brief Completed' ? (
          <CheckmarkDraw className="w-3.5 h-3.5" />
        ) : (
          <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
        )}
        <span>{status}</span>
      </motion.span>
    </AnimatePresence>
  );
}
