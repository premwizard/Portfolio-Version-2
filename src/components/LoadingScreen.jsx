import React from 'react';

export default function LoadingScreen({ isLoading = true }) {
  if (!isLoading) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center"
      style={{ backgroundColor: 'var(--bg)' }}
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="flex flex-col items-center gap-4 px-6">
        <div
          className="h-8 w-8 rounded-full border-2 border-[var(--acc)]/25 border-t-[var(--acc)] animate-spin"
          aria-hidden="true"
        />
        <p
          className="uppercase"
          style={{
            fontSize: 10,
            letterSpacing: '0.2em',
            color: 'var(--txs)',
          }}
        >
          Loading...
        </p>
      </div>
    </div>
  );
}
