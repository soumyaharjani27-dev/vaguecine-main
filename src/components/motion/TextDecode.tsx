import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/—·';

interface TextDecodeProps {
  text: string;
  className?: string;
  durationMs?: number;
  delayMs?: number;
  triggerKey?: string | number;
}

/**
 * Refined monochrome character-decode reveal for key headings and AI diagnosis headers.
 * Preserves whitespace, punctuation, and exact container dimensions with zero layout shift.
 */
export function TextDecode({
  text,
  className = '',
  durationMs = 560,
  delayMs = 0,
  triggerKey,
}: TextDecodeProps) {
  const prefersReducedMotion = useReducedMotion();
  const [rendered, setRendered] = useState(text);

  useEffect(() => {
    if (prefersReducedMotion || !text) {
      setRendered(text);
      return;
    }

    let frameId = 0;
    let delayTimer = 0;

    const run = () => {
      const start = performance.now();
      const totalChars = text.length;

      const step = (now: number) => {
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / durationMs);
        const settledCount = Math.floor(progress * totalChars);

        let next = '';
        for (let i = 0; i < totalChars; i++) {
          const ch = text[i];
          if (ch === ' ' || ch === '.' || ch === ',' || ch === '—' || ch === '\n') {
            next += ch;
          } else if (i < settledCount) {
            next += ch;
          } else if (i < settledCount + 4) {
            next += GLYPHS[(Math.floor(now / 36) + i * 7) % GLYPHS.length];
          } else {
            next += ch;
          }
        }
        setRendered(next);

        if (progress < 1) {
          frameId = window.requestAnimationFrame(step);
        } else {
          setRendered(text);
        }
      };

      frameId = window.requestAnimationFrame(step);
    };

    if (delayMs > 0) {
      delayTimer = window.setTimeout(run, delayMs);
    } else {
      run();
    }

    return () => {
      window.clearTimeout(delayTimer);
      window.cancelAnimationFrame(frameId);
    };
  }, [delayMs, durationMs, prefersReducedMotion, text, triggerKey]);

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{rendered}</span>
    </span>
  );
}
