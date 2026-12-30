import { useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FUTURE_MODULES, SAMPLE_PROJECTS } from '../data/seedProjects';
import type { AppRoute, FutureModuleSlug } from '../types/project';
import { TextDecode } from '../components/motion/TextDecode';
import { ModulePreview } from '../components/ui/ModulePreview';

interface ModulesDirectoryPageProps {
  activeSlug: FutureModuleSlug;
  onNavigate: (route: AppRoute) => void;
}

export function ModulesDirectoryPage({
  activeSlug,
  onNavigate,
}: ModulesDirectoryPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const activeIndex = Math.max(
    0,
    FUTURE_MODULES.findIndex((m) => m.slug === activeSlug)
  );
  const activeModule = FUTURE_MODULES[activeIndex] ?? FUTURE_MODULES[0];
  const prevIndexRef = useRef(activeIndex);
  const direction = activeIndex >= prevIndexRef.current ? 1 : -1;
  prevIndexRef.current = activeIndex;

  const goPrev = () => {
    const nextIdx = (activeIndex - 1 + FUTURE_MODULES.length) % FUTURE_MODULES.length;
    onNavigate({ page: 'modules', moduleSlug: FUTURE_MODULES[nextIdx].slug });
  };

  const goNext = () => {
    const nextIdx = (activeIndex + 1) % FUTURE_MODULES.length;
    onNavigate({ page: 'modules', moduleSlug: FUTURE_MODULES[nextIdx].slug });
  };

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-[#E4E4DF] dark:border-[#1E1E1E] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6E6E68] dark:text-[#767671] mb-2">
            Capabilities
          </p>
          <h1 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight">
            <TextDecode text="Platform Modules" durationMs={460} />
          </h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#52524D] dark:text-[#A1A19C] max-w-2xl">
            Every module is wired inside each project workspace—from server-side AI diagnosis to
            revocable client questionnaires, lazy-loaded Ripple Map, and clean exports.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous module"
            className="w-9 h-9 inline-flex items-center justify-center border border-[#D4D4CE] dark:border-[#242424] bg-white dark:bg-[#111111] text-[#0B0B0B] dark:text-[#F5F5F3] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="px-2 font-mono text-[11.5px] text-[#6E6E68] dark:text-[#8E8E88] tabular-nums">
            {activeModule.order} / 0{FUTURE_MODULES.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next module"
            className="w-9 h-9 inline-flex items-center justify-center border border-[#D4D4CE] dark:border-[#242424] bg-white dark:bg-[#111111] text-[#0B0B0B] dark:text-[#F5F5F3] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <nav
          aria-label="Platform modules"
          className="lg:col-span-4 bg-white/95 dark:bg-[#111111]/95 border border-[#E4E4DF] dark:border-[#242424] divide-y divide-[#E4E4DF] dark:divide-[#1F1F1F] theme-surface"
        >
          {FUTURE_MODULES.map((mod) => {
            const selected = mod.slug === activeModule.slug;
            return (
              <button
                key={mod.slug}
                type="button"
                aria-current={selected ? 'page' : undefined}
                onClick={() => onNavigate({ page: 'modules', moduleSlug: mod.slug })}
                className={`relative w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  selected
                    ? 'text-[#FAFAF8] dark:text-[#080808]'
                    : 'text-[#52524D] dark:text-[#A1A19C] hover:bg-[#FAFAF8] dark:hover:bg-[#171717] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3]'
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="directory-module-active"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-0 bg-[#0B0B0B] dark:bg-[#F5F5F3]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-baseline gap-2.5 min-w-0">
                  <span className="font-mono text-[11px] opacity-70 shrink-0">{mod.order}</span>
                  <span className={`text-[13.5px] truncate ${selected ? 'font-semibold' : 'font-medium'}`}>
                    {mod.title}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="lg:col-span-8" style={{ perspective: 1100 }}>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={activeModule.slug}
              custom={direction}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateY: direction * 8, scale: 0.96, x: direction * 20 }
              }
              animate={{ opacity: 1, rotateY: 0, scale: 1, x: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateY: direction * -7, scale: 0.96, x: direction * -18 }
              }
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              <ModulePreview
                module={activeModule}
                onStartNewProject={() => onNavigate({ page: 'new-project' })}
                onOpenSampleProject={() =>
                  onNavigate({
                    page: 'project',
                    projectId: SAMPLE_PROJECTS[0].id,
                    moduleSlug: activeModule.slug,
                  })
                }
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
