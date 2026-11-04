import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface Station {
  id: string
  label: string
  state: 'done' | 'current' | 'todo'
  hint?: string
}

/**
 * Lernlinie: Der Lernweg als Bahnlinie. Erledigte Stationen sind Lime,
 * die aktuelle Station ist hervorgehoben, offene Stationen sind grau.
 * Signature-Element des Designs.
 */
export function LearningLine({ stations, className }: { stations: Station[]; className?: string }) {
  return (
    <ol className={cn('relative', className)}>
      {stations.map((s, i) => {
        const last = i === stations.length - 1
        return (
          <li key={s.id} className="relative flex gap-4 pb-6 last:pb-0" aria-current={s.state === 'current' ? 'step' : undefined}>
            {!last && (
              <span
                aria-hidden
                className={cn('absolute left-3.25 top-7 -bottom-1 w-1.5 rounded-pill', s.state === 'done' ? 'bg-track' : 'bg-track-todo')}
              />
            )}
            <span
              aria-hidden
              className={cn(
                'relative z-10 mt-0.5 grid size-8 shrink-0 place-items-center rounded-pill border-4',
                s.state === 'done' && 'border-track bg-station-done text-fg-on-accent',
                s.state === 'current' && 'border-track bg-station ring-4 ring-accent',
                s.state === 'todo' && 'border-track-todo bg-station',
              )}
            >
              {s.state === 'done' && <Check className="size-3.5" strokeWidth={4} />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn('font-semibold', s.state === 'todo' && 'text-fg-muted')}>{s.label}</p>
              {s.hint && <p className="text-small text-fg-muted">{s.hint}</p>}
              <span className="sr-only">
                {s.state === 'done' ? 'erledigt' : s.state === 'current' ? 'aktuell' : 'offen'}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
