import React from 'react';
import { m } from 'framer-motion';
import { Home, RotateCcw, ArrowLeft } from 'lucide-react';
import ErrorScene3D from '../components/ErrorScene3D';

const STATUS_PRESETS = {
  '404': {
    code: '404',
    eyebrow: 'Signal Lost // Route Unresolved',
    title: 'This coordinate does not exist',
    description:
      'The page you requested may have been moved, renamed, or mistyped. Return to the main portfolio to continue exploring.',
  },
  '500': {
    code: '500',
    eyebrow: 'Runtime Fault // Safe Recovery',
    title: 'Something unexpected interrupted rendering',
    description:
      'A temporary glitch stopped this view from loading cleanly. Retry below or head back to the home view.',
  },
  '503': {
    code: '503',
    eyebrow: 'Network Interrupted // Asset Load Failed',
    title: 'Could not load the requested view',
    description:
      'A connection drop or recent update prevented this module from loading. Refresh or return home to load the latest version.',
  },
};

export default function ErrorPage({
  statusCode = '404',
  title,
  description,
  onRetry,
  onNavigateHome,
}) {
  const preset = STATUS_PRESETS[String(statusCode)] || STATUS_PRESETS['404'];
  const resolvedTitle = title || preset.title;
  const resolvedDescription = description || preset.description;

  const handleHome = () => {
    if (onNavigateHome) {
      onNavigateHome();
      return;
    }
    window.location.assign('/');
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      handleHome();
    }
  };

  return (
    <main
      className="relative min-h-screen flex flex-col items-center justify-center gap-2 px-6 py-12 overflow-hidden"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--tx)' }}
      aria-labelledby="error-page-heading"
    >
      {/* Subtle themed ambient aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 50% 42%, color-mix(in srgb, var(--acc) 14%, transparent), transparent 70%), radial-gradient(ellipse 55% 45% at 80% 80%, color-mix(in srgb, var(--pt) 10%, transparent), transparent 65%)',
        }}
      />

      {/* Hairline orbital ring backdrop */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08]"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <circle cx="600" cy="400" r="210" stroke="var(--acc)" strokeWidth="1" />
        <circle
          cx="600"
          cy="400"
          r="320"
          stroke="var(--pt)"
          strokeWidth="0.75"
          strokeDasharray="6 10"
        />
      </svg>

      {/* Interactive 3D status code */}
      <m.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 flex w-full justify-center"
      >
        <ErrorScene3D code={preset.code} />
      </m.div>

      <m.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl rounded-3xl border p-8 sm:p-12 text-center backdrop-blur-md shadow-2xl"
        style={{
          background: 'linear-gradient(155deg, color-mix(in srgb, var(--surf2) 86%, transparent), color-mix(in srgb, var(--bg) 92%, transparent))',
          borderColor: 'var(--border2)',
        }}
      >
        <p
          className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.28em]"
          style={{ color: 'var(--acc2)' }}
        >
          {preset.eyebrow}
        </p>
        <h1
          id="error-page-heading"
          className="mb-3 text-2xl sm:text-3xl font-bold tracking-tight"
          style={{ color: 'var(--tx)' }}
        >
          {resolvedTitle}
        </h1>

        <p
          className="mx-auto mb-8 max-w-md text-sm sm:text-base leading-relaxed"
          style={{ color: 'var(--txs)' }}
        >
          {resolvedDescription}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleHome}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--acc)',
              color: 'var(--tx-on-acc)',
              boxShadow: '0 0 24px color-mix(in srgb, var(--acc) 30%, transparent)',
            }}
          >
            <Home size={16} />
            <span>Back to Home</span>
          </button>

          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm font-medium transition-colors hover:bg-[var(--surf2)]"
              style={{
                borderColor: 'var(--border2)',
                color: 'var(--tx)',
                backgroundColor: 'color-mix(in srgb, var(--surf) 70%, transparent)',
              }}
            >
              <RotateCcw size={16} style={{ color: 'var(--acc)' }} />
              <span>Try Again</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm font-medium transition-colors hover:bg-[var(--surf2)]"
              style={{
                borderColor: 'var(--border2)',
                color: 'var(--tx)',
                backgroundColor: 'color-mix(in srgb, var(--surf) 70%, transparent)',
              }}
            >
              <ArrowLeft size={16} style={{ color: 'var(--acc)' }} />
              <span>Go Back</span>
            </button>
          )}
        </div>
      </m.section>
    </main>
  );
}
