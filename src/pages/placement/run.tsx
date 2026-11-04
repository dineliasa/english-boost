import { useLiveQuery } from 'dexie-react-hooks'
import { Pause } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ExercisePlayer } from '@/components/learning/exercise-player'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { library } from '@/content/library'
import { COMPETENCY_LABEL, PLACEMENT_AREAS, type Exercise } from '@/content/schema'
import { activePlacementSession, completePlacement, recordAttempt, sessionAttempts, toPlacementAnswer } from '@/db/repo'
import { nextStep, QUESTIONS_PER_AREA, TOTAL_QUESTIONS } from '@/engine/placement'

/**
 * Testlauf im Fokusmodus (ohne Navigation). Der Stand ergibt sich vollständig aus den
 * gespeicherten Antworten, deshalb kann der Test jederzeit unterbrochen werden.
 */
export function PlacementRunPage() {
  const navigate = useNavigate()
  const session = useLiveQuery(async () => (await activePlacementSession()) ?? null, [])
  const attempts = useLiveQuery(async () => (session ? sessionAttempts(session.id) : []), [session?.id])
  const [pending, setPending] = useState<Exercise | null>(null)
  const completing = useRef(false)

  const answers = attempts?.map(toPlacementAnswer) ?? []
  const step = attempts ? nextStep(library.exercises, answers) : null
  const finished = !!session && !!attempts && !step && !pending

  useEffect(() => {
    if (!finished || completing.current) return
    completing.current = true
    completePlacement(session!.id).then((r) => navigate(`/einstufung/ergebnis/${r.id}`, { replace: true }))
  }, [finished, session, navigate])

  if (session === null) return <Navigate to="/fortschritt/einstufung" replace />
  if (!session || !attempts) return null
  if (finished) return <p className="p-8 text-center text-fg-muted">Ergebnis wird berechnet …</p>

  const exercise = pending ?? step!.exercise
  // Bis die Antwort gespeichert ist, zählt die aktuelle Aufgabe noch nicht zu attempts
  const before = attempts.filter((a) => a.exerciseId !== exercise.id)
  const number = before.length + 1
  const areaIndex = PLACEMENT_AREAS.indexOf(exercise.competency as (typeof PLACEMENT_AREAS)[number])
  const areaNumber = before.filter((a) => a.competency === exercise.competency).length + 1

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-content flex-col px-page-x pt-[calc(env(safe-area-inset-top)+16px)]">
      <header className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-small font-semibold">
            Frage {number} von {TOTAL_QUESTIONS}
          </p>
          <Button asChild variant="ghost" size="md">
            <Link to="/">
              <Pause aria-hidden /> Pause
            </Link>
          </Button>
        </div>
        <Progress className="mt-2" value={number - 1} max={TOTAL_QUESTIONS} label="Fortschritt im Test" />
        <p className="mt-3 text-small text-fg-muted">
          Bereich {areaIndex + 1} von {PLACEMENT_AREAS.length}: <span className="font-semibold text-fg">{COMPETENCY_LABEL[exercise.competency]}</span>
          <span aria-hidden> · </span>
          {Math.min(areaNumber, QUESTIONS_PER_AREA)}/{QUESTIONS_PER_AREA}
        </p>
      </header>

      <ExercisePlayer
        key={exercise.id}
        exercise={exercise}
        nextLabel={number === TOTAL_QUESTIONS ? 'Ergebnis ansehen' : 'Nächste Frage'}
        onAnswered={async (r) => {
          setPending(exercise)
          await recordAttempt({
            sessionId: session.id,
            exercise,
            answer: r.answer,
            correct: r.verdict === 'correct',
            nearMiss: r.verdict === 'almost',
            durationMs: r.durationMs,
          })
        }}
        onNext={() => {
          setPending(null)
          window.scrollTo({ top: 0 })
        }}
      />
    </div>
  )
}
