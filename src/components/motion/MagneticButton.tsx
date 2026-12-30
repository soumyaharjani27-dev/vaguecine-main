import { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';

interface MagneticButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'> {
  children: ReactNode;
  strength?: number;
  ripple?: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

/**
 * Magnetic cursor-attracted CTA button with spring compression and subtle click ripple.
 * Drops in cleanly in place of existing styled <button> elements.
 */
export function MagneticButton({
  children,
  className = '',
  strength = 0.16,
  ripple = true,
  onClick,
  onMouseMove,
  onMouseLeave,
  disabled,
  type = 'button',
  ...rest
}: MagneticButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 360, damping: 24, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 360, damping: 24, mass: 0.45 });

  const handleMove = (event: MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(event);
    if (disabled || prefersReducedMotion || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    rawX.set(Math.max(-5, Math.min(5, dx * strength)));
    rawY.set(Math.max(-4, Math.min(4, dy * strength)));
  };

  const handleLeave = (event: MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(event);
    rawX.set(0);
    rawY.set(0);
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!disabled && ripple && !prefersReducedMotion && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.1;
      const id = Date.now() + Math.random();
      setRipples((prev) => [
        ...prev.slice(-2),
        { id, x: event.clientX - rect.left, y: event.clientY - rect.top, size },
      ]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 600);
    }
    onClick?.(event);
  };

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={handleClick}
      whileTap={disabled || prefersReducedMotion ? undefined : { scale: 0.965 }}
      style={prefersReducedMotion ? undefined : { x, y }}
      className={`relative overflow-hidden ${className}`}
      {...rest}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="click-ripple-el"
          style={{ left: r.x, top: r.y, width: r.size, height: r.size }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}
