import {
  ArrowRight,
  ClipboardList,
  Compass,
  Download,
  FileSearch,
  GitBranch,
  Scale,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import type { FutureModule, FutureModuleSlug, Project } from '../../types/project';
import { WORKFLOW_STAGES } from '../../data/seedProjects';

const MODULE_ICONS: Record<FutureModuleSlug, typeof Stethoscope> = {
  'ai-diagnosis': Stethoscope,
  'evidence-requirements': FileSearch,
  'editable-brief': ClipboardList,
  'two-side-match': Scale,
  'client-questionnaire': Compass,
  'ripple-map': GitBranch,
  'immunity-score': ShieldCheck,
  'final-export': Download,
};

interface ModulePreviewProps {
  module: FutureModule;
  project?: Project | null;
  onStartNewProject?: () => void;
  onOpenSampleProject?: () => void;
}

export function ModulePreview({
  module,
  project,
  onStartNewProject,
  onOpenSampleProject,
}: ModulePreviewProps) {
  const Icon = MODULE_ICONS[module.slug];
  const stage = WORKFLOW_STAGES.find((s) => s.id === module.stage);

  return (
    <section
      className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] theme-surface"
      aria-labelledby={`module-heading-${module.slug}`}
    >
      <div className="px-6 py-6 sm:px-8 sm:py-7 border-b border-[#E4E4DF] dark:border-[#242424]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#52524D] dark:text-[#A1A19C] mb-3">
          <span className="font-mono font-medium text-[#0B0B0B] dark:text-[#F5F5F3]">
            Module {module.order}
          </span>
          <span aria-hidden="true">·</span>
          <span>{stage ? `${stage.order}. ${stage.title}` : 'Workflow'}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#15803D] dark:text-[#4ADE80] font-medium">
            {module.availabilityLabel}
          </span>
        </div>

        <div className="flex items-start gap-4">
          <div className="w-10 h-10 shrink-0 flex items-center justify-center border border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#080808] text-[#0B0B0B] dark:text-[#F5F5F3] mt-0.5">
            <Icon className="w-5 h-5" strokeWidth={1.7} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id={`module-heading-${module.slug}`}
              className="text-[20px] font-semibold tracking-[-0.02em] text-[#0B0B0B] dark:text-[#F5F5F3]"
            >
              {module.title}
            </h2>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#52524D] dark:text-[#A1A19C] max-w-2xl">
              {module.description}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E4E4DF] dark:divide-[#242424]">
        <div className="px-6 py-6 sm:px-8">
          <h3 className="text-[12px] font-mono uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] mb-3">
            Inputs consumed
          </h3>
          <ul className="space-y-2.5">
            {module.inputsRequired.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[13.5px] text-[#0B0B0B] dark:text-[#F5F5F3]">
                <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 bg-current shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="px-6 py-6 sm:px-8 bg-[#FAFAF8]/60 dark:bg-[#0C0C0C]">
          <h3 className="text-[12px] font-mono uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671] mb-3">
            Output artifact
          </h3>
          <p className="text-[13.5px] leading-relaxed text-[#0B0B0B] dark:text-[#F5F5F3]">
            {module.expectedArtifact}
          </p>
        </div>
      </div>

      <div className="px-6 py-4 sm:px-8 border-t border-[#E4E4DF] dark:border-[#242424] bg-[#FAFAF8] dark:bg-[#0C0C0C] flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12.5px] text-[#52524D] dark:text-[#A1A19C]">
          {project ? `Context: ${project.name}` : 'Open any project to use this module live.'}
        </span>
        <div className="flex items-center gap-4">
          {onOpenSampleProject && (
            <button
              type="button"
              onClick={onOpenSampleProject}
              className="text-[13px] font-medium text-[#52524D] dark:text-[#A1A19C] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] transition-colors cursor-pointer whitespace-nowrap"
            >
              Inspect in demo project
            </button>
          )}
          {onStartNewProject && (
            <button
              type="button"
              onClick={onStartNewProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>New project intake</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
