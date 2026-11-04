export function Logo() {
  return (
    <div className="flex items-center gap-3">
      <LogoMark className="size-9" />
      <span className="text-title font-bold tracking-tight">English Boost</span>
    </div>
  )
}

/** Bildmarke: eine Lernlinie mit Station. Farben über currentColor/Tokens. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="12" className="fill-primary" />
      <path d="M8 34h12l10-20h10" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="stroke-accent" />
      <circle cx="30" cy="14" r="5.5" strokeWidth="3.5" className="fill-white stroke-primary" />
    </svg>
  )
}
