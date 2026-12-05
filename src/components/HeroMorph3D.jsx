import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { SceneActiveContext } from '../context/SceneContext';
import { isLowPowerDevice } from '../utils/device';

/**
 * HeroMorph3D
 * An interactive 3D particle sculpture that morphs between abstract forms.
 *  · move the cursor through it — particles scatter away and spring back
 *  · click — it bursts and re-forms as the next shape
 *  · drag — spin it freely
 * Pure canvas 2D + manual perspective projection, theme-aware.
 */

const TAU = Math.PI * 2;
const SIZE = 520;
const CAM = 4.2;
const N = isLowPowerDevice ? 1000 : 1800;
const AUTO_MORPH_MS = 5200;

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

/* ---------- shape generators: each returns N [x, y, z] points ---------- */
const rand = mulberry32(11);

const torusKnot = () =>
  Array.from({ length: N }, (_, i) => {
    const t = (i / N) * TAU;
    const p = 2, q = 3;
    const r = 0.62 + 0.28 * Math.cos(q * t);
    const cx = r * Math.cos(p * t);
    const cy = r * Math.sin(p * t);
    const cz = 0.28 * Math.sin(q * t);
    const a = rand() * TAU;
    const tube = 0.1 + rand() * 0.04;
    return [cx + Math.cos(a) * tube, cy + Math.sin(a) * tube * 0.8, cz + Math.sin(a) * tube];
  });

const doubleHelix = () =>
  Array.from({ length: N }, (_, i) => {
    const strand = i % 3; // 0,1 = strands, 2 = rungs
    const u = rand();
    const y = (u - 0.5) * 2.3;
    const a = u * TAU * 2.2;
    if (strand < 2) {
      const off = strand * Math.PI;
      const j = (rand() - 0.5) * 0.06;
      return [Math.cos(a + off) * 0.55 + j, y, Math.sin(a + off) * 0.55 + j];
    }
    const k = Math.round(u * 26) / 26;
    const ka = k * TAU * 2.2;
    const s = rand() * 2 - 1;
    return [Math.cos(ka) * 0.55 * s, (k - 0.5) * 2.3, Math.sin(ka) * 0.55 * s];
  });

const waveField = () => {
  const side = Math.ceil(Math.sqrt(N));
  return Array.from({ length: N }, (_, i) => {
    const gx = (i % side) / (side - 1) - 0.5;
    const gz = Math.floor(i / side) / (side - 1) - 0.5;
    return [gx * 2.3, 0, gz * 2.3]; // y animated per frame
  });
};

const cubeLattice = () =>
  Array.from({ length: N }, () => {
    const s = 0.78;
    const face = Math.floor(rand() * 6);
    const u = (rand() * 2 - 1) * s;
    const v = (rand() * 2 - 1) * s;
    // snap a share of points to a grid so faces read as a lattice
    const snap = (x) => (rand() < 0.55 ? Math.round((x / s) * 4) / 4 * s : x);
    const a = snap(u), b = snap(v);
    const sign = face % 2 ? 1 : -1;
    if (face < 2) return [sign * s, a, b];
    if (face < 4) return [a, sign * s, b];
    return [a, b, sign * s];
  });

const ring = () =>
  Array.from({ length: N }, () => {
    const u = rand() * TAU;
    const v = rand() * TAU;
    const R = 0.82, r = 0.26;
    return [(R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u)];
  });

const spiralGalaxy = () =>
  Array.from({ length: N }, (_, i) => {
    if (i % 7 === 0) {
      // dense glowing core
      const r = Math.abs(rand() + rand() - 1) * 0.28;
      const a = rand() * TAU;
      return [Math.cos(a) * r, (rand() - 0.5) * 0.12, Math.sin(a) * r];
    }
    const arm = i % 3;
    const d = Math.pow(rand(), 0.7) * 1.15;
    const a = arm * (TAU / 3) + d * 4.2 + (rand() - 0.5) * 0.45 * (1 - d * 0.4);
    return [Math.cos(a) * d, (rand() - 0.5) * 0.08 * (1.2 - d), Math.sin(a) * d];
  });

const mobius = () =>
  Array.from({ length: N }, () => {
    const u = rand() * TAU;
    const v = (rand() * 2 - 1) * 0.32;
    const R = 0.85;
    const r = R + v * Math.cos(u / 2);
    return [r * Math.cos(u), v * Math.sin(u / 2), r * Math.sin(u)];
  });

const icosahedron = () => {
  const g = (1 + Math.sqrt(5)) / 2;
  const V = [
    [-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0],
    [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g],
    [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1],
  ].map(([x, y, z]) => {
    const l = Math.hypot(x, y, z) / 1.05;
    return [x / l, y / l, z / l];
  });
  const edges = [];
  for (let a = 0; a < V.length; a++) {
    for (let b = a + 1; b < V.length; b++) {
      const d = Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1], V[a][2] - V[b][2]);
      if (d < 1.15) edges.push([V[a], V[b]]); // the 30 shortest pairs are the edges
    }
  }
  return Array.from({ length: N }, (_, i) => {
    if (i % 9 === 0) {
      const v = V[i % V.length];
      const j = () => (rand() - 0.5) * 0.09;
      return [v[0] + j(), v[1] + j(), v[2] + j()]; // bright vertex clusters
    }
    const [a, b] = edges[i % edges.length];
    const t = rand();
    const j = () => (rand() - 0.5) * 0.025;
    return [a[0] + (b[0] - a[0]) * t + j(), a[1] + (b[1] - a[1]) * t + j(), a[2] + (b[2] - a[2]) * t + j()];
  });
};

const infinity = () =>
  Array.from({ length: N }, () => {
    const t = rand() * TAU;
    const den = 1 + Math.sin(t) ** 2;
    const cx = (1.2 * Math.cos(t)) / den;
    const cy = (1.2 * Math.sin(t) * Math.cos(t)) / den;
    const cz = Math.sin(t) * 0.18;
    const a = rand() * TAU;
    const tube = 0.09 + rand() * 0.04;
    return [cx + Math.cos(a) * tube * 0.4, cy + Math.cos(a) * tube, cz + Math.sin(a) * tube];
  });

const saddle = () =>
  Array.from({ length: N }, () => {
    const r = Math.sqrt(rand()) * 1.15;
    const a = rand() * TAU;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    return [x, (x * x - z * z) * 0.45, z];
  });

const coil = () =>
  Array.from({ length: N }, () => {
    const t = rand();
    const a = t * TAU * 5;
    const a2 = rand() * TAU;
    const tube = 0.07;
    const R = 0.6;
    return [
      (R + Math.cos(a2) * tube) * Math.cos(a),
      (t - 0.5) * 2.2 + Math.sin(a2) * tube,
      (R + Math.cos(a2) * tube) * Math.sin(a),
    ];
  });

const SHAPES = [
  { pts: infinity(), tilt: 0.2 },
  { pts: torusKnot(), tilt: 0.25 },
  { pts: spiralGalaxy(), tilt: 0.75 },
  { pts: doubleHelix(), tilt: 0.15 },
  { pts: icosahedron(), tilt: 0.35 },
  { pts: waveField(), tilt: 0.55, wave: true },
  { pts: mobius(), tilt: 0.6 },
  { pts: cubeLattice(), tilt: 0.45 },
  { pts: saddle(), tilt: 0.5 },
  { pts: coil(), tilt: 0.2 },
  { pts: ring(), tilt: 0.9 },
];

/* ---------- helpers ---------- */
function readCssRgb(varName, fallback) {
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
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round);

const HeroMorph3D = () => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [isVisible, setIsVisible] = useState(true);
  const sceneActive = useContext(SceneActiveContext);
  // only animate when on-screen AND not hidden behind the welcome intro
  const running = isVisible && sceneActive;
  const [isDragging, setIsDragging] = useState(false);
  const [shapeIdx, setShapeIdx] = useState(0);

  const paletteRef = useRef(null);
  const stateRef = useRef({
    shape: 0,
    rotX: 0.25,
    rotY: 0,
    velY: 0.004,
    velX: 0,
    hovering: false,
    pcx: -9999,
    pcy: -9999,
    dragging: false,
    lastX: 0,
    lastY: 0,
    dragDist: 0,
    burstPending: false,
    lastMorph: 0, // set when the render loop starts
    shockAt: -1,
    shockX: 0,
    shockY: 0,
  });

  const goTo = useCallback((idx, burst = true) => {
    const s = stateRef.current;
    s.shape = ((idx % SHAPES.length) + SHAPES.length) % SHAPES.length;
    s.burstPending = burst;
    s.lastMorph = performance.now();
    setShapeIdx(s.shape);
  }, []);

  useEffect(() => {
    const sync = () => {
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      paletteRef.current = {
        acc: readCssRgb('--acc', light ? [61, 109, 126] : [212, 150, 122]),
        acc2: readCssRgb('--acc2', light ? [176, 120, 100] : [227, 180, 150]),
        pt: readCssRgb('--pt', light ? [110, 158, 176] : [184, 204, 216]),
        isLight: light,
      };
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver((e) => setIsVisible(e[0]?.isIntersecting ?? true), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Particle state lives outside React and survives visibility pauses
  const [particles] = useState(() => {
    const r = mulberry32(5);
    return SHAPES[0].pts.map(([x, y, z], i) => {
      const a = r() * TAU;
      const d = 2 + r() * 1.2;
      return {
        x: Math.cos(a) * d, y: (r() - 0.5) * 4, z: Math.sin(a) * d, // start scattered, fly in on mount
        vx: 0, vy: 0, vz: 0,
        tx: x, ty: y, tz: z,
        hue: i / N,
        k: 0.035 + r() * 0.03, // per-particle spring stiffness → organic morphs
        tw: r() * TAU,
      };
    });
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const P = particles;
    if (!stateRef.current.lastMorph) stateRef.current.lastMorph = performance.now();

    const applyDpr = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = SIZE * dpr;
      canvas.height = SIZE * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applyDpr();
    window.addEventListener('resize', applyDpr);

    const half = SIZE / 2;
    const unit = SIZE * 0.35;
    let raf = 0;
    let last = performance.now();
    let tiltTarget = SHAPES[0].tilt;

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const step = dt * 60;
      const t = now / 1000;
      const s = stateRef.current;
      const pal = paletteRef.current;
      const shape = SHAPES[s.shape];

      // Auto-advance when nobody is playing with it
      if (!reduced && !s.hovering && !s.dragging && now - s.lastMorph > AUTO_MORPH_MS) {
        goTo(s.shape + 1, false);
      }

      if (s.burstPending) {
        s.burstPending = false;
        for (const p of P) {
          const a = Math.random() * TAU;
          const b = Math.random() * 2 - 1;
          const f = 0.08 + Math.random() * 0.12;
          const sb = Math.sqrt(1 - b * b);
          p.vx += Math.cos(a) * sb * f;
          p.vy += b * f;
          p.vz += Math.sin(a) * sb * f;
        }
      }
      // assign targets (cheap enough to do every frame; wave shape is animated)
      for (let i = 0; i < N; i++) {
        const q = shape.pts[i];
        const p = P[i];
        p.tx = q[0];
        p.tz = q[2];
        p.ty = shape.wave
          ? Math.sin(q[0] * 3 + t * 1.6) * 0.18 + Math.cos(q[2] * 2.6 - t * 1.2) * 0.16
          : q[1];
      }

      // rotation
      tiltTarget = shape.tilt;
      if (!s.dragging && !reduced) {
        s.velY += ((s.hovering ? 0.002 : 0.005) - s.velY) * 0.03;
        s.rotY += s.velY * step;
        s.rotX += (tiltTarget - s.rotX) * 0.02 * step;
      }
      const sX = Math.sin(s.rotX), cX = Math.cos(s.rotX);
      const sY = Math.sin(s.rotY), cY = Math.cos(s.rotY);

      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.globalCompositeOperation = pal.isLight ? 'source-over' : 'lighter';

      const repelR = 70;
      for (let i = 0; i < N; i++) {
        const p = P[i];

        // spring toward target
        if (reduced) {
          p.x = p.tx; p.y = p.ty; p.z = p.tz;
        } else {
          p.vx += (p.tx - p.x) * p.k * step;
          p.vy += (p.ty - p.y) * p.k * step;
          p.vz += (p.tz - p.z) * p.k * step;
          const damp = Math.pow(0.86, step);
          p.vx *= damp; p.vy *= damp; p.vz *= damp;
          p.x += p.vx * step; p.y += p.vy * step; p.z += p.vz * step;
        }

        // rotate (Y then X) into world
        const x1 = p.x * cY + p.z * sY;
        const z1 = -p.x * sY + p.z * cY;
        const wy = p.y * cX - z1 * sX;
        const wz = p.y * sX + z1 * cX;
        if (CAM - wz < 0.5) continue; // behind / too close to the camera
        const sc = (unit * CAM) / (CAM - wz);
        const sx = half + x1 * sc;
        const sy = half - wy * sc;

        // cursor repulsion: push in world space, rotate back into object space
        if (s.hovering && !s.dragging) {
          const dx = sx - s.pcx;
          const dy = sy - s.pcy;
          const d = Math.hypot(dx, dy);
          if (d < repelR && d > 0.5) {
            const f = (1 - d / repelR) ** 2 * 0.05 * step;
            const ox = (dx / d) * f;
            const oy = (-dy / d) * f;
            const oz = f * 0.6;
            // R^T * [ox, oy, oz]
            p.vx += ox * cY + oy * sX * sY - oz * cX * sY;
            p.vy += oy * cX + oz * sX;
            p.vz += ox * sY - oy * sX * cY + oz * cX * cY;
          }
        }

        const depth = Math.max(0, Math.min(1, (wz + 1.3) / 2.6));
        const speed = Math.min(1, Math.hypot(p.vx, p.vy, p.vz) * 12);
        const h = (p.hue + t * 0.03) % 1;
        const base = h < 0.5 ? mix(pal.acc, pal.pt, h * 2) : mix(pal.pt, pal.acc2, (h - 0.5) * 2);
        const col = mix(base, pal.acc2, speed * 0.7); // moving particles glow warmer
        const tw = reduced ? 1 : 0.8 + 0.2 * Math.sin(t * 3 + p.tw);
        const alpha = (0.15 + depth * 0.75 + speed * 0.3) * tw;
        const r = Math.min(6, Math.max(0.2, (0.5 + depth * 1.4 + speed * 1.2) * (sc / unit)));

        ctx.fillStyle = rgba(col, alpha);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, TAU);
        ctx.fill();
      }

      // click shockwave
      if (s.shockAt >= 0) {
        const k = (now - s.shockAt) / 700;
        if (k >= 1) s.shockAt = -1;
        else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = rgba(pal.acc, (1 - k) * 0.6);
          ctx.lineWidth = 1.5 * (1 - k) + 0.3;
          ctx.beginPath();
          ctx.arc(s.shockX, s.shockY, 10 + (1 - (1 - k) ** 3) * 180, 0, TAU);
          ctx.stroke();
        }
      }

      raf = running && !document.hidden ? requestAnimationFrame(frame) : 0;
    };

    const start = () => {
      if (!raf && running && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else start();
    };
    document.addEventListener('visibilitychange', onVis);
    start();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', applyDpr);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [running, goTo, particles]);

  const toCanvas = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * SIZE, ((e.clientY - rect.top) / rect.height) * SIZE];
  };

  const onPointerDown = (e) => {
    const s = stateRef.current;
    s.dragging = true;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.dragDist = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const s = stateRef.current;
    const [cx, cy] = toCanvas(e);
    s.pcx = cx;
    s.pcy = cy;
    s.hovering = true;
    if (s.dragging) {
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.dragDist += Math.hypot(dx, dy);
      s.rotY += dx * 0.008;
      s.rotX += dy * 0.008;
      s.velY = dx * 0.004;
    }
  };

  const onPointerUp = (e) => {
    const s = stateRef.current;
    if (s.dragging && s.dragDist < 8) {
      const [cx, cy] = toCanvas(e);
      s.shockAt = performance.now();
      s.shockX = cx;
      s.shockY = cy;
      goTo(s.shape + 1, true);
    }
    s.dragging = false;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const onPointerLeave = () => {
    const s = stateRef.current;
    s.hovering = false;
    s.dragging = false;
    s.pcx = -9999;
    s.pcy = -9999;
    setIsDragging(false);
  };

  return (
    <div ref={containerRef} className="relative mx-auto flex w-full max-w-[560px] flex-col items-center justify-center pointer-events-none">
      <div className="pointer-events-none absolute inset-0 z-0">
        <m.div
          className="absolute h-[340px] w-[340px] rounded-full bg-[var(--acc)]/16 blur-[110px]"
          style={{ top: '6%', left: '8%' }}
          animate={{ x: [0, 40, -25, 0], y: [0, -35, 25, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        />
        <m.div
          className="absolute h-[300px] w-[300px] rounded-full bg-[var(--pt)]/14 blur-[100px]"
          style={{ bottom: '10%', right: '6%' }}
          animate={{ x: [0, -40, 30, 0], y: [0, 30, -25, 0] }}
          transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <m.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerLeave}
        onPointerLeave={onPointerLeave}
        role="img"
        aria-label="Interactive 3D particle sculpture. Click to morph, drag to rotate."
        className={`relative z-10 aspect-square w-full max-w-[520px] pointer-events-auto select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-crosshair'
        }`}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      </m.div>

      <div className="relative z-10 -mt-2 flex flex-col items-center gap-3 pointer-events-auto">
        <div className="flex items-center gap-2">
          {SHAPES.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show form ${i + 1}`}
              onClick={() => goTo(i, true)}
              className="h-1.5 rounded-full transition-all duration-500"
              style={{
                width: i === shapeIdx ? 22 : 6,
                background: i === shapeIdx ? 'var(--acc)' : 'color-mix(in srgb, var(--txm) 45%, transparent)',
              }}
            />
          ))}
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: 'var(--txm)' }}>
          Move · Click · Drag
        </p>
      </div>
    </div>
  );
};

export default HeroMorph3D;
