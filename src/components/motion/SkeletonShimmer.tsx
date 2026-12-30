interface SkeletonShimmerProps {
  lines?: number;
  className?: string;
}

export function SkeletonShimmer({ lines = 3, className = '' }: SkeletonShimmerProps) {
  return (
    <div className={`space-y-3 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3.5 skeleton-shimmer ${
            idx === 0 ? 'w-2/5' : idx === lines - 1 ? 'w-3/4' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}
