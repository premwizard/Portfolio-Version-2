import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Galaxy from './Galaxy';

const DARK_STAR_COLORS = ['#ffffff', '#ffd9a3', '#d4967a'];

const getIsLightMode = () =>
  typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light';

const LightModeBackdrop = () => (
  <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
    {/* Warm sunlit base gradient */}
    <div
      className="absolute inset-0"
      style={{
        background:
          'radial-gradient(ellipse 85% 65% at 50% -10%, color-mix(in srgb, var(--acc) 14%, transparent), transparent 70%), radial-gradient(ellipse 70% 55% at 85% 95%, color-mix(in srgb, var(--pt) 14%, transparent), transparent 65%)',
      }}
    />

    {/* Slow-drifting warm silk aurora ribbons */}
    <motion.div
      className="absolute -top-[15%] -left-[10%] h-[65vh] w-[65vw] rounded-full blur-[120px]"
      style={{
        background:
          'radial-gradient(circle, color-mix(in srgb, var(--acc) 18%, transparent) 0%, color-mix(in srgb, var(--acc2) 8%, transparent) 45%, transparent 72%)',
        willChange: 'transform',
      }}
      animate={{
        x: [0, 70, -30, 0],
        y: [0, 40, -25, 0],
        scale: [1, 1.08, 0.96, 1],
      }}
      transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
    />

    <motion.div
      className="absolute top-[25%] -right-[15%] h-[60vh] w-[55vw] rounded-full blur-[120px]"
      style={{
        background:
          'radial-gradient(circle, color-mix(in srgb, var(--acc2) 15%, transparent) 0%, color-mix(in srgb, var(--pt) 12%, transparent) 50%, transparent 75%)',
        willChange: 'transform',
      }}
      animate={{
        x: [0, -65, 35, 0],
        y: [0, -45, 30, 0],
        scale: [1, 0.94, 1.1, 1],
      }}
      transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
    />

    <motion.div
      className="absolute -bottom-[20%] left-[20%] h-[55vh] w-[60vw] rounded-full blur-[130px]"
      style={{
        background:
          'radial-gradient(circle, color-mix(in srgb, var(--pt) 16%, transparent) 0%, color-mix(in srgb, var(--acc) 10%, transparent) 48%, transparent 72%)',
        willChange: 'transform',
      }}
      animate={{
        x: [0, 45, -50, 0],
        y: [0, -30, 20, 0],
      }}
      transition={{ duration: 32, repeat: Infinity, ease: 'easeInOut' }}
    />

    {/* Subtle celestial hairline arcs */}
    <svg
      className="absolute inset-0 h-full w-full opacity-[0.07]"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <circle cx="1120" cy="240" r="420" stroke="var(--acc)" strokeWidth="1" />
      <circle cx="1120" cy="240" r="640" stroke="var(--acc2)" strokeWidth="0.75" strokeDasharray="6 10" />
      <circle cx="240" cy="760" r="480" stroke="var(--pt)" strokeWidth="1" />
    </svg>
  </div>
);

const GalaxyBackground = () => {
  const [isLightMode, setIsLightMode] = useState(getIsLightMode);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsLightMode(getIsLightMode());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  if (isLightMode) {
    return <LightModeBackdrop />;
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Galaxy
        density={0.65}
        layers={3}
        glowIntensity={0.25}
        flareIntensity={0.75}
        starSpeed={0.45}
        mouseRepulsion
        clickWarp
        starColors={DARK_STAR_COLORS}
        twinkleIntensity={0.6}
        intro={false}
        lightMode={false}
        transparent={true}
        backgroundColor="#080507"
        opacity={0.78}
        dpr={1.5}
      />
    </div>
  );
};

export default GalaxyBackground;
