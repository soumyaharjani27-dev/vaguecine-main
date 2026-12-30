import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { VagueTerm } from '../../types/project';

interface HighlightedClientMessageProps {
  message: string;
  vagueTerms: VagueTerm[];
}

interface TextSegment {
  text: string;
  term?: VagueTerm;
  index: number;
}

export function HighlightedClientMessage({
  message,
  vagueTerms,
}: HighlightedClientMessageProps) {
  const [activeTerm, setActiveTerm] = useState<string | null>(null);

  const segments = useMemo<TextSegment[]>(() => {
    if (!vagueTerms.length) {
      return [{ text: message, index: 0 }];
    }

    const matches: Array<{ start: number; end: number; term: VagueTerm }> = [];
    const lowerMsg = message.toLowerCase();

    for (const vague of vagueTerms) {
      const needle = vague.term.trim().toLowerCase();
      if (!needle) continue;
      const start = lowerMsg.indexOf(needle);
      if (start !== -1) {
        const end = start + needle.length;
        const overlaps = matches.some((m) => start < m.end && end > m.start);
        if (!overlaps) {
          matches.push({ start, end, term: vague });
        }
      }
    }

    matches.sort((a, b) => a.start - b.start);

    const out: TextSegment[] = [];
    let cursor = 0;
    let idx = 0;
    for (const match of matches) {
      if (match.start > cursor) {
        out.push({ text: message.slice(cursor, match.start), index: idx++ });
      }
      out.push({
        text: message.slice(match.start, match.end),
        term: match.term,
        index: idx++,
      });
      cursor = match.end;
    }
    if (cursor < message.length) {
      out.push({ text: message.slice(cursor), index: idx++ });
    }
    return out;
  }, [message, vagueTerms]);

  const severityStyles: Record<VagueTerm['severity'], { line: string; bg: string; label: string }> = {
    high: {
      line: 'border-[#B91C1C] dark:border-[#F87171]',
      bg: 'bg-[#B91C1C]/[0.08] dark:bg-[#F87171]/[0.14]',
      label: 'text-[#B91C1C] dark:text-[#F87171]',
    },
    medium: {
      line: 'border-[#A16207] dark:border-[#FBBF24]',
      bg: 'bg-[#A16207]/[0.08] dark:bg-[#FBBF24]/[0.14]',
      label: 'text-[#A16207] dark:text-[#FBBF24]',
    },
    low: {
      line: 'border-[#52524D] dark:border-[#A1A19C]',
      bg: 'bg-[#0B0B0B]/[0.06] dark:bg-white/[0.08]',
      label: 'text-[#52524D] dark:text-[#A1A19C]',
    },
  };

  return (
    <div className="space-y-4">
      <p className="text-[15.5px] leading-[1.85] text-[#0B0B0B] dark:text-[#F5F5F3] whitespace-pre-line">
        {segments.map((segment) => {
          if (!segment.term) {
            return <span key={segment.index}>{segment.text}</span>;
          }
          const style = severityStyles[segment.term.severity];
          const isOpen = activeTerm === segment.term.term;

          return (
            <span
              key={segment.index}
              className="relative inline-block"
              onMouseEnter={() => setActiveTerm(segment.term!.term)}
              onMouseLeave={() => setActiveTerm((prev) => (prev === segment.term!.term ? null : prev))}
            >
              <motion.button
                type="button"
                onFocus={() => setActiveTerm(segment.term!.term)}
                onBlur={() => setActiveTerm((prev) => (prev === segment.term!.term ? null : prev))}
                onClick={() =>
                  setActiveTerm((prev) => (prev === segment.term!.term ? null : segment.term!.term))
                }
                initial={{ opacity: 0.4, backgroundSize: '0% 100%' }}
                animate={{ opacity: 1, backgroundSize: '100% 100%' }}
                transition={{
                  delay: 0.12 + segment.index * 0.06,
                  duration: 0.45,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`inline px-1 py-0.5 border-b-2 transition-colors cursor-pointer font-medium ${style.line} ${style.bg}`}
              >
                {segment.text}
              </motion.button>

              <AnimatePresence>
                {isOpen && (
                  <motion.span
                    role="tooltip"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 top-full mt-2 z-30 w-64 sm:w-72 p-3.5 bg-[#0B0B0B] text-[#F5F5F3] dark:bg-[#F5F5F3] dark:text-[#080808] border border-[#242424] dark:border-[#D9D9D4] shadow-xl text-left block pointer-events-none"
                  >
                    <span className="block font-mono text-[10.5px] uppercase tracking-[0.08em] opacity-70 mb-1">
                      {segment.term.severity} ambiguity
                    </span>
                    <span className="block text-[12.5px] leading-snug">
                      {segment.term.reason}
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          );
        })}
      </p>

      {vagueTerms.length > 0 && (
        <div className="pt-3 border-t border-[#E4E4DF] dark:border-[#242424] space-y-2.5">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px]">
            {vagueTerms.map((term) => {
              const style = severityStyles[term.severity];
              return (
                <button
                  key={term.term}
                  type="button"
                  onMouseEnter={() => setActiveTerm(term.term)}
                  onMouseLeave={() => setActiveTerm((prev) => (prev === term.term ? null : prev))}
                  onClick={() =>
                    setActiveTerm((prev) => (prev === term.term ? null : term.term))
                  }
                  className={`inline-flex items-center gap-1.5 cursor-pointer hover:opacity-100 transition-opacity ${style.label} ${
                    activeTerm && activeTerm !== term.term ? 'opacity-50' : 'opacity-90'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                  <span className="font-medium">&ldquo;{term.term}&rdquo;</span>
                </button>
              );
            })}
          </div>
          <AnimatePresence>
            {activeTerm && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 2 }}
                transition={{ duration: 0.16 }}
                className="text-[12.5px] leading-relaxed text-[#52524D] dark:text-[#A1A19C] bg-[#F3F3EF] dark:bg-[#171717] border border-[#E4E4DF] dark:border-[#262626] px-3.5 py-2.5"
              >
                <span className="font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
                  &ldquo;{activeTerm}&rdquo;:
                </span>{' '}
                {vagueTerms.find((t) => t.term === activeTerm)?.reason}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
