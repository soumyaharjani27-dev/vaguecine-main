import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../../types/project';

interface AmbientOrbitalCanvasProps {
  theme: ThemeMode;
  className?: string;
}

/**
 * Monochrome concentric orbital particle geometry inspired by vexel.peachworlds.com.
 * Lightweight HTML5 2D canvas, mouse-parallax subtle drift, respects prefers-reduced-motion,
 * and pauses cleanly when the browser tab is hidden.
 */
export function AmbientOrbitalCanvas({ theme, className = '' }: AmbientOrbitalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let running = !prefersReducedMotion;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current === 'dark';
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * 0.06;
      p.y += (p.targetY - p.y) * 0.06;

      const t = timeMs * 0.00024;
      // Anchor orb along top-right horizon like an architectural centerpiece
      const cx = width * 0.78 + p.x * 24;
      const cy = height * 0.14 + p.y * 18;
      const maxRadius = Math.max(width, height) * 0.42;

      // Soft monochrome core glow (no neon, pure architectural silver/white)
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius * 0.62);
      if (isDark) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
        grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.04)');
        grad.addColorStop(1, 'rgba(8, 8, 8, 0)');
      } else {
        grad.addColorStop(0, 'rgba(11, 11, 11, 0.055)');
        grad.addColorStop(0.45, 'rgba(11, 11, 11, 0.014)');
        grad.addColorStop(1, 'rgba(250, 250, 248, 0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const rings = 8;
      for (let r = 1; r <= rings; r++) {
        const progress = r / rings;
        const baseRadius = progress * maxRadius;
        const breathe = prefersReducedMotion ? 0 : Math.sin(t * 2 + r * 0.8) * 3.5;
        const radius = baseRadius + breathe;
        const dotCount = 24 + r * 12;
        const dir = r % 2 === 0 ? 1 : -1;
        const rotation = prefersReducedMotion ? 0 : t * dir * (0.4 + (rings - r) * 0.05);

        const alphaBase = isDark
          ? 0.105 + (1 - progress) * 0.34
          : 0.05 + (1 - progress) * 0.15;

        // Subtle continuous guide circle
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(255, 255, 255, ${(alphaBase * 0.25).toFixed(3)})`
          : `rgba(11, 11, 11, ${(alphaBase * 0.2).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.stroke();

        // Batch all dots of a ring into two fill passes (dim + bright) to minimize draw calls
        const dimPath = new Path2D();
        const brightPath = new Path2D();
        for (let i = 0; i < dotCount; i++) {
          const angle = rotation + (i / dotCount) * Math.PI * 2;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius;
          if (x < -10 || x > width + 10 || y < -10 || y > height + 10) continue;

          const wave = prefersReducedMotion ? 0.5 : Math.sin(angle * 4 + t * 4 + r) * 0.5 + 0.5;
          const size = 1.05 + wave * (1.3 - progress * 0.45);
          const target = wave > 0.55 ? brightPath : dimPath;
          target.moveTo(x + size, y);
          target.arc(x, y, size, 0, Math.PI * 2);
        }

        ctx.fillStyle = isDark
          ? `rgba(245, 245, 243, ${(alphaBase * 0.58).toFixed(3)})`
          : `rgba(11, 11, 11, ${(alphaBase * 0.48).toFixed(3)})`;
        ctx.fill(dimPath);

        ctx.fillStyle = isDark
          ? `rgba(255, 255, 255, ${Math.min(0.88, alphaBase * 1.4).toFixed(3)})`
          : `rgba(11, 11, 11, ${Math.min(0.5, alphaBase * 1.25).toFixed(3)})`;
        ctx.fill(brightPath);
      }
    };

    let lastFrameTime = 0;
    const minIntervalMs = 33; // Smooth ~30fps ambient motion with low CPU/GPU overhead
    const loop = (timeMs: number) => {
      if (!running) return;
      if (timeMs - lastFrameTime >= minIntervalMs) {
        lastFrameTime = timeMs;
        drawFrame(timeMs);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleVisibility = () => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(rafId);
      } else if (!prefersReducedMotion) {
        running = true;
        rafId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    drawFrame(0);
    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
