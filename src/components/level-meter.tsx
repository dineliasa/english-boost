import { cn } from '@/lib/cn'

/** 5 Segmente, gefüllt bis zur Stufe. Für Screenreader als Text. */
export function LevelMeter({ level, className }: { level: number; className?: string }) {
  return (
    <span role="img" aria-label={level === 0 ? 'Grundlagen' : `Stufe ${level} von 5`} className={cn('flex gap-1', className)}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={cn('h-2.5 flex-1 rounded-pill', s <= level ? 'bg-primary' : 'bg-muted')} />
      ))}
    </span>
  )
}
