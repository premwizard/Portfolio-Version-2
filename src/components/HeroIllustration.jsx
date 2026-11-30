import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TAU = Math.PI * 2;
const CANVAS_SIZE = 480;
const FOV = 540;
const CAMERA_Z = 4.35;
const KNOT_STEPS = 120;

/**
 * Three core pillars intersecting in Prem's work — rendered as live 3D satellites
 * tethered to the three-loop trefoil neural core.
 */
const PILLARS = [
  {
    id: 'ai',
    label: 'AI · LLMs & RAG',
    short: 'AI Systems',
    detail: 'Multimodal Agents · Clinical RAG · Predictive Pipelines',
    colorKey: 'acc',
    baseAngle: 0,
    orbitRadius: 1.56,
    tiltX: 0.55,
    tiltZ: 0.35,
  },
  {
    id: 'fullstack',
    label: 'Full-Stack',
    short: 'Full-Stack',
    detail: 'React · Node · Flask · WebSockets · PostgreSQL',
    colorKey: 'acc2',
    baseAngle: (TAU / 3),
    orbitRadius: 1.56,
    tiltX: -0.62,
    tiltZ: 0.95,
  },
  {
    id: 'design',
    label: 'UI / UX Design',
    short: 'UI/UX',
    detail: 'Interactive 3D · Human-Centered Product Systems',
    colorKey: 'pt',
    baseAngle: (2 * TAU) / 3,
    orbitRadius: 1.56,
    tiltX: 0.42,
    tiltZ: -0.82,
  },
];

/** Precomputed parametric (2, 3) trefoil knot representing 3 intertwined disciplines. */
const TREFOIL_CURVE = Array.from({ length: KNOT_STEPS }, (_, i) => {
  const t = (i / KNOT_STEPS) * TAU;
  const s = 0.34;
  return {
    x: (Math.sin(t) + 2 * Math.sin(2 * t)) * s,
    y: (Math.cos(t) - 2 * Math.cos(2 * t)) * s,
    z: -Math.sin(3 * t) * 0.54,
    phase: t,
  };
});

/** Deterministic ambient 3D particles reacting to pointer gravity. */
const AMBIENT_MOTES = Array.from({ length: 36 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 36);
  const theta = i * Math.PI * (3 - Math.sqrt(5));
  const dist = 1.25 + ((i * 41) % 100) / 140;
  return {
    x: dist * Math.sin(phi) * Math.cos(theta),
    y: dist * Math.cos(phi),
    z: dist * Math.sin(phi) * Math.sin(theta),
    size: 1.15 + (i % 3) * 0.6,
    phase: i * 0.73,
    colorKey: i % 3 === 0 ? 'acc' : i % 3 === 1 ? 'pt' : 'acc2',
  };
});

function readCssRgb(varName, fallback) {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  if (!raw) return fallback;

  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const num = parseInt(full, 16);
    if (!Number.isNaN(num)) {
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }
  }

  const rgbMatch = raw.match(/\d+/g);
  if (rgbMatch && rgbMatch.length >= 3) {
    return [Number(rgbMatch[0]), Number(rgbMatch[1]), Number(rgbMatch[2])];
  }
  return fallback;
}

const rgba = ([r, g, b], a) =>
  `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;

function rotate3D(x, y, z, sinX, cosX, sinY, cosY) {
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;
  return [x1, y2, z2];
}

function projectPoint(x, y, z, halfSize) {
  const scale = FOV / (CAMERA_Z - z);
  return {
    sx: halfSize + x * scale,
    sy: halfSize - y * scale,
    scale,
    z,
  };
}

const GlowingBackdrop = ({ isLightMode }) => (
  <div className="absolute inset-0 pointer-events-none z-0">
    {isLightMode && (
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--surf2)_0%,_transparent_74%)] opacity-80" />
    )}
    <motion.div
      className="absolute w-[360px] h-[360px] rounded-full blur-[110px] transition-colors duration-700 bg-[var(--acc)]/22"
      animate={{
        x: [0, 45, -28, 0],
        y: [0, -40, 30, 0],
        scale: [1, 1.07, 0.95, 1],
      }}
      transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      style={{ top: '4%', left: '8%', willChange: 'transform' }}
    />
    <motion.div
      className="absolute w-[320px] h-[320px] rounded-full blur-[100px] transition-colors duration-700 bg-[var(--pt)]/18"
      animate={{
        x: [0, -45, 35, 0],
        y: [0, 35, -28, 0],
        scale: [1, 0.92, 1.08, 1],
      }}
      transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
      style={{ bottom: '8%', right: '6%', willChange: 'transform' }}
    />
  </div>
);

const HeroIllustration = () => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveringNode, setHoveringNode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [isLightMode, setIsLightMode] = useState(
    () => typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light'
  );

  const activeId = hoveredId || selectedId;
  const activePillar = PILLARS.find((p) => p.id === activeId) || null;

  const paletteRef = useRef({
    acc: [212, 150, 122],
    acc2: [227, 180, 150],
    pt: [184, 204, 216],
    tx: [240, 236, 232],
    bg: [8, 5, 7],
    isLight: false,
  });

  const interactionRef = useRef({
    rotX: 0.28,
    rotY: 0.4,
    velX: 0.0014,
    velY: 0.004,
    pointerX: 0,
    pointerY: 0,
    pointerCanvasX: CANVAS_SIZE / 2,
    pointerCanvasY: CANVAS_SIZE / 2,
    hovering: false,
    dragging: false,
    lastClientX: 0,
    lastClientY: 0,
    dragDist: 0,
    pulseAt: -1,
    pulsePending: false,
    activeId: null,
    nodeScreenCoords: [],
  });

  useEffect(() => {
    interactionRef.current.activeId = activeId;
  }, [activeId]);

  useEffect(() => {
    const syncPalette = () => {
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      setIsLightMode(light);
      paletteRef.current = {
        acc: readCssRgb('--acc', light ? [61, 109, 126] : [212, 150, 122]),
        acc2: readCssRgb('--acc2', light ? [176, 120, 100] : [227, 180, 150]),
        pt: readCssRgb('--pt', light ? [110, 158, 176] : [184, 204, 216]),
        tx: readCssRgb('--tx', light ? [17, 24, 34] : [240, 236, 232]),
        bg: readCssRgb('--bg', light ? [244, 247, 250] : [8, 5, 7]),
        isLight: light,
      };
    };

    syncPalette();
    const observer = new MutationObserver(syncPalette);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => setIsVisible(entries[0]?.isIntersecting ?? true),
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    const applyCanvasDpr = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = CANVAS_SIZE * dpr;
      canvas.height = CANVAS_SIZE * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applyCanvasDpr();
    window.addEventListener('resize', applyCanvasDpr);

    let rafId = 0;
    let lastTime = performance.now();
    const half = CANVAS_SIZE / 2;

    const knotProj = Array.from({ length: KNOT_STEPS }, () => ({ sx: 0, sy: 0, scale: 1, z: 0 }));
    const braidProj = Array.from({ length: KNOT_STEPS }, () => ({ sx: 0, sy: 0, scale: 1, z: 0 }));

    const renderFrame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now * 0.001;

      const state = interactionRef.current;
      const pal = paletteRef.current;

      if (!prefersReduced && !state.dragging) {
        const targetVelY = state.hovering ? 0.0028 + state.pointerX * 0.01 : 0.0042;
        const targetVelX = state.hovering ? -state.pointerY * 0.0085 : 0.0014;
        state.velY += (targetVelY - state.velY) * 0.05;
        state.velX += (targetVelX - state.velX) * 0.05;
        state.rotY += state.velY * (dt * 60);
        state.rotX += state.velX * (dt * 60);
      }

      // Click / selection shockwave pulse
      if (state.pulsePending) {
        state.pulsePending = false;
        state.pulseAt = now;
      }
      let pulse = 0;
      let pulseRaw = 0;
      if (state.pulseAt >= 0) {
        pulseRaw = (now - state.pulseAt) / 920;
        if (pulseRaw >= 1) {
          state.pulseAt = -1;
        } else {
          pulse = Math.sin(pulseRaw * Math.PI) * (1 - pulseRaw * 0.4);
        }
      }

      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      const focusedPillar = PILLARS.find((p) => p.id === state.activeId);
      const focusRgb = focusedPillar ? pal[focusedPillar.colorKey] : pal.acc;

      // Central convergence glow tinted by focused pillar
      const coreGlow = ctx.createRadialGradient(half, half, 4, half, half, 128 + pulse * 44);
      coreGlow.addColorStop(0, rgba(focusRgb, (pal.isLight ? 0.24 : 0.36) + pulse * 0.26));
      coreGlow.addColorStop(0.45, rgba(pal.acc2, (pal.isLight ? 0.09 : 0.14) + pulse * 0.14));
      coreGlow.addColorStop(1, rgba(focusRgb, 0));
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(half, half, 128 + pulse * 44, 0, TAU);
      ctx.fill();

      const sinX = Math.sin(state.rotX);
      const cosX = Math.cos(state.rotX);
      const sinY = Math.sin(state.rotY);
      const cosY = Math.cos(state.rotY);

      // 1. Project the 3-Loop Intertwined Trefoil Knot + Twin Harmonic Braid
      const swell = 1 + pulse * 0.16;
      for (let i = 0; i < KNOT_STEPS; i++) {
        const pt = TREFOIL_CURVE[i];
        const harmonic = prefersReduced ? 0 : Math.sin(pt.phase * 3 - t * 2.1) * 0.045;
        const r = swell + harmonic;

        const [rx, ry, rz] = rotate3D(pt.x * r, pt.y * r, pt.z * r, sinX, cosX, sinY, cosY);
        knotProj[i] = projectPoint(rx, ry, rz, half);

        // Offset braided strand spiraling around the main knot curve
        const bAngle = pt.phase * 6 + t * 2.2;
        const bx = pt.x * r + Math.cos(bAngle) * 0.075;
        const by = pt.y * r + Math.sin(bAngle) * 0.075;
        const bz = pt.z * r + Math.sin(bAngle * 0.5) * 0.055;
        const [brx, bry, brz] = rotate3D(bx, by, bz, sinX, cosX, sinY, cosY);
        braidProj[i] = projectPoint(brx, bry, brz, half);
      }

      // 2. Compute & Draw 3D Orbiting Discipline Satellites + Synaptic Bridges to Core
      const nodeCoords = [];
      for (let idx = 0; idx < PILLARS.length; idx++) {
        const pillar = PILLARS[idx];
        const pColor = pal[pillar.colorKey];
        const isFocused = state.activeId === pillar.id;
        const speedMult = isFocused ? 0.35 : 1;
        const theta = pillar.baseAngle + (prefersReduced ? 0 : t * 0.34 * speedMult);
        const rad = pillar.orbitRadius + (isFocused ? 0.08 : 0) + pulse * 0.08;

        // Orbit in tilted plane, then apply interactive 3D rotation
        const ox = Math.cos(theta) * rad;
        const oz = Math.sin(theta) * rad;
        const sTX = Math.sin(pillar.tiltX);
        const cTX = Math.cos(pillar.tiltX);
        const sTZ = Math.sin(pillar.tiltZ);
        const cTZ = Math.cos(pillar.tiltZ);

        const rx0 = ox * cTZ;
        const ry0 = ox * sTZ;
        const [px0, py0, pz0] = [rx0, ry0 * cTX - oz * sTX, ry0 * sTX + oz * cTX];
        const [fx, fy, fz] = rotate3D(px0, py0, pz0, sinX, cosX, sinY, cosY);
        const satProj = projectPoint(fx, fy, fz, half);

        // Anchor point on the nearest trefoil lobe
        const knotAnchorIdx = Math.floor(((idx / PILLARS.length) * KNOT_STEPS + (t * 8)) % KNOT_STEPS);
        const anchor = knotProj[knotAnchorIdx];

        const satDepth = Math.max(0, Math.min(1, (fz + rad) / (2 * rad)));
        const bridgeAlpha = isFocused
          ? 0.88
          : (pal.isLight ? 0.22 : 0.18) + satDepth * 0.3;

        // Curved 3D neural bridge from satellite node to core
        const ctrlX = (satProj.sx + anchor.sx) * 0.5 + (satProj.sy - half) * 0.16;
        const ctrlY = (satProj.sy + anchor.sy) * 0.5 - (satProj.sx - half) * 0.16;

        ctx.strokeStyle = rgba(pColor, bridgeAlpha);
        ctx.lineWidth = isFocused ? 1.8 : 0.9;
        ctx.beginPath();
        ctx.moveTo(satProj.sx, satProj.sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, anchor.sx, anchor.sy);
        ctx.stroke();

        // Traveling synaptic packet along the curved bridge
        if (!prefersReduced) {
          const packetCount = isFocused ? 3 : 1;
          for (let pk = 0; pk < packetCount; pk++) {
            const u = (t * (isFocused ? 0.95 : 0.45) + idx * 0.33 + pk * 0.33) % 1;
            const inv = 1 - u;
            const px = inv * inv * satProj.sx + 2 * inv * u * ctrlX + u * u * anchor.sx;
            const py = inv * inv * satProj.sy + 2 * inv * u * ctrlY + u * u * anchor.sy;

            ctx.fillStyle = rgba(pColor, isFocused ? 0.95 : 0.7);
            ctx.beginPath();
            ctx.arc(px, py, isFocused ? 2.8 : 1.9, 0, TAU);
            ctx.fill();
          }
        }

        nodeCoords.push({
          id: pillar.id,
          short: pillar.short,
          sx: satProj.sx,
          sy: satProj.sy,
          z: fz,
          depth: satDepth,
          color: pColor,
          isFocused,
        });
      }
      state.nodeScreenCoords = nodeCoords;

      // 3. Draw Twin Braided Filament + Primary 3D Trefoil Ribbon (depth-weighted)
      ctx.lineCap = 'round';
      for (let i = 0; i < KNOT_STEPS; i++) {
        const next = (i + 1) % KNOT_STEPS;
        const b0 = braidProj[i];
        const b1 = braidProj[next];
        const bDepth = Math.max(0, Math.min(1, ((b0.z + b1.z) * 0.5 + 0.7) / 1.4));
        ctx.strokeStyle = rgba(pal.pt, (pal.isLight ? 0.16 : 0.12) + bDepth * 0.35);
        ctx.lineWidth = 0.7 + bDepth * 0.9;
        ctx.beginPath();
        ctx.moveTo(b0.sx, b0.sy);
        ctx.lineTo(b1.sx, b1.sy);
        ctx.stroke();
      }

      for (let i = 0; i < KNOT_STEPS; i++) {
        const next = (i + 1) % KNOT_STEPS;
        const p0 = knotProj[i];
        const p1 = knotProj[next];
        const depthNorm = Math.max(0, Math.min(1, ((p0.z + p1.z) * 0.5 + 0.75) / 1.5));
        const loopIndex = Math.floor((i / KNOT_STEPS) * 3);
        const loopColor = pal[PILLARS[loopIndex].colorKey];
        const isLoopFocused = state.activeId === PILLARS[loopIndex].id;

        const baseColor = isLoopFocused || !state.activeId ? loopColor : focusRgb;
        const alpha =
          (pal.isLight ? 0.25 : 0.2) +
          depthNorm * (isLoopFocused ? 0.75 : 0.68) +
          pulse * 0.2;

        ctx.strokeStyle = rgba(baseColor, alpha);
        ctx.lineWidth = (1.6 + depthNorm * 3.1) * (isLoopFocused ? 1.25 : 1);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.stroke();
      }

      // Synaptic data pulses racing continuously along the 3-loop trefoil
      if (!prefersReduced) {
        const pulseCount = 9;
        for (let k = 0; k < pulseCount; k++) {
          const speed = state.activeId ? 0.28 : 0.18;
          const frac = ((t * speed + k / pulseCount) % 1) * KNOT_STEPS;
          const idx = Math.floor(frac);
          const p = knotProj[idx];
          const depthNorm = Math.max(0, Math.min(1, (p.z + 0.75) / 1.5));
          const col = k % 3 === 0 ? pal.acc : k % 3 === 1 ? pal.acc2 : pal.pt;

          ctx.fillStyle = rgba(col, 0.45 + depthNorm * 0.55);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.2 + depthNorm * 2.6 + pulse * 1.4, 0, TAU);
          ctx.fill();
        }
      }

      // 4. Ambient Interactive Dust Motes (repelled gently by cursor)
      const ambSinX = Math.sin(state.rotX * 0.55);
      const ambCosX = Math.cos(state.rotX * 0.55);
      const ambSinY = Math.sin(state.rotY * 0.45);
      const ambCosY = Math.cos(state.rotY * 0.45);

      for (let i = 0; i < AMBIENT_MOTES.length; i++) {
        const m = AMBIENT_MOTES[i];
        const drift = prefersReduced ? 0 : Math.sin(t * 0.9 + m.phase) * 0.06;
        const [rx, ry, rz] = rotate3D(
          m.x + drift,
          m.y - drift * 0.5,
          m.z,
          ambSinX,
          ambCosX,
          ambSinY,
          ambCosY
        );
        const p = projectPoint(rx, ry, rz, half);
        let drawX = p.sx;
        let drawY = p.sy;

        if (state.hovering) {
          const dx = drawX - state.pointerCanvasX;
          const dy = drawY - state.pointerCanvasY;
          const dist = Math.hypot(dx, dy);
          if (dist < 110 && dist > 1) {
            const push = (1 - dist / 110) ** 2 * 22;
            drawX += (dx / dist) * push;
            drawY += (dy / dist) * push;
          }
        }

        const depthNorm = Math.max(0, Math.min(1, (rz + 1.8) / 3.6));
        const twinkle = prefersReduced ? 0.7 : 0.45 + 0.55 * Math.sin(t * 2 + m.phase);
        ctx.fillStyle = rgba(pal[m.colorKey], (0.14 + depthNorm * 0.48) * twinkle);
        ctx.beginPath();
        ctx.arc(drawX, drawY, m.size * (0.65 + depthNorm * 0.65), 0, TAU);
        ctx.fill();
      }

      // 5. Draw 3D Satellite Nodes & Floating Depth-Scaled Labels on top (sorted back-to-front)
      nodeCoords.sort((a, b) => a.z - b.z);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < nodeCoords.length; i++) {
        const n = nodeCoords[i];
        const nodeR = (n.isFocused ? 9.5 : 6.2) + n.depth * 3.5;

        // Outer halo
        ctx.fillStyle = rgba(n.color, n.isFocused ? 0.3 : 0.16);
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, nodeR + (n.isFocused ? 9 : 5), 0, TAU);
        ctx.fill();

        // Crisp core sphere
        ctx.fillStyle = rgba(n.color, 0.55 + n.depth * 0.45);
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, nodeR, 0, TAU);
        ctx.fill();

        // Inner specular highlight
        ctx.fillStyle = rgba(pal.bg, pal.isLight ? 0.7 : 0.5);
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, nodeR * 0.38, 0, TAU);
        ctx.fill();

        // Compact floating pill label in 3D depth
        const labelY = n.sy - nodeR - 14;
        ctx.font = `${n.isFocused ? '600' : '500'} 10px Inter, sans-serif`;
        const metrics = ctx.measureText(n.short);
        const padX = 8;
        const boxW = metrics.width + padX * 2;
        const boxH = 19;

        ctx.fillStyle = rgba(pal.bg, pal.isLight ? 0.88 : 0.82);
        ctx.strokeStyle = rgba(n.color, n.isFocused ? 0.85 : 0.35 + n.depth * 0.25);
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(n.sx - boxW / 2, labelY - boxH / 2, boxW, boxH, 9.5);
        } else {
          ctx.rect(n.sx - boxW / 2, labelY - boxH / 2, boxW, boxH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = rgba(n.isFocused ? n.color : pal.tx, 0.55 + n.depth * 0.45);
        ctx.fillText(n.short, n.sx, labelY + 0.5);
      }

      // 6. Click / Pulse Holographic Shockwave Ring
      if (state.pulseAt >= 0 && pulseRaw < 1) {
        const ringR = 26 + (1 - (1 - pulseRaw) ** 3) * 200;
        ctx.strokeStyle = rgba(focusRgb, (1 - pulseRaw) * 0.8);
        ctx.lineWidth = 2 * (1 - pulseRaw) + 0.5;
        ctx.beginPath();
        ctx.arc(half, half, ringR, 0, TAU);
        ctx.stroke();
      }

      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId && isVisible && !document.hidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', applyCanvasDpr);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isVisible]);

  const hitTestNode = useCallback((clientX, clientY, target) => {
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return { cx: CANVAS_SIZE / 2, cy: CANVAS_SIZE / 2, hitId: null };

    const cx = ((clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const cy = ((clientY - rect.top) / rect.height) * CANVAS_SIZE;

    let closestId = null;
    let closestDist = 42;
    for (const node of interactionRef.current.nodeScreenCoords) {
      const d = Math.hypot(cx - node.sx, cy - node.sy);
      if (d < closestDist) {
        closestDist = d;
        closestId = node.id;
      }
    }
    return { cx, cy, hitId: closestId, rect };
  }, []);

  const handlePointerDown = (e) => {
    const state = interactionRef.current;
    state.dragging = true;
    state.lastClientX = e.clientX;
    state.lastClientY = e.clientY;
    state.dragDist = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    const state = interactionRef.current;
    const { cx, cy, hitId, rect } = hitTestNode(e.clientX, e.clientY, e.currentTarget);

    if (rect) {
      state.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      state.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      state.pointerCanvasX = cx;
      state.pointerCanvasY = cy;
      state.hovering = true;
    }

    if (!state.dragging) {
      setHoveredId((prev) => (prev === hitId ? prev : hitId));
      setHoveringNode(Boolean(hitId));
    } else {
      const dx = e.clientX - state.lastClientX;
      const dy = e.clientY - state.lastClientY;
      state.lastClientX = e.clientX;
      state.lastClientY = e.clientY;
      state.dragDist += Math.hypot(dx, dy);

      state.velY = dx * 0.008;
      state.velX = dy * 0.008;
      state.rotY += state.velY;
      state.rotX += state.velX;
    }
  };

  const handlePointerUp = (e) => {
    const state = interactionRef.current;
    if (state.dragging && state.dragDist < 8) {
      const { hitId } = hitTestNode(e.clientX, e.clientY, e.currentTarget);
      if (hitId) {
        setSelectedId((prev) => (prev === hitId ? null : hitId));
      } else {
        state.velY += 0.032;
      }
      state.pulsePending = true;
    }
    state.dragging = false;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handlePointerLeave = () => {
    const state = interactionRef.current;
    state.hovering = false;
    state.dragging = false;
    setIsDragging(false);
    setHoveredId(null);
    setHoveringNode(false);
  };

  const selectPillar = useCallback((id) => {
    setSelectedId((prev) => (prev === id ? null : id));
    interactionRef.current.pulsePending = true;
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full flex flex-col items-center justify-center max-w-[540px] mx-auto pointer-events-none"
    >
      <GlowingBackdrop isLightMode={isLightMode} />

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerLeave}
        onPointerLeave={handlePointerLeave}
        role="img"
        aria-label="Interactive 3D Tri-Discipline AI Engine connecting AI Systems, Full-Stack, and UI/UX Design"
        className={`relative z-10 flex items-center justify-center pointer-events-auto select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : hoveringNode ? 'cursor-pointer' : 'cursor-grab'
        }`}
      >
        <canvas
          ref={canvasRef}
          style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
          className="max-w-full h-auto"
        />
      </motion.div>

      {/* Meaningful live discipline readout + tactile switcher */}
      <div className="relative z-10 -mt-3 flex flex-col items-center gap-2.5 pointer-events-auto">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {PILLARS.map((pillar) => {
            const isSelected = activeId === pillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => selectPillar(pillar.id)}
                onMouseEnter={() => setHoveredId(pillar.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="rounded-full px-3 py-1 text-[11px] font-medium tracking-wider uppercase transition-all duration-300 border"
                style={{
                  borderColor: isSelected ? `var(--${pillar.colorKey})` : 'var(--border)',
                  backgroundColor: isSelected
                    ? `color-mix(in srgb, var(--${pillar.colorKey}) 16%, transparent)`
                    : 'color-mix(in srgb, var(--surf) 70%, transparent)',
                  color: isSelected ? `var(--${pillar.colorKey})` : 'var(--txs)',
                }}
              >
                {pillar.short}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.p
            key={activePillar ? activePillar.id : 'default'}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="text-center font-mono text-[11px] tracking-wide px-3"
            style={{ color: activePillar ? `var(--${activePillar.colorKey})` : 'var(--txm)' }}
          >
            {activePillar
              ? activePillar.detail
              : 'Drag to rotate · Hover or tap a discipline node'}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default HeroIllustration;
