/**
 * Placeholder hall crest. Replace with the hall's official crest file
 * (public/crest.svg) once the hall provides it.
 */
export function Crest({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 56" className={className} role="img" aria-label="Superannuation Hall crest">
      <path d="M24 2 44 9v18c0 13-8.5 22.5-20 27C12.5 49.5 4 40 4 27V9L24 2Z" fill="#174d3a" stroke="#c9a227" strokeWidth="2.5" />
      <path d="M24 9 38 14v13c0 9-5.6 15.8-14 19.3C15.6 42.8 10 36 10 27V14l14-5Z" fill="none" stroke="#c9a227" strokeWidth="1.2" opacity=".7" />
      <path d="M15 22h18v3H15zM17 25h2v11h-2zM23 25h2v11h-2zM29 25h2v11h-2zM14 36h20v3H14zM24 15l10 6H14l10-6Z" fill="#c9a227" />
    </svg>
  );
}

export function Wordmark({ inverted, compact }: { inverted?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <Crest className={compact ? "size-8" : "size-10"} />
      <div className="leading-tight">
        <p className={`text-sm font-semibold ${inverted ? "text-white" : "text-text"}`}>Superannuation Hall</p>
        <p className={`text-[11px] ${inverted ? "text-white/70" : "text-text-secondary"}`}>Room Allocation System</p>
      </div>
    </div>
  );
}
