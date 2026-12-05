import React, { useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { m, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

/**
 * 3D theme switch.
 *  · recessed glass track with stars (dark) or sun rays (light)
 *  · a sphere knob that slides across and flips like a coin: sun face ↔ moon face
 *  · tilts toward the pointer on hover
 *  · the new theme spreads out from the switch as a circle (View Transitions API,
 *    with a plain instant switch where unsupported or with reduced motion)
 */

const TRACK_W = 64;
const TRACK_H = 32;
const KNOB = 26;
const PAD = (TRACK_H - KNOB) / 2;

const STARS = [
  { x: 10, y: 9, s: 2, d: 0 },
  { x: 18, y: 20, s: 1.5, d: 0.6 },
  { x: 27, y: 11, s: 1.2, d: 1.2 },
  { x: 14, y: 15, s: 1, d: 1.8 },
];

const CRATERS = [
  { x: 7, y: 7, s: 6 },
  { x: 15, y: 13, s: 4 },
  { x: 9, y: 16, s: 3 },
];

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const btnRef = useRef(null);

  // pointer tilt
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 260, damping: 18 };
  const rotY = useSpring(useTransform(px, [-1, 1], [-18, 18]), spring);
  const rotX = useSpring(useTransform(py, [-1, 1], [16, -16]), spring);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width - 0.5) * 2);
    py.set(((e.clientY - r.top) / r.height - 0.5) * 2);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  const handleToggle = useCallback(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce || !btnRef.current) {
      toggleTheme();
      return;
    }
    const r = btnRef.current.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const transition = document.startViewTransition(() => {
      flushSync(() => toggleTheme());
    });
    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
  }, [toggleTheme]);

  return (
    <div style={{ perspective: 420 }} className="shrink-0">
      <m.button
        ref={btnRef}
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        title={isDark ? 'Light mode' : 'Dark mode'}
        onClick={handleToggle}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        whileTap={{ scale: 0.94 }}
        className="relative block cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--acc)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
        style={{
          width: TRACK_W,
          height: TRACK_H,
          rotateX: rotX,
          rotateY: rotY,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Track: recessed glass capsule */}
        <span
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-full transition-[background,box-shadow] duration-500"
          style={{
            background: isDark
              ? 'linear-gradient(160deg, color-mix(in srgb, var(--bg) 70%, #000) 0%, var(--surf) 100%)'
              : 'linear-gradient(160deg, color-mix(in srgb, var(--acc2) 30%, #fff) 0%, color-mix(in srgb, var(--acc) 22%, #fff) 100%)',
            boxShadow: isDark
              ? 'inset 0 2px 6px rgba(0,0,0,0.75), inset 0 -1px 0 color-mix(in srgb, var(--acc) 25%, transparent), 0 0 0 1px var(--border2), 0 6px 18px -6px color-mix(in srgb, var(--acc) 45%, transparent)'
              : 'inset 0 2px 5px rgba(0,0,0,0.18), inset 0 -1px 0 rgba(255,255,255,0.9), 0 0 0 1px var(--border2), 0 6px 16px -6px color-mix(in srgb, var(--acc) 40%, transparent)',
          }}
        >
          {/* stars (dark) */}
          {STARS.map((s, i) => (
            <m.span
              key={i}
              className="absolute rounded-full"
              style={{
                left: s.x - 2, // left half: the moon knob sits on the right in dark mode
                top: s.y - 2,
                width: s.s,
                height: s.s,
                background: i % 2 ? 'var(--pt)' : '#fff',
                boxShadow: '0 0 4px rgba(255,255,255,0.8)',
              }}
              initial={false}
              animate={
                isDark
                  ? { opacity: [0.3, 1, 0.3], scale: 1, y: 0 }
                  : { opacity: 0, scale: 0.3, y: 6 }
              }
              transition={
                isDark
                  ? { opacity: { duration: 2.2, repeat: Infinity, delay: s.d }, default: { duration: 0.4 } }
                  : { duration: 0.3 }
              }
            />
          ))}

          {/* sun rays glow (light) */}
          <m.span
            className="absolute rounded-full"
            style={{
              left: PAD - 6,
              top: PAD - 6,
              width: KNOB + 12,
              height: KNOB + 12,
              background:
                'radial-gradient(circle, color-mix(in srgb, var(--acc2) 55%, transparent) 0%, transparent 70%)',
            }}
            initial={false}
            animate={isDark ? { opacity: 0, scale: 0.6 } : { opacity: 1, scale: [1, 1.15, 1] }}
            transition={isDark ? { duration: 0.3 } : { scale: { duration: 3, repeat: Infinity }, opacity: { duration: 0.4 } }}
          />
        </span>

        {/* Knob: a coin with a sun face and a moon face */}
        <m.span
          aria-hidden="true"
          className="absolute"
          style={{ top: PAD, left: PAD, width: KNOB, height: KNOB, transformStyle: 'preserve-3d' }}
          initial={false}
          animate={{ x: isDark ? TRACK_W - KNOB - PAD * 2 : 0, rotateY: isDark ? 180 : 0, z: 6 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.8 }}
        >
          {/* soft contact shadow */}
          <span
            className="absolute inset-0 rounded-full"
            style={{ transform: 'translateZ(-6px) translateY(3px) scale(0.92)', background: 'rgba(0,0,0,0.35)', filter: 'blur(3px)' }}
          />

          {/* Sun face */}
          <span
            className="absolute inset-0 rounded-full"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              background:
                'radial-gradient(circle at 32% 28%, #fffaf2 0%, color-mix(in srgb, var(--acc2) 70%, #ffd38a) 45%, color-mix(in srgb, var(--acc) 85%, #b4542a) 100%)',
              boxShadow:
                'inset -2px -3px 5px rgba(120,50,20,0.35), inset 2px 2px 4px rgba(255,255,255,0.7), 0 0 12px color-mix(in srgb, var(--acc2) 70%, transparent)',
            }}
          />

          {/* Moon face (pre-rotated so it shows after the 180° flip) */}
          <span
            className="absolute inset-0 overflow-hidden rounded-full"
            style={{
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              background:
                'radial-gradient(circle at 34% 30%, #fbf8f4 0%, color-mix(in srgb, var(--pt) 75%, #fff) 50%, color-mix(in srgb, var(--pt) 70%, #3a4652) 100%)',
              boxShadow:
                'inset -3px -3px 6px rgba(20,28,36,0.45), inset 2px 2px 4px rgba(255,255,255,0.75), 0 0 12px color-mix(in srgb, var(--pt) 55%, transparent)',
            }}
          >
            {CRATERS.map((c, i) => (
              <span
                key={i}
                className="absolute rounded-full"
                style={{
                  left: c.x,
                  top: c.y,
                  width: c.s,
                  height: c.s,
                  background: 'color-mix(in srgb, var(--pt) 55%, #4a5560)',
                  boxShadow: 'inset 1px 1px 1.5px rgba(0,0,0,0.35), 0.5px 0.5px 0 rgba(255,255,255,0.5)',
                  opacity: 0.55,
                }}
              />
            ))}
          </span>
        </m.span>
      </m.button>
    </div>
  );
};

export default ThemeToggle;
