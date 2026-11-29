import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

const LOADER_DURATION_MS = 780;
const REVEAL_DURATION_MS = 860;
const RING_RADIUS = 72;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const BURST_SPARKS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2 === 0 ? 0.07 : -0.05);
  const distance = 150 + ((i * 53) % 170);
  const length = 16 + ((i * 19) % 26);
  return {
    id: i,
    angleDeg: (angle * 180) / Math.PI,
    tx: Math.cos(angle) * distance,
    ty: Math.sin(angle) * distance,
    length,
    delay: (i % 3) * 0.025,
  };
});

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export default function WelcomeRevealScreen({ onComplete }) {
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? 'ready' : 'loading'));
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0));
  const [tapOrigin, setTapOrigin] = useState({ x: 0, y: 0 });
  const [cursorSpot, setCursorSpot] = useState({ x: 50, y: 50 });

  const overlayRef = useRef(null);
  const tapOriginRef = useRef({ x: 0, y: 0 });
  const hasTriggeredRef = useRef(false);

  // Magnetic 3D parallax springs for the central kinetic core
  const pointerNormX = useMotionValue(0);
  const pointerNormY = useMotionValue(0);
  const springCfg = { stiffness: 170, damping: 18, mass: 0.55 };
  const smoothX = useSpring(pointerNormX, springCfg);
  const smoothY = useSpring(pointerNormY, springCfg);
  const coreRotateY = useTransform(smoothX, [-1, 1], [-14, 14]);
  const coreRotateX = useTransform(smoothY, [-1, 1], [14, -14]);
  const coreShiftX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const coreShiftY = useTransform(smoothY, [-1, 1], [-18, 18]);

  // Lock page scroll while overlay is active
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Quick energy charge loader -> seamlessly unlocks the interactive portal
  useEffect(() => {
    if (phase !== 'loading') return undefined;

    let rafId = 0;
    const start = performance.now();

    const step = (now) => {
      const raw = Math.min(1, (now - start) / LOADER_DURATION_MS);
      const eased = 1 - (1 - raw) ** 3;
      setProgress(eased);

      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setPhase('ready');
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  // Focus overlay for keyboard accessibility once interactive
  useEffect(() => {
    if (phase === 'ready') {
      overlayRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  // Expanding radial iris portal from exact tap coordinates
  useEffect(() => {
    if (phase !== 'revealing') return undefined;

    const overlay = overlayRef.current;
    if (!overlay || prefersReducedMotion()) {
      onComplete?.();
      return undefined;
    }

    const { x, y } = tapOriginRef.current;
    const maxRadius =
      Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      ) + 100;

    let rafId = 0;
    const start = performance.now();

    const animatePortal = (now) => {
      const t = Math.min(1, (now - start) / REVEAL_DURATION_MS);
      // Slight 90ms micro-anticipation before explosive easeOutExpo expansion
      const normalized = Math.max(0, (t - 0.08) / 0.92);
      const eased = normalized === 0 ? 0 : 1 - Math.pow(2, -10 * normalized);
      const radius = eased * maxRadius;
      const inner = Math.max(0, radius - 18);
      const outer = radius + 64;

      const mask = `radial-gradient(circle at ${x}px ${y}px, transparent ${inner.toFixed(1)}px, rgba(0,0,0,0.88) ${(radius + 16).toFixed(1)}px, black ${outer.toFixed(1)}px)`;
      overlay.style.maskImage = mask;
      overlay.style.webkitMaskImage = mask;
      overlay.style.opacity = t > 0.8 ? String(1 - (t - 0.8) / 0.2) : '1';

      if (t < 1) {
        rafId = requestAnimationFrame(animatePortal);
      } else {
        onComplete?.();
      }
    };

    rafId = requestAnimationFrame(animatePortal);
    return () => cancelAnimationFrame(rafId);
  }, [phase, onComplete]);

  const triggerReveal = useCallback(
    (clientX, clientY) => {
      if (phase !== 'ready' || hasTriggeredRef.current) return;
      hasTriggeredRef.current = true;
      const x = typeof clientX === 'number' ? clientX : window.innerWidth / 2;
      const y = typeof clientY === 'number' ? clientY : window.innerHeight / 2;
      tapOriginRef.current = { x, y };
      setTapOrigin({ x, y });
      setPhase('revealing');
    },
    [phase]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!window.innerWidth || !window.innerHeight) return;
      const rx = e.clientX / window.innerWidth;
      const ry = e.clientY / window.innerHeight;
      setCursorSpot({ x: rx * 100, y: ry * 100 });
      pointerNormX.set(Math.max(-1, Math.min(1, (rx - 0.5) * 2)));
      pointerNormY.set(Math.max(-1, Math.min(1, (ry - 0.5) * 2)));
    },
    [pointerNormX, pointerNormY]
  );

  const handlePointerLeave = useCallback(() => {
    pointerNormX.set(0);
    pointerNormY.set(0);
  }, [pointerNormX, pointerNormY]);

  const handleClick = useCallback(
    (e) => {
      triggerReveal(e.clientX, e.clientY);
    },
    [triggerReveal]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerReveal(window.innerWidth / 2, window.innerHeight / 2);
      }
    },
    [triggerReveal]
  );

  const isReady = phase === 'ready';
  const isRevealing = phase === 'revealing';
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <>
      <div
        ref={overlayRef}
        role="dialog"
        aria-modal="true"
        aria-label={isReady ? 'Tap anywhere to reveal' : 'Loading animation'}
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={`fixed inset-0 z-[220] flex items-center justify-center overflow-hidden select-none outline-none ${
          isReady ? 'cursor-pointer' : 'cursor-default'
        } ${isRevealing ? 'pointer-events-none' : ''}`}
        style={{ backgroundColor: 'var(--bg)', perspective: 1000 }}
      >
        {/* Ambient radial depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 50% 50%, color-mix(in srgb, var(--acc) 14%, transparent), transparent 72%)',
          }}
        />

        {/* Cursor-tracking interactive aura */}
        {isReady && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              background: `radial-gradient(360px circle at ${cursorSpot.x}% ${cursorSpot.y}%, color-mix(in srgb, var(--acc) 20%, transparent), color-mix(in srgb, var(--pt) 8%, transparent) 45%, transparent 72%)`,
            }}
          />
        )}

        {/* Magnetic 3D Kinetic Aperture Core */}
        <motion.div
          className="relative z-10 flex items-center justify-center"
          style={{
            x: coreShiftX,
            y: coreShiftY,
            rotateX: coreRotateX,
            rotateY: coreRotateY,
            transformStyle: 'preserve-3d',
          }}
          animate={
            isRevealing
              ? { scale: [1, 0.82, 2.9], opacity: [1, 1, 0] }
              : isReady
                ? { scale: 1, opacity: 1 }
                : { scale: 0.94, opacity: 0.95 }
          }
          transition={
            isRevealing
              ? { duration: 0.58, times: [0, 0.16, 1], ease: [0.16, 1, 0.3, 1] }
              : { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
          }
        >
          {/* Expanding pulse ripples when ready */}
          {isReady && (
            <>
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute h-48 w-48 rounded-full border"
                style={{ borderColor: 'color-mix(in srgb, var(--acc) 40%, transparent)' }}
                animate={{ scale: [0.9, 1.85], opacity: [0.65, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
              />
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute h-48 w-48 rounded-full border"
                style={{ borderColor: 'color-mix(in srgb, var(--pt) 35%, transparent)' }}
                animate={{ scale: [0.9, 1.85], opacity: [0.55, 0] }}
                transition={{ duration: 2.2, delay: 1.1, repeat: Infinity, ease: 'easeOut' }}
              />
            </>
          )}

          {/* Counter-rotating geometric SVG orbital aperture */}
          <svg
            width="240"
            height="240"
            viewBox="-120 -120 240 240"
            className="overflow-visible"
            aria-hidden="true"
          >
            {/* Outer segmented rotating ring */}
            <motion.g
              animate={{ rotate: isRevealing ? 180 : 360 }}
              transition={
                isRevealing
                  ? { duration: 0.6, ease: 'easeOut' }
                  : { duration: 18, repeat: Infinity, ease: 'linear' }
              }
            >
              <circle
                r="96"
                fill="none"
                stroke="var(--pt)"
                strokeOpacity="0.28"
                strokeWidth="1"
                strokeDasharray="18 12 4 12"
              />
              <circle cx="96" cy="0" r="2.2" fill="var(--acc)" />
              <circle cx="-96" cy="0" r="2.2" fill="var(--pt)" />
            </motion.g>

            {/* Charge progress / locked halo ring */}
            <circle
              r={RING_RADIUS}
              fill="none"
              stroke="var(--border)"
              strokeWidth="1.5"
            />
            <circle
              r={RING_RADIUS}
              fill="none"
              stroke="var(--acc)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90)"
              style={{
                filter: 'drop-shadow(0 0 8px var(--acc))',
                transition: 'stroke-dashoffset 60ms linear',
              }}
            />

            {/* Counter-rotating inner diamond/petal wireframe */}
            <motion.g
              animate={{
                rotate: isRevealing ? -220 : -360,
                scale: isReady ? [1, 1.05, 1] : 0.92,
              }}
              transition={
                isRevealing
                  ? { duration: 0.55, ease: 'easeOut' }
                  : {
                      rotate: { duration: 12, repeat: Infinity, ease: 'linear' },
                      scale: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                    }
              }
            >
              <rect
                x="-36"
                y="-36"
                width="72"
                height="72"
                rx="18"
                fill="none"
                stroke="var(--acc2)"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              <rect
                x="-36"
                y="-36"
                width="72"
                height="72"
                rx="18"
                transform="rotate(45)"
                fill="none"
                stroke="var(--pt)"
                strokeOpacity="0.4"
                strokeWidth="1"
              />
            </motion.g>
          </svg>

          {/* Center tactile cue (no bio/name clutter) */}
          <motion.div
            className="pointer-events-none absolute flex flex-col items-center justify-center"
            animate={
              isReady
                ? { scale: [1, 1.06, 1], opacity: 1 }
                : { scale: 0.85, opacity: 0.45 }
            }
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.35em]"
              style={{
                color: isReady ? 'var(--acc)' : 'var(--txm)',
                textShadow: isReady
                  ? '0 0 14px color-mix(in srgb, var(--acc) 60%, transparent)'
                  : 'none',
              }}
            >
              {isReady ? 'Tap' : '•••'}
            </span>
          </motion.div>
        </motion.div>
      </div>

      {/* Explosive shockwave rings & radial sparks bursting from exact tap coordinates */}
      {isRevealing && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[225] pointer-events-none overflow-hidden"
        >
          {/* Primary portal edge shockwave */}
          <motion.div
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: tapOrigin.x,
              top: tapOrigin.y,
              border: '2px solid var(--acc)',
              boxShadow:
                '0 0 42px color-mix(in srgb, var(--acc) 75%, transparent), inset 0 0 28px color-mix(in srgb, var(--pt) 55%, transparent)',
            }}
            initial={{ width: 16, height: 16, opacity: 0.95 }}
            animate={{ width: '260vmax', height: '260vmax', opacity: 0 }}
            transition={{ duration: 0.82, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Secondary echo wave */}
          <motion.div
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: tapOrigin.x,
              top: tapOrigin.y,
              border: '1.5px solid var(--pt)',
              boxShadow: '0 0 24px color-mix(in srgb, var(--pt) 55%, transparent)',
            }}
            initial={{ width: 8, height: 8, opacity: 0.8 }}
            animate={{ width: '210vmax', height: '210vmax', opacity: 0 }}
            transition={{ duration: 0.72, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Radial kinetic light streaks */}
          {BURST_SPARKS.map((spark) => (
            <motion.span
              key={spark.id}
              className="absolute rounded-full"
              style={{
                left: tapOrigin.x,
                top: tapOrigin.y,
                width: spark.length,
                height: 2,
                rotate: spark.angleDeg,
                background: 'linear-gradient(90deg, transparent, var(--acc), var(--pt))',
                boxShadow: '0 0 8px var(--acc)',
              }}
              initial={{ x: 0, y: 0, opacity: 0.95, scaleX: 0.4 }}
              animate={{
                x: spark.tx,
                y: spark.ty,
                opacity: 0,
                scaleX: 1.4,
              }}
              transition={{
                duration: 0.56,
                delay: spark.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
