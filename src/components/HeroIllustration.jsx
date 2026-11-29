import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Orb } from '@yogesharc/thinking-orbs';

const ORB_SIZE = 480;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const HOVER_RADIUS = 135;
const SHOCKWAVE_MS = 850;
const SHOCKWAVE_SPEED = 360;

/** Sculptural irregular 3D harmonic form so the orb silhouette shifts organically as it spins. */
const IRREGULAR_ORB_SHAPE = {
  scale: 1.08,
  points(count) {
    return Array.from({ length: count }, (_, i) => {
      const ny = 1 - (2 * (i + 0.5)) / count;
      const nr = Math.sqrt(Math.max(0, 1 - ny * ny));
      const th = i * GOLDEN;
      const nx = nr * Math.cos(th);
      const nz = nr * Math.sin(th);

      const waveA = Math.sin(nx * 2.8 + ny * 1.9 + nz * 1.3);
      const waveB = Math.cos(nz * 3.4 - nx * 2.1) * Math.sin(ny * 2.7 + 0.6);
      const ridge = Math.sin((nx - nz) * 3.2) * 0.14;
      const radial = Math.max(0.42, Math.min(1.0, 0.72 + 0.18 * waveA + 0.14 * waveB + ridge));

      return [nx * radial, ny * 0.92 * radial, nz * 0.88 * radial];
    });
  },
};

/** Creates an isolated pointer state + SVG renderer for per-dot repulsion, swirl, and click waves. */
const createInteractiveOrbController = () => {
  const state = {
    active: false,
    targetX: ORB_SIZE / 2,
    targetY: ORB_SIZE / 2,
    smoothX: ORB_SIZE / 2,
    smoothY: ORB_SIZE / 2,
    strength: 0,
    pulseAt: -1,
    pulseX: ORB_SIZE / 2,
    pulseY: ORB_SIZE / 2,
  };

  const render = {
    mount: ({ make, pts }) => {
      const els = pts.map(() => make('circle'));
      const hidden = new Uint8Array(pts.length);

      let waveRadius = 0;
      let waveFade = 0;
      let pulseOriginX = ORB_SIZE / 2;
      let pulseOriginY = ORB_SIZE / 2;

      return {
        dot(i, x, y, r, a) {
          const { smoothX, smoothY, strength } = state;

          let drawX = x;
          let drawY = y;
          let drawR = r;
          let drawA = a;

          if (strength > 0.005) {
            const dx = drawX - smoothX;
            const dy = drawY - smoothY;
            const dist = Math.hypot(dx, dy);

            if (dist < HOVER_RADIUS) {
              const falloff = (1 - dist / HOVER_RADIUS) ** 2 * strength;
              if (dist > 0.5) {
                const nx = dx / dist;
                const ny = dy / dist;
                drawX += nx * 32 * falloff - ny * 16 * falloff;
                drawY += ny * 32 * falloff + nx * 16 * falloff;
              }
              drawR *= 1 + 0.9 * falloff;
              drawA += (1 - drawA) * 0.72 * falloff;
            }
          }

          if (waveFade > 0.005) {
            const wdx = drawX - pulseOriginX;
            const wdy = drawY - pulseOriginY;
            const wdist = Math.hypot(wdx, wdy);
            const ring = Math.exp(-(((wdist - waveRadius) / 36) ** 2)) * waveFade;

            if (ring > 0.01) {
              if (wdist > 0.5) {
                drawX += (wdx / wdist) * 20 * ring;
                drawY += (wdy / wdist) * 20 * ring;
              }
              drawR *= 1 + 0.9 * ring;
              drawA += (1 - drawA) * 0.85 * ring;
            }
          }

          const el = els[i];
          const clampedA = Math.max(0, Math.min(1, drawA));
          const o = clampedA.toFixed(2);
          if (o === '0.00' && hidden[i]) return;
          hidden[i] = +(o === '0.00');

          el.setAttribute('cx', drawX.toFixed(2));
          el.setAttribute('cy', drawY.toFixed(2));
          el.setAttribute('r', Math.max(0.45, drawR).toFixed(2));
          el.setAttribute('fill-opacity', o);
        },

        frame() {
          state.smoothX += (state.targetX - state.smoothX) * 0.16;
          state.smoothY += (state.targetY - state.smoothY) * 0.16;
          state.strength += ((state.active ? 1 : 0) - state.strength) * 0.12;

          if (state.pulseAt >= 0) {
            const progress = (performance.now() - state.pulseAt) / SHOCKWAVE_MS;
            if (progress >= 1) {
              state.pulseAt = -1;
              waveFade = 0;
            } else {
              pulseOriginX = state.pulseX;
              pulseOriginY = state.pulseY;
              waveRadius = (1 - (1 - progress) ** 2) * SHOCKWAVE_SPEED;
              waveFade = (1 - progress) ** 1.6;
            }
          } else {
            waveFade = 0;
          }
        },
      };
    },
  };

  return {
    setPointer(x, y) {
      state.targetX = x;
      state.targetY = y;
    },
    setActive(active) {
      state.active = active;
    },
    triggerPulse(x, y) {
      state.pulseAt = performance.now();
      state.pulseX = x;
      state.pulseY = y;
    },
    render,
  };
};

const GlowingOrbs = ({ isLightMode }) => {
  return (
    <>
      {isLightMode && (
        <div className="absolute inset-0 pointer-events-none z-0 bg-[radial-gradient(circle_at_center,_var(--surf2)_0%,_transparent_75%)] opacity-80" />
      )}

      <div className="absolute inset-0 pointer-events-none z-0">
        <motion.div
          className="absolute w-[380px] h-[380px] rounded-full blur-[110px] transition-colors duration-700 bg-[var(--acc)]/25"
          animate={{
            x: [0, 60, -30, 0],
            y: [0, -50, 40, 0],
            scale: [1, 1.08, 0.95, 1]
          }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          style={{ top: '5%', left: '8%', willChange: 'transform' }}
        />
        <motion.div
          className="absolute w-[340px] h-[340px] rounded-full blur-[100px] transition-colors duration-700 bg-[var(--acc2)]/20"
          animate={{
            x: [0, -60, 50, 0],
            y: [0, 40, -35, 0],
            scale: [1, 0.9, 1.1, 1]
          }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
          style={{ bottom: '5%', right: '5%', willChange: 'transform' }}
        />
      </div>
    </>
  );
};

const HeroIllustration = () => {
  const containerRef = useRef(null);
  const orbStageRef = useRef(null);
  const interactive = useMemo(() => createInteractiveOrbController(), []);

  const [isVisible, setIsVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50 });
  const [isLightMode, setIsLightMode] = useState(
    () => typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light'
  );

  // Smooth 3D pointer tilt springs
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  const springConfig = { stiffness: 180, damping: 20, mass: 0.6 };
  const smoothTiltX = useSpring(normX, springConfig);
  const smoothTiltY = useSpring(normY, springConfig);
  const rotateY = useTransform(smoothTiltX, [-1, 1], [-12, 12]);
  const rotateX = useTransform(smoothTiltY, [-1, 1], [12, -12]);

  useEffect(() => {
    const checkTheme = () => {
      setIsLightMode(document.documentElement.getAttribute('data-theme') === 'light');
    };
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const updatePointerCoords = useCallback((clientX, clientY) => {
    const stage = orbStageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;

    const svgX = relX * ORB_SIZE;
    const svgY = relY * ORB_SIZE;

    interactive.setPointer(svgX, svgY);

    normX.set(Math.max(-1, Math.min(1, (relX - 0.5) * 2)));
    normY.set(Math.max(-1, Math.min(1, (relY - 0.5) * 2)));
    setGlowPos({ x: relX * 100, y: relY * 100 });

    return { svgX, svgY };
  }, [interactive, normX, normY]);

  const handlePointerEnter = useCallback((e) => {
    interactive.setActive(true);
    setIsHovered(true);
    updatePointerCoords(e.clientX, e.clientY);
  }, [interactive, updatePointerCoords]);

  const handlePointerMove = useCallback((e) => {
    interactive.setActive(true);
    updatePointerCoords(e.clientX, e.clientY);
  }, [interactive, updatePointerCoords]);

  const handlePointerLeave = useCallback(() => {
    interactive.setActive(false);
    setIsHovered(false);
    normX.set(0);
    normY.set(0);
  }, [interactive, normX, normY]);

  const handlePointerDown = useCallback((e) => {
    const coords = updatePointerCoords(e.clientX, e.clientY);
    interactive.triggerPulse(
      coords ? coords.svgX : ORB_SIZE / 2,
      coords ? coords.svgY : ORB_SIZE / 2
    );
  }, [interactive, updatePointerCoords]);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-square flex items-center justify-center max-w-[540px] mx-auto pointer-events-none"
      style={{ perspective: 900 }}
    >
      <GlowingOrbs isLightMode={isLightMode} />

      <motion.div
        ref={orbStageRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative z-10 flex items-center justify-center pointer-events-auto cursor-pointer select-none touch-pan-y drop-shadow-[0_0_28px_color-mix(in_srgb,var(--acc)_35%,transparent)]"
      >
        {/* Pointer-following soft ambient glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300"
          style={{
            opacity: isHovered ? 0.7 : 0,
            background: `radial-gradient(circle 160px at ${glowPos.x}% ${glowPos.y}%, color-mix(in srgb, var(--acc) 22%, transparent), color-mix(in srgb, var(--pt) 10%, transparent) 45%, transparent 75%)`,
          }}
        />

        <Orb
          state="working"
          variant="gyro"
          shape={IRREGULAR_ORB_SHAPE}
          render={interactive.render}
          density={1.25}
          dotSize={0.7}
          size={ORB_SIZE}
          paused={!isVisible}
          className="text-[var(--acc)] max-w-full h-auto overflow-visible"
          label="Interactive Sculpted AI Gyro Orb"
        />
      </motion.div>
    </div>
  );
};

export default HeroIllustration;
