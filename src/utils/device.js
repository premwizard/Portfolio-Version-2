/**
 * Rough "is this a low-power device?" check, used to scale down particle
 * counts and render resolution. Evaluated once at module load.
 */
export const isLowPowerDevice = (() => {
  if (typeof window === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8; // Chromium only; others default to "fine"
  const smallScreen = window.matchMedia?.('(max-width: 768px)').matches;
  const saveData = navigator.connection?.saveData === true;
  return cores <= 4 || memory <= 4 || smallScreen || saveData;
})();
