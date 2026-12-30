import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, CircleAlert, ShieldCheck } from 'lucide-react';
import { CLIENT_MESSAGE_EXAMPLES, PROJECT_CATEGORIES } from '../data/seedProjects';
import type {
  NewProjectInput,
  ProjectCategory,
  ValidationErrors,
} from '../types/project';
import {
  countWords,
  hasValidationErrors,
  validateNewProjectInput,
} from '../utils/projectLogic';

interface NewProjectPageProps {
  onCreateProject: (input: NewProjectInput) => void;
  onCancel: () => void;
}

export function NewProjectPage({ onCreateProject, onCancel }: NewProjectPageProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProjectCategory | ''>('');
  const [originalMessage, setOriginalMessage] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const wordCount = countWords(originalMessage);

  const runValidation = (next: NewProjectInput) => {
    const nextErrors = validateNewProjectInput(next);
    setErrors(nextErrors);
    return nextErrors;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmittedOnce(true);
    const payload: NewProjectInput = { name, category, originalMessage };
    const nextErrors = runValidation(payload);
    if (hasValidationErrors(nextErrors)) {
      return;
    }
    onCreateProject(payload);
  };

  const handleApplyExample = (example: (typeof CLIENT_MESSAGE_EXAMPLES)[number]) => {
    const payload: NewProjectInput = {
      name: example.name,
      category: example.category,
      originalMessage: example.message,
    };
    setName(payload.name);
    setCategory(payload.category);
    setOriginalMessage(payload.originalMessage);
    if (submittedOnce) {
      runValidation(payload);
    } else {
      setErrors({});
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <header className="pb-6 border-b border-[#E4E4DF] dark:border-[#1E1E1E]">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6E6E68] dark:text-[#767671] mb-2">
          Step 01 · Intake
        </p>
        <h1 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.03em] text-[#0B0B0B] dark:text-[#F5F5F3] leading-tight">
          New Project Intake
        </h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[#52524D] dark:text-[#A1A19C] max-w-2xl">
          Capture the client&apos;s raw request before rewriting or interpreting it. Vaguecine keeps
          this verbatim wording as your source of truth for AI diagnosis and evidence quotes.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] p-6 sm:p-8 space-y-6 theme-surface"
        >
          {/* Project Name */}
          <div>
            <label
              htmlFor="project-name"
              className="block text-[12.5px] font-semibold uppercase tracking-[0.05em] text-[#0B0B0B] dark:text-[#F5F5F3] mb-2"
            >
              Project Name
            </label>
            <input
              id="project-name"
              name="projectName"
              type="text"
              value={name}
              onChange={(e) => {
                const value = e.target.value;
                setName(value);
                if (submittedOnce) {
                  runValidation({ name: value, category, originalMessage });
                }
              }}
              placeholder="e.g., Coaching Business Website"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'project-name-error' : undefined}
              className={`w-full px-3.5 py-2.5 text-[14px] text-[#0B0B0B] dark:text-[#F5F5F3] bg-[#FAFAF8] dark:bg-[#0B0B0B] border transition-colors placeholder:text-[#767671] ${
                errors.name
                  ? 'border-[#B91C1C] dark:border-[#F87171]'
                  : 'border-[#D4D4CE] dark:border-[#2A2A2A] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3]'
              }`}
            />
            {errors.name && (
              <p
                id="project-name-error"
                role="alert"
                className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#B91C1C] dark:text-[#F87171]"
              >
                <CircleAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          {/* Project Category */}
          <div>
            <label
              htmlFor="project-category"
              className="block text-[12.5px] font-semibold uppercase tracking-[0.05em] text-[#0B0B0B] dark:text-[#F5F5F3] mb-2"
            >
              Project Category
            </label>
            <div className="relative">
              <select
                id="project-category"
                name="projectCategory"
                value={category}
                onChange={(e) => {
                  const value = e.target.value as ProjectCategory | '';
                  setCategory(value);
                  if (submittedOnce) {
                    runValidation({ name, category: value, originalMessage });
                  }
                }}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'project-category-error' : undefined}
                className={`w-full appearance-none pl-3.5 pr-10 py-2.5 text-[14px] bg-[#FAFAF8] dark:bg-[#0B0B0B] border transition-colors cursor-pointer ${
                  !category
                    ? 'text-[#6E6E68] dark:text-[#767671]'
                    : 'text-[#0B0B0B] dark:text-[#F5F5F3]'
                } ${
                  errors.category
                    ? 'border-[#B91C1C] dark:border-[#F87171]'
                    : 'border-[#D4D4CE] dark:border-[#2A2A2A] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3]'
                }`}
              >
                <option value="">Select a category</option>
                {PROJECT_CATEGORIES.map((option) => (
                  <option
                    key={option}
                    value={option}
                    className="bg-white dark:bg-[#111111] text-[#0B0B0B] dark:text-[#F5F5F3]"
                  >
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#52524D] dark:text-[#A1A19C] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
            {errors.category && (
              <p
                id="project-category-error"
                role="alert"
                className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#B91C1C] dark:text-[#F87171]"
              >
                <CircleAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.category}</span>
              </p>
            )}
          </div>

          {/* Original Client Message */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label
                htmlFor="original-client-message"
                className="block text-[12.5px] font-semibold uppercase tracking-[0.05em] text-[#0B0B0B] dark:text-[#F5F5F3]"
              >
                Original Client Message
              </label>
              <span className="font-mono text-[11.5px] text-[#6E6E68] dark:text-[#767671] tabular-nums">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
            <textarea
              id="original-client-message"
              name="originalMessage"
              rows={8}
              value={originalMessage}
              onChange={(e) => {
                const value = e.target.value;
                setOriginalMessage(value);
                if (submittedOnce) {
                  runValidation({ name, category, originalMessage: value });
                }
              }}
              placeholder="Example: I need a modern website for my coaching business as soon as possible..."
              aria-invalid={Boolean(errors.originalMessage)}
              aria-describedby={
                errors.originalMessage ? 'client-message-error' : 'client-message-hint'
              }
              className={`w-full px-3.5 py-3 text-[14.5px] leading-[1.65] text-[#0B0B0B] dark:text-[#F5F5F3] bg-[#FAFAF8] dark:bg-[#0B0B0B] border transition-colors placeholder:text-[#767671] resize-y min-h-[188px] ${
                errors.originalMessage
                  ? 'border-[#B91C1C] dark:border-[#F87171]'
                  : 'border-[#D4D4CE] dark:border-[#2A2A2A] hover:border-[#0B0B0B] dark:hover:border-[#F5F5F3]'
              }`}
            />
            {errors.originalMessage ? (
              <p
                id="client-message-error"
                role="alert"
                className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#B91C1C] dark:text-[#F87171]"
              >
                <CircleAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.originalMessage}</span>
              </p>
            ) : (
              <p id="client-message-hint" className="mt-2 text-[12px] text-[#6E6E68] dark:text-[#767671]">
                Paste emails, chat threads, or call notes verbatim. Do not summarize away vague phrasing.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#E4E4DF] dark:border-[#242424] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-[13px] font-medium text-[#52524D] dark:text-[#A1A19C] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>

            <motion.button
              type="submit"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[13px] font-semibold uppercase tracking-[0.06em] bg-[#0B0B0B] text-[#FAFAF8] dark:bg-[#F5F5F3] dark:text-[#080808] hover:opacity-88 transition-opacity cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <span>Analyse Requirements</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </motion.button>
          </div>
        </form>

        {/* Contextual intake guidance */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white/95 dark:bg-[#111111]/92 border border-[#E4E4DF] dark:border-[#242424] p-6 theme-surface">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.05em] text-[#0B0B0B] dark:text-[#F5F5F3] mb-2.5">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Privacy &amp; Server Security</span>
            </div>
            <p className="text-[13px] leading-relaxed text-[#52524D] dark:text-[#A1A19C]">
              Live AI analysis runs strictly through our validated server-side endpoint. Requests
              are rate-limited, validated with Zod, and never expose private keys to the browser.
            </p>
          </div>

          <div className="bg-[#FAFAF8] dark:bg-[#0D0D0D] border border-[#E4E4DF] dark:border-[#242424] p-6 space-y-3 theme-surface">
            <h2 className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-[#0B0B0B] dark:text-[#F5F5F3]">
              Try a sample request
            </h2>
            <p className="text-[12.5px] text-[#52524D] dark:text-[#8E8E88]">
              Prefill realistic client phrasing to test intake and diagnosis immediately.
            </p>
            <div className="flex flex-col divide-y divide-[#E4E4DF] dark:divide-[#242424] border-t border-[#E4E4DF] dark:border-[#242424]">
              {CLIENT_MESSAGE_EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  onClick={() => handleApplyExample(example)}
                  className="py-3 text-left flex items-center justify-between gap-2 text-[13px] font-medium text-[#0B0B0B] dark:text-[#F5F5F3] hover:opacity-65 transition-opacity cursor-pointer"
                >
                  <span>{example.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
