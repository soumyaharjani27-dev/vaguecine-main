import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-16">
      <div className="w-11 h-11 flex items-center justify-center border border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#080808] text-[#52524D] dark:text-[#A1A19C] mb-4">
        <Icon className="w-5 h-5" strokeWidth={1.7} aria-hidden="true" />
      </div>
      <h3 className="text-[16px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3] tracking-[-0.01em]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-[14px] leading-relaxed text-[#52524D] dark:text-[#A1A19C]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex items-center justify-center px-4 py-2 text-[13px] font-semibold bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
