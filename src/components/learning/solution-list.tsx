import { Check, X } from 'lucide-react'
import type { Exercise } from '@/content/schema'
import { solutionOf } from '@/engine/grammar'
import { cn } from '@/lib/cn'

export interface GivenAnswer {
  exercise: Exercise
  answer: string
  correct: boolean
}

/** Auflösung nach Lernkontrolle oder Probearbeit: jede Frage mit Haken oder Kreuz, eigene Antwort, Lösung, Erklärung. */
export function SolutionList({ answers }: { answers: readonly GivenAnswer[] }) {
  return (
    <ol className="mt-3 flex flex-col divide-y divide-line">
      {answers.map((a, i) => (
        <li key={a.exercise.id} className="py-4">
          <p className="flex items-start gap-2">
            <span className={cn('mt-0.5 grid size-6 shrink-0 place-items-center rounded-pill', a.correct ? 'bg-correct-surface text-correct' : 'bg-wrong-surface text-wrong')}>
              {a.correct ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
            </span>
            <span className="sr-only">{a.correct ? 'Richtig:' : 'Falsch:'}</span>
            <span>
              <span className="text-small text-fg-muted">Frage {i + 1}</span>
              <span lang="en" className="block font-semibold">{a.exercise.prompt.replace('___', '…')}</span>
            </span>
          </p>
          <div className="mt-2 pl-8 text-small">
            {!a.correct && (
              <p>
                Deine Antwort: <span lang="en" className="font-semibold">{a.answer || '(leer)'}</span>
              </p>
            )}
            <p>
              Richtig: <span lang="en" className="font-semibold">{solutionOf(a.exercise)}</span>
            </p>
            {!a.correct && <p className="mt-1 text-fg-muted">{a.exercise.explanation}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}
