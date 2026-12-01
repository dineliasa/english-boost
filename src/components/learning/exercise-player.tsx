import { Check, Flag, RotateCcw, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Exercise } from '@/content/schema'
import { checkChoice, checkOrder, checkText, type Verdict } from '@/engine/answer'
import { db, newId } from '@/db/db'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import { seededShuffle } from '@/lib/format'

export interface AnswerResult {
  answer: string
  verdict: Verdict
  durationMs: number
}

interface Props {
  exercise: Exercise
  /** Wird beim Prüfen aufgerufen (zum Speichern) */
  onAnswered: (r: AnswerResult) => void | Promise<void>
  onNext: () => void
  nextLabel?: string
  /** Sprache der Aufgabe (Standard: Englisch, bei Übersetzungen Deutsch) */
  promptLang?: 'en' | 'de'
  /** Zusatz neben der Aufgabe, z. B. Vorlese-Button */
  promptAddon?: ReactNode
  /** Zusatz in der Rückmeldung, z. B. Beispielsatz */
  feedbackAddon?: ReactNode
  /**
   * Lernkontrolle: keine Rückmeldung nach der Antwort. Nach dem Speichern geht es direkt weiter (onNext),
   * die Auflösung kommt gesammelt am Ende.
   */
  deferFeedback?: boolean
  /**
   * „Fast richtig“ bei einem Tippfehler erlauben. In der Grammatik aus, weil dort ein Buchstabe
   * oft der eigentliche Fehler ist (play statt plays) und kein Schreibfehler.
   */
  allowAlmost?: boolean
}

/**
 * Zeigt genau eine Aufgabe: Eingabe → „Antwort prüfen“ → Rückmeldung mit Erklärung → „Weiter“.
 * Unterstützt Auswahl, Texteingabe und Satzbau. Bewertung ausschließlich über src/engine/answer.
 */
export function ExercisePlayer({ exercise, onAnswered, onNext, nextLabel = 'Weiter', promptLang, promptAddon, feedbackAddon, deferFeedback = false, allowAlmost = true }: Props) {
  const startedAt = useRef(Date.now())
  const [result, setResult] = useState<{ verdict: Verdict; solution: string; given: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const nextRef = useRef<HTMLButtonElement>(null)

  // Auswahl
  const [choice, setChoice] = useState<number | null>(null)
  // Text
  const [text, setText] = useState('')
  // Satzbau: Indizes der Bausteine in der gemischten Liste
  const shuffled = useMemo(() => (exercise.type === 'order' ? seededShuffle(exercise.tokens.map((t, i) => ({ t, i })), exercise.id) : []), [exercise])
  const [picked, setPicked] = useState<number[]>([])

  useEffect(() => {
    if (result) nextRef.current?.focus()
  }, [result])

  const ready =
    exercise.type === 'choice' ? choice !== null : exercise.type === 'text' ? text.trim().length > 0 : picked.length === shuffled.length

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    if (!ready || result || busy) return
    let verdict: Verdict
    let given: string
    let solution: string
    if (exercise.type === 'choice') {
      verdict = checkChoice(choice!, exercise.correctIndex)
      given = exercise.options[choice!]!
      solution = exercise.options[exercise.correctIndex]!
    } else if (exercise.type === 'text') {
      const r = checkText(text, exercise.answers, { caseSensitive: exercise.caseSensitive, allowAlmost })
      verdict = r.verdict
      given = text.trim()
      solution = verdict === 'correct' ? given : (exercise.bookForm ?? (r.verdict === 'almost' ? r.closest : exercise.answers[0]!))
    } else {
      const words = picked.map((p) => shuffled[p]!.t)
      verdict = checkOrder(words, exercise.tokens, exercise.alternatives)
      given = words.join(' ')
      solution = exercise.tokens.join(' ')
    }
    setBusy(true)
    try {
      await onAnswered({ answer: given, verdict, durationMs: Date.now() - startedAt.current })
      if (deferFeedback) {
        onNext()
        return
      }
      setResult({ verdict, solution, given })
    } finally {
      setBusy(false)
    }
  }

  const bookHint =
    exercise.type === 'text' && exercise.bookForm && result?.verdict === 'correct' &&
    checkText(result.given, [exercise.bookForm]).verdict !== 'correct'
      ? exercise.bookForm
      : null

  const parts = exercise.prompt.split('___')

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" data-exercise-id={exercise.id}>
      {exercise.context && (
        <div lang="en" className="rounded-card border border-line bg-card p-card text-body leading-relaxed">
          {exercise.context.split(/\n\n+/).map((p, i) => (
            <p key={i} className="[&+p]:mt-3">{p}</p>
          ))}
        </div>
      )}

      <div>
        <p className="text-small font-semibold text-fg-muted">{exercise.instruction}</p>
        {exercise.type === 'order' ? (
          <p className="mt-2 text-title font-semibold">{exercise.prompt}</p>
        ) : (
          <div className="mt-2 flex items-start justify-between gap-3">
          <p lang={promptLang ?? (exercise.competency === 'translation' ? 'de' : 'en')} className="text-lesson font-semibold leading-snug">
            {parts.map((p, i) => (
              <span key={i}>
                {p}
                {i < parts.length - 1 && (
                  <span className="mx-1 inline-block min-w-16 border-b-4 border-line-brand align-baseline">
                    <span className="sr-only" lang="de">Lücke</span>
                    <span aria-hidden>&nbsp;</span>
                  </span>
                )}
              </span>
            ))}
          </p>
          {promptAddon}
          </div>
        )}
      </div>

      {exercise.type === 'choice' && (
        <div role="radiogroup" aria-label="Antwortmöglichkeiten" className="flex flex-col gap-3">
          {exercise.options.map((o, i) => {
            const selected = choice === i
            const isSolution = result && i === exercise.correctIndex
            const isWrongPick = result && selected && i !== exercise.correctIndex
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!!result}
                onClick={() => setChoice(i)}
                lang={/[äöüß]/i.test(o) || exercise.competency === 'vocabulary' && exercise.instruction.includes('bedeutet') ? 'de' : 'en'}
                className={cn(
                  'flex min-h-14 items-center justify-between gap-3 rounded-control border-2 bg-card px-4 py-3 text-left text-body font-medium transition-colors',
                  !result && (selected ? 'border-line-brand bg-brand-subtle' : 'border-line hover:border-line-strong'),
                  isSolution && 'border-correct bg-correct-surface text-correct',
                  isWrongPick && 'border-wrong bg-wrong-surface text-wrong',
                  result && !isSolution && !isWrongPick && 'border-line opacity-60',
                )}
              >
                <span>{o}</span>
                {isSolution && <Check className="size-5 shrink-0" aria-label="richtige Lösung" />}
                {isWrongPick && <X className="size-5 shrink-0" aria-label="deine Auswahl" />}
              </button>
            )
          })}
        </div>
      )}

      {exercise.type === 'text' && (
        <div>
          <label htmlFor={`in-${exercise.id}`} className="sr-only">
            Deine Antwort
          </label>
          <input
            id={`in-${exercise.id}`}
            lang="en"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!!result}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder="Deine Antwort"
            className={cn(
              'min-h-14 w-full rounded-control border-2 bg-card px-4 text-lesson font-medium outline-none placeholder:text-fg-muted placeholder:font-normal focus-visible:border-line-brand',
              !result && 'border-line-strong',
              result?.verdict === 'correct' && 'border-correct',
              result?.verdict === 'almost' && 'border-almost',
              result?.verdict === 'wrong' && 'border-wrong',
            )}
          />
        </div>
      )}

      {exercise.type === 'order' && (
        <div className="flex flex-col gap-4">
          <div
            lang="en"
            aria-label="Dein Satz"
            className={cn(
              'flex min-h-16 flex-wrap items-center gap-2 rounded-control border-2 border-dashed bg-card p-3',
              !result && 'border-line-strong',
              result?.verdict === 'correct' && 'border-correct border-solid',
              result?.verdict === 'wrong' && 'border-wrong border-solid',
            )}
          >
            {picked.length === 0 && <span className="px-1 text-small text-fg-muted">Tippe die Wörter in der richtigen Reihenfolge an.</span>}
            {picked.map((p, pos) => (
              <button
                key={p}
                type="button"
                disabled={!!result}
                onClick={() => setPicked(picked.filter((_, k) => k !== pos))}
                className="min-h-touch rounded-control bg-primary px-3.5 text-body font-semibold text-fg-on-inverse"
                aria-label={`${shuffled[p]!.t}, entfernen`}
              >
                {shuffled[p]!.t}
              </button>
            ))}
          </div>
          <div lang="en" className="flex flex-wrap gap-2" aria-label="Wörter">
            {shuffled.map((s, k) =>
              picked.includes(k) ? (
                <span key={k} aria-hidden className="min-h-touch rounded-control border-2 border-dashed border-line px-3.5 text-body opacity-0">
                  {s.t}
                </span>
              ) : (
                <button
                  key={k}
                  type="button"
                  disabled={!!result}
                  onClick={() => setPicked([...picked, k])}
                  className="min-h-touch rounded-control border-2 border-line-strong bg-card px-3.5 text-body font-semibold hover:border-line-brand"
                >
                  {s.t}
                </button>
              ),
            )}
          </div>
          {!result && picked.length > 0 && (
            <Button variant="ghost" className="self-start" onClick={() => setPicked([])}>
              <RotateCcw aria-hidden /> Neu anfangen
            </Button>
          )}
        </div>
      )}

      {/* Rückmeldung und Weiter-Button bleiben unten immer gemeinsam sichtbar */}
      <div className="sticky bottom-0 -mx-page-x mt-auto flex flex-col gap-3 border-t border-line bg-page px-page-x pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3">
        <div aria-live="polite" className="empty:hidden">
          {result && <Feedback verdict={result.verdict} solution={result.solution} explanation={exercise.explanation} bookHint={bookHint} showSolution={exercise.type !== 'choice' && result.verdict !== 'correct'} addon={feedbackAddon} />}
        </div>
        {!result ? (
          <Button type="submit" size="lg" block disabled={!ready || busy}>
            {deferFeedback ? nextLabel : 'Antwort prüfen'}
          </Button>
        ) : (
          <>
            <Button ref={nextRef} type="button" size="lg" variant="accent" block onClick={onNext}>
              {nextLabel}
            </Button>
            <ReportButton exerciseId={exercise.id} />
          </>
        )}
      </div>
    </form>
  )
}

function Feedback({ verdict, solution, explanation, bookHint, showSolution, addon }: { verdict: Verdict; solution: string; explanation: string; bookHint: string | null; showSolution: boolean; addon?: ReactNode }) {
  const styles = {
    correct: { box: 'bg-correct-surface text-correct', title: 'Richtig!' },
    almost: { box: 'bg-almost-surface text-almost', title: 'Fast! Achte auf die Schreibung.' },
    wrong: { box: 'bg-wrong-surface text-wrong', title: 'Noch nicht ganz.' },
  }[verdict]
  return (
    <div className={cn('rounded-control p-4', styles.box)}>
      <p className="font-bold">{styles.title}</p>
      {showSolution && (
        <p className="mt-1">
          Richtig ist: <strong lang="en">{solution}</strong>
        </p>
      )}
      <p className="mt-1 text-small">{explanation}</p>
      {bookHint && (
        <p className="mt-1 text-small">
          In deinem Buch steht: <strong lang="en">{bookHint}</strong>
        </p>
      )}
      {addon}
    </div>
  )
}

/** „Aufgabe melden“: speichert einen Hinweis lokal, die Eltern sehen ihn im Elternbereich. */
function ReportButton({ exerciseId }: { exerciseId: string }) {
  const [sent, setSent] = useState(false)
  return (
    <Button
      variant="ghost"
      className="self-center text-fg-muted"
      disabled={sent}
      onClick={async () => {
        await db.reports.add({ id: newId(), exerciseId, note: '', createdAt: Date.now(), resolved: false })
        setSent(true)
      }}
    >
      <Flag aria-hidden /> {sent ? 'Danke, gemeldet.' : 'Stimmt hier etwas nicht? Melden'}
    </Button>
  )
}
