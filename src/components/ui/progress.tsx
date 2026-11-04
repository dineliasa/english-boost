import { cn } from '@/lib/cn'

interface ProgressProps {
  value: number
  max: number
  label: string
  className?: string
  tone?: 'brand' | 'accent'
}

/** Fortschrittsbalken. Zeigt nur echte Werte; Label ist Pflicht (Screenreader). */
export function Progress({ value, max, label, className, tone = 'brand' }: ProgressProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cn('h-2.5 w-full overflow-hidden rounded-pill bg-muted', className)}
    >
      <div
        className={cn('h-full rounded-pill transition-[width] duration-300', tone === 'brand' ? 'bg-primary' : 'bg-accent')}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
