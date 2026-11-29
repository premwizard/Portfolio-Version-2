import React, { useCallback, useEffect, useState } from 'react';
import Lightning from './Lightning';

const getThemeColors = () => {
  if (typeof document === 'undefined') {
    return { color: '#d4967a', isLightMode: false };
  }
  const isLightMode = document.documentElement.getAttribute('data-theme') === 'light';
  return {
    color: isLightMode ? '#8a4318' : '#d4967a',
    isLightMode,
  };
};

const ThreeLightning = () => {
  const [themeState, setThemeState] = useState(getThemeColors);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setThemeState(getThemeColors());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const handleStrike = useCallback(() => {
    window.dispatchEvent(new CustomEvent('lightning-strike-audio'));
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      <Lightning
        color={themeState.color}
        bolts={1}
        spread={0.6}
        branches={0.5}
        xOffset={0}
        angle={0}
        size={1}
        thickness={1}
        glow={1}
        intensity={themeState.isLightMode ? 0.75 : 0.65}
        speed={1}
        flicker={0.6}
        mouseInteraction={true}
        mouseStrength={1}
        clickStrike={true}
        intro={true}
        fade={0.15}
        opacity={themeState.isLightMode ? 0.42 : 0.48}
        lightMode={themeState.isLightMode}
        dpr={1.5}
        onStrike={handleStrike}
      />
    </div>
  );
};

export default ThreeLightning;
