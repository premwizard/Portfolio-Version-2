import React, { useCallback, useEffect, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { isLowPowerDevice } from '../utils/device';

/**
 * WelcomeReveal3D
 * A dependency-free 3D particle intro (canvas + manual perspective projection).
 *  1. loading  – particles fly in from deep space and assemble into a planet + orbit rings
 *  2. ready    – the planet spins, tilts toward the pointer, and swells under the cursor
 *  3. revealing – on tap the planet bursts, the camera warps through it, and an iris
 *                 opens from the tap point to reveal the site underneath
 */

const TAU = Math.PI * 2;
const LOAD_MS = 1500;
const REVEAL_MS = 1350;
const CAM_DIST = 3.6;
const FOV = 1;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function readCssRgb(varName, fallback) {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  if (!raw) return fallback;
  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const num = parseInt(full, 16);
    if (!Number.isNaN(num)) return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  const m = raw.match(/\d+/g);
  return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : fallback;
}

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInCubic = (t) => t * t * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Seeded RNG so the scene looks the same on every load. */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildScene(count) {
  const rand = mulberry32(7);
  const pts = [];
  const randomDir = () => {
    const u = rand() * 2 - 1;
    const th = rand() * TAU;
    const s = Math.sqrt(1 - u * u);
    return [s * Math.cos(th), u, s * Math.sin(th)];
  };
  const push = (x, y, z, group, colorKey, size) => {
    const d = randomDir();
    const far = 5 + rand() * 6;
    pts.push({
      tx: x, ty: y, tz: z, // target (assembled) position
      sx: d[0] * far, sy: d[1] * far, sz: d[2] * far, // start (scattered) position
      group,
      colorKey,
      size,
      delay: rand() * 0.45,
      speed: 0.6 + rand() * 1.4,
      tw: rand() * TAU,
      lx: NaN,
      ly: NaN,
    });
  };

  // Planet shell — Fibonacci sphere for even distribution
  const shell = Math.round(count * 0.84);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < shell; i++) {
    const y = 1 - (i / (shell - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const h = rand();
    push(Math.cos(th) * r, y, Math.sin(th) * r, 0, h < 0.55 ? 'acc' : h < 0.85 ? 'pt' : 'acc2', 1);
  }

  // Inner core — counter-rotating smaller sphere
  const core = Math.round(count * 0.16);
  for (let i = 0; i < core; i++) {
    const d = randomDir();
    const r = 0.32 + rand() * 0.12;
    push(d[0] * r, d[1] * r, d[2] * r, 1, 'acc2', 1.2);
  }

  return pts;
}

/** Background starfield in a 3D box (x,y ∈ [-1,1] screen-ish, z depth). */
function buildStars(n) {
  const rand = mulberry32(99);
  return Array.from({ length: n }, () => ({
    x: rand() * 2 - 1,
    y: rand() * 2 - 1,
    z: rand(),
    key: rand() < 0.6 ? 'pt' : rand() < 0.5 ? 'acc' : 'acc2',
    lx: NaN,
    ly: NaN,
  }));
}

const ROLES = ['AI Product Engineer', 'Full Stack Developer', 'UI/UX Designer'];

export default function WelcomeReveal3D({ onComplete, onRevealStart }) {
  const reduced = prefersReducedMotion();
  const [phase, setPhase] = useState(reduced ? 'ready' : 'loading');
  const [percent, setPercent] = useState(reduced ? 100 : 0);

  const overlayRef = useRef(null);
  const canvasRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  const triggeredRef = useRef(false);
  const stateRef = useRef({
    phase: reduced ? 'ready' : 'loading',
    pointerX: 0,
    pointerY: 0,
    hasPointer: false,
    nx: 0,
    ny: 0,
    tapX: 0,
    tapY: 0,
    revealAt: -1,
  });
  const paletteRef = useRef({
    bg: [8, 5, 7],
    acc: [212, 150, 122],
    acc2: [227, 180, 150],
    pt: [184, 204, 216],
    isLight: false,
  });

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    stateRef.current.phase = phase;
    if (phase !== 'revealing') overlayRef.current?.focus({ preventScroll: true }); // so Esc / Enter work right away
  }, [phase]);

  // Lock page scroll while the intro is up
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Follow the site's light / dark theme
  useEffect(() => {
    const sync = () => {
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      paletteRef.current = {
        bg: readCssRgb('--bg', isLight ? [244, 247, 250] : [8, 5, 7]),
        acc: readCssRgb('--acc', isLight ? [61, 109, 126] : [212, 150, 122]),
        acc2: readCssRgb('--acc2', isLight ? [176, 120, 100] : [227, 180, 150]),
        pt: readCssRgb('--pt', isLight ? [110, 158, 176] : [184, 204, 216]),
        isLight,
      };
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  // 3D engine
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let unit = 1;
    let pts = [];
    let stars = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // planet radius ≈ 24% of the short side at rest
      unit = Math.min(width, height) * 0.24 * CAM_DIST;
      const full = Math.round(Math.min(2200, Math.max(1100, (width * height) / 900)));
      const count = isLowPowerDevice ? Math.round(full * 0.6) : full;
      if (pts.length !== count) pts = buildScene(count);
      const starCount = Math.round(Math.min(420, Math.max(160, (width * height) / 5000)));
      if (stars.length !== starCount) stars = buildStars(starCount);
    };
    resize();
    window.addEventListener('resize', resize);

    const start = performance.now();
    let last = start;
    let yaw = 0;
    let coreYaw = 0;
    let tiltX = 0;
    let tiltY = 0;
    let swell = 0;
    let lastPercent = -1;
    let raf = 0;
    let done = false;

    const frame = (now) => {
      const s = stateRef.current;
      const pal = paletteRef.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const loadT = reduced ? 1 : clamp01((now - start) / LOAD_MS);
      if (s.phase === 'loading') {
        const p = Math.round(easeOutCubic(loadT) * 100);
        if (p !== lastPercent) {
          lastPercent = p;
          setPercent(p);
        }
        if (loadT >= 1) {
          s.phase = 'ready';
          setPhase('ready');
        }
      }

      let revealT = 0;
      if (s.phase === 'revealing') {
        if (s.revealAt < 0) s.revealAt = now;
        revealT = clamp01((now - s.revealAt) / REVEAL_MS);
      }

      // Spin: fast while assembling, calm when ready, accelerating on reveal
      if (!reduced) {
        const spin = s.phase === 'loading' ? 0.25 + (1 - easeOutCubic(loadT)) * 3 : 0.22 + revealT * 2.5;
        yaw += dt * spin;
        coreYaw -= dt * (spin * 1.8 + 0.3);
      }
      tiltX += ((s.hasPointer ? s.ny * 0.55 : 0.18) - tiltX) * Math.min(1, dt * 5);
      tiltY += ((s.hasPointer ? s.nx * 0.8 : 0) - tiltY) * Math.min(1, dt * 5);
      swell += ((s.phase === 'ready' && s.hasPointer ? 1 : 0) - swell) * Math.min(1, dt * 6);

      const camDist = CAM_DIST - easeInOut(revealT) * 3.3;
      const burst = easeInCubic(revealT) * 9;
      const cx = width / 2;
      const cy = height / 2;
      const t = now / 1000;

      // Background + aura
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = rgba(pal.bg, 1);
      ctx.fillRect(0, 0, width, height);
      const aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.6);
      aura.addColorStop(0, rgba(pal.acc, pal.isLight ? 0.1 : 0.14));
      aura.addColorStop(0.4, rgba(pal.pt, 0.04));
      aura.addColorStop(1, rgba(pal.bg, 0));
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Iris: punch a soft hole from the tap point to reveal the page beneath
      if (revealT > 0.2) {
        const k = easeInOut(clamp01((revealT - 0.2) / 0.8));
        const maxR = Math.hypot(Math.max(s.tapX, width - s.tapX), Math.max(s.tapY, height - s.tapY));
        const r = k * maxR * 1.35 + 1;
        const hole = ctx.createRadialGradient(s.tapX, s.tapY, r * 0.55, s.tapX, s.tapY, r);
        hole.addColorStop(0, 'rgba(0,0,0,1)');
        hole.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = hole;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.globalCompositeOperation = pal.isLight ? 'source-over' : 'lighter';
      const fade = 1 - easeInCubic(clamp01((revealT - 0.45) / 0.55));

      // Starfield: slow drift toward the camera, hyperspace streaks on reveal
      const starK = Math.max(width, height) * 0.5;
      const starSpeed = reduced ? 0 : 0.035 + easeInCubic(revealT) * 2.6 + (1 - easeOutCubic(loadT)) * 0.4;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        st.z -= dt * starSpeed;
        if (st.z < 0.03) {
          st.z = 1;
          st.lx = NaN;
        }
        const par = (1 - st.z) * 40;
        const sx = cx + (st.x * starK) / st.z - tiltY * par;
        const sy = cy + (st.y * starK) / st.z - tiltX * par;
        const near = 1 - st.z;
        const alpha = (0.08 + near * 0.7) * fade;
        if (revealT > 0 && !Number.isNaN(st.lx)) {
          ctx.strokeStyle = rgba(pal[st.key], alpha);
          ctx.lineWidth = 0.5 + near * 1.6;
          ctx.beginPath();
          ctx.moveTo(st.lx, st.ly);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else if (sx > -4 && sx < width + 4 && sy > -4 && sy < height + 4) {
          ctx.fillStyle = rgba(pal[st.key], alpha);
          ctx.fillRect(sx, sy, 0.6 + near * 1.6, 0.6 + near * 1.6);
        }
        st.lx = sx;
        st.ly = sy;
      }

      // Holographic scan line sweeping the planet (object-space latitude)
      const scanY = reduced ? 2 : Math.sin(t * 0.9) * 1.05;

      const cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const ccy = Math.cos(coreYaw), scy = Math.sin(coreYaw);
      const ctx_ = Math.cos(tiltX), stx = Math.sin(tiltX);
      const cty = Math.cos(tiltY), sty = Math.sin(tiltY);
      const hoverR = Math.min(width, height) * 0.16;
      const scanBoost = s.phase === 'ready' ? 1 : 0.35;

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];

        // Assemble from scattered start → target
        const a = easeOutCubic(clamp01((loadT * 1.45 - p.delay) / 1));
        let x = p.sx + (p.tx - p.sx) * a;
        let y = p.sy + (p.ty - p.sy) * a;
        let z = p.sz + (p.tz - p.sz) * a;

        // Burst outward on reveal
        if (burst > 0) {
          const f = 1 + burst * p.speed;
          x *= f; y *= f; z *= f;
        }

        // Object rotation (core spins the other way)
        let rx, rz;
        if (p.group === 1) {
          rx = x * ccy - z * scy;
          rz = x * scy + z * ccy;
        } else {
          rx = x * cyw - z * syw;
          rz = x * syw + z * cyw;
        }
        // Pointer tilt
        let wx = rx * cty - rz * sty;
        let wz = rx * sty + rz * cty;
        let wy = y * ctx_ - wz * stx;
        wz = y * stx + wz * ctx_;

        let depth = wz + camDist;
        if (depth < 0.08) {
          p.lx = NaN;
          continue;
        }
        let scale = (FOV / depth) * unit;
        let px = cx + wx * scale;
        let py = cy + wy * scale;

        // Magnetic swell: front-facing shell points bulge toward the cursor
        if (swell > 0.01 && p.group === 0 && wz < 0) {
          const d = Math.hypot(px - s.pointerX, py - s.pointerY);
          if (d < hoverR) {
            const f = 1 + (1 - d / hoverR) ** 2 * 0.22 * swell;
            wx *= f; wy *= f; wz *= f;
            depth = wz + camDist;
            scale = (FOV / depth) * unit;
            px = cx + wx * scale;
            py = cy + wy * scale;
          }
        }

        const near = clamp01((CAM_DIST + 1.2 - depth) / 2.4); // 0 = back, 1 = front
        const twinkle = reduced ? 1 : 0.75 + 0.25 * Math.sin(t * 2.4 + p.tw);
        const scan = p.group === 0 ? Math.exp(-(((p.ty - scanY) / 0.05) ** 2)) * scanBoost : 0;
        const alpha = (0.12 + near * 0.78 + scan * 0.6) * twinkle * fade * (0.35 + a * 0.65);
        const size = Math.min(7, p.size * (0.5 + near * 1.3) * (scale / unit) * CAM_DIST * 0.9 * (1 + scan * 0.7));
        const color = pal[p.colorKey];

        if (revealT > 0 && !Number.isNaN(p.lx)) {
          // Warp streaks
          ctx.strokeStyle = rgba(color, alpha);
          ctx.lineWidth = Math.max(0.6, size * 0.9);
          ctx.beginPath();
          ctx.moveTo(p.lx, p.ly);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else {
          ctx.fillStyle = rgba(color, alpha);
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.4, size * 0.6), 0, TAU);
          ctx.fill();
        }
        p.lx = px;
        p.ly = py;
      }

      if (s.phase === 'revealing' && (revealT >= 1 || reduced)) {
        if (!done) {
          done = true;
          onCompleteRef.current?.();
        }
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  const triggerReveal = useCallback(
    (x, y) => {
      // allowed while loading too — impatient visitors shouldn't have to wait for 100%
      if (stateRef.current.phase === 'revealing' || triggeredRef.current) return;
      triggeredRef.current = true;
      Object.assign(stateRef.current, {
        tapX: x ?? window.innerWidth / 2,
        tapY: y ?? window.innerHeight / 2,
        revealAt: -1,
        phase: 'revealing',
      });
      onRevealStart?.();
      setPhase('revealing');
    },
    [onRevealStart]
  );

  // HUD: live clock + rotating role
  const coordsRef = useRef(null);
  const [clock, setClock] = useState(() => new Date());
  const [roleIdx, setRoleIdx] = useState(0);
  useEffect(() => {
    const a = setInterval(() => setClock(new Date()), 1000);
    const b = setInterval(() => setRoleIdx((i) => (i + 1) % ROLES.length), 2200);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  const handlePointerMove = useCallback((e) => {
    const s = stateRef.current;
    if (coordsRef.current) {
      coordsRef.current.textContent = `X ${String(Math.round(e.clientX)).padStart(4, '0')} · Y ${String(
        Math.round(e.clientY)
      ).padStart(4, '0')}`;
    }
    s.pointerX = e.clientX;
    s.pointerY = e.clientY;
    s.hasPointer = true;
    s.nx = (e.clientX / window.innerWidth - 0.5) * 2;
    s.ny = (e.clientY / window.innerHeight - 0.5) * 2;
  }, []);

  const handlePointerLeave = useCallback(() => {
    stateRef.current.hasPointer = false;
  }, []);

  // Skip: jump straight to the site without the reveal animation
  const skipIntro = useCallback(() => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    onRevealStart?.();
    onCompleteRef.current?.();
  }, [onRevealStart]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        skipIntro();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerReveal();
      }
    },
    [triggerReveal, skipIntro]
  );

  const isReady = phase === 'ready';
  const isRevealing = phase === 'revealing';
  const word = 'ENTER';

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={isReady ? 'Tap anywhere to enter' : 'Loading'}
      tabIndex={0}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={(e) => triggerReveal(e.clientX, e.clientY)}
      onKeyDown={handleKeyDown}
      className={`fixed inset-0 z-[220] overflow-hidden select-none outline-none ${
        isRevealing ? 'cursor-default' : 'cursor-pointer'
      } ${isRevealing ? 'pointer-events-none' : ''}`}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* HUD frame */}
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 font-mono text-[10px] uppercase tracking-[0.3em]"
        style={{ color: 'var(--txm)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: isRevealing ? 0 : 1 }}
        transition={{ duration: isRevealing ? 0.35 : 1, delay: isRevealing ? 0 : 0.3 }}
      >
        {[
          'left-4 top-4 border-l border-t sm:left-6 sm:top-6',
          'right-4 top-4 border-r border-t sm:right-6 sm:top-6',
          'left-4 bottom-4 border-l border-b sm:left-6 sm:bottom-6',
          'right-4 bottom-4 border-r border-b sm:right-6 sm:bottom-6',
        ].map((cls) => (
          <span
            key={cls}
            className={`absolute h-6 w-6 ${cls}`}
            style={{ borderColor: 'color-mix(in srgb, var(--acc) 55%, transparent)' }}
          />
        ))}

        <div className="absolute left-9 top-8 sm:left-12 sm:top-10">
          <div className="font-semibold" style={{ color: 'var(--acc)' }}>
            Prem M
          </div>
          <div className="mt-1">Portfolio · {clock.getFullYear()}</div>
        </div>

        <div className="absolute right-9 top-8 text-right sm:right-12 sm:top-10">
          <div className="flex items-center justify-end gap-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: 'var(--acc)' }} />
            {phase === 'loading' ? 'Booting' : 'Online'}
          </div>
          <div className="mt-1 tabular-nums">
            {clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        </div>

        <div className="absolute bottom-8 left-9 h-4 overflow-hidden sm:bottom-10 sm:left-12">
          <AnimatePresence mode="wait">
            <m.div
              key={roleIdx}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.35 }}
              style={{ color: 'var(--acc2)' }}
            >
              {ROLES[roleIdx]}
            </m.div>
          </AnimatePresence>
        </div>

        <div ref={coordsRef} className="absolute bottom-8 right-9 hidden tabular-nums sm:bottom-10 sm:right-12 sm:block">
          X 0000 · Y 0000
        </div>
      </m.div>

      {/* HUD text below the planet */}
      <div
        className="pointer-events-none absolute inset-x-0 flex flex-col items-center gap-3"
        style={{ top: 'calc(50% + min(34vw, 34vh))', perspective: 600 }}
      >
        <AnimatePresence mode="wait">
          {phase === 'loading' && (
            <m.span
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -6 }}
              className="font-mono text-xs tracking-[0.4em]"
              style={{ color: 'var(--txm)' }}
            >
              {String(percent).padStart(3, '0')}%
            </m.span>
          )}

          {isReady && (
            <m.div key="ready" className="flex flex-col items-center gap-2" exit={{ opacity: 0 }}>
              <div className="flex" style={{ transformStyle: 'preserve-3d' }}>
                {word.split('').map((ch, i) => (
                  <m.span
                    key={i}
                    initial={{ rotateX: -90, opacity: 0, y: 10 }}
                    animate={{ rotateX: 0, opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block text-sm font-semibold tracking-[0.55em]"
                    style={{
                      color: 'var(--acc)',
                      textShadow: '0 0 18px color-mix(in srgb, var(--acc) 55%, transparent)',
                      transformOrigin: '50% 100%',
                    }}
                  >
                    {ch}
                  </m.span>
                ))}
              </div>
              <m.span
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.35, 0.8, 0.35] }}
                transition={{ delay: 0.5, duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="text-[10px] uppercase tracking-[0.35em]"
                style={{ color: 'var(--txm)' }}
              >
                Tap anywhere
              </m.span>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {!isRevealing && (
        <m.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          onClick={(e) => {
            e.stopPropagation();
            skipIntro();
          }}
          className="absolute bottom-7 left-1/2 -translate-x-1/2 rounded-full border px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.3em] transition-colors hover:text-[var(--acc)] sm:bottom-9"
          style={{
            color: 'var(--txm)',
            borderColor: 'color-mix(in srgb, var(--acc) 30%, transparent)',
            background: 'color-mix(in srgb, var(--bg) 60%, transparent)',
          }}
        >
          Skip intro · Esc
        </m.button>
      )}
    </div>
  );
}
