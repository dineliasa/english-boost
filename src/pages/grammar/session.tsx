import { ArrowRight, Check, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ExercisePlayer } from '@/components/learning/exercise-player'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { getExercise } from '@/content/library'
import type { Exercise, GrammarModule } from '@/content/schema'
import { finishSession, recordAttempt, startSession } from '@/db/repo'
import { evaluateCheck, passMark, solutionOf } from '@/engine/grammar'
import { getModule } from '@/lib/grammar-data'
import { useProfile } from '@/lib/hooks'
import { cn } from '@/lib/cn'

type Mode = 'practice' | 'check'

interface Item {
  exercise: Exercise
  /** Wiederholung einer falsch beantworteten Übung, zählt nicht */
  retry: boolean
}

interface Answer {
  exercise: Exercise
  answer: string
  correct: boolean
}

/** Üben (Rückmeldung sofort, Falsches kommt am Ende noch einmal) oder Lernkontrolle (Auflösung am Ende). */
export function GrammarSessionPage({ mode }: { mode: Mode }) {
  const { id = '' } = useParams()
  const profile = useProfile()
  const module = getModule(id)
  const [round, setRound] = useState(0)
  if (!profile) return null
  if (!module) return <p className="p-page-x">Thema nicht gefunden.</p>
  return <Run key={`${module.id}:${mode}:${round}`} module={module} mode={mode} onAgain={() => setRound((r) => r + 1)} />
}

function Run({ module, mode, onAgain }: { module: GrammarModule; mode: Mode; onAgain: () => void }) {
  const navigate = useNavigate()
  const ids = mode === 'practice' ? module.practice : module.check
  const initial = useMemo(() => ids.map((i) => getExercise(i)).filter((e): e is Exercise => !!e).map((exercise) => ({ exercise, retry: false })), [ids])
  const [queue, setQueue] = useState<Item[]>(initial)
  const [index, setIndex] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Answer[]>([])

  const done = index >= queue.length

  // Sitzung abschließen, sobald die letzte Aufgabe beantwortet ist
  useEffect(() => {
    if (done && sessionId) void finishSession(sessionId)
  }, [done, sessionId])
  const item = queue[index]
  const firstRound = initial.length
  const back = `/grammatik/${module.id}`

  async function ensureSession(): Promise<string> {
    if (sessionId) return sessionId
    const sid = await startSession('grammar', module.id)
    setSessionId(sid)
    return sid
  }

  const position = item?.retry ? 'Noch einmal' : `${Math.min(index + 1, firstRound)} von ${firstRound}`

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-content flex-col px-page-x pt-[calc(env(safe-area-inset-top)+16px)]">
      <header className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-small font-semibold">
            {mode === 'check' ? 'Lernkontrolle' : 'Üben'}: {module.titleDe}
            {!done && <> · <span className="whitespace-nowrap">{position}</span></>}
          </p>
          <Button asChild variant="ghost">
            <Link to={back} onClick={() => sessionId && finishSession(sessionId)}>
              <X aria-hidden /> Beenden
            </Link>
          </Button>
        </div>
        <Progress className="mt-2" value={Math.min(index, queue.length)} max={Math.max(queue.length, 1)} label="Fortschritt" tone="accent" />
        {mode === 'check' && index === 0 && (
          <p className="mt-3 text-small text-fg-muted">Du siehst erst am Ende, was richtig war. Ab {passMark(module.check.length)} richtigen ist das Thema geschafft.</p>
        )}
      </header>

      {done ? (
        mode === 'practice' ? (
          <PracticeSummary module={module} answers={answers} onAgain={onAgain} />
        ) : (
          <CheckResult module={module} answers={answers} onAgain={onAgain} onBack={() => navigate(back)} />
        )
      ) : (
        item && (
          <ExercisePlayer
            key={`${item.exercise.id}:${index}`}
            exercise={item.exercise}
            deferFeedback={mode === 'check'}
            allowAlmost={false}
            nextLabel={index === queue.length - 1 ? (mode === 'check' ? 'Abgeben' : 'Fertig') : mode === 'check' ? 'Weiter' : 'Nächste Aufgabe'}
            onAnswered={async (r) => {
              const sid = await ensureSession()
              const correct = r.verdict === 'correct'
              await recordAttempt({ sessionId: sid, exercise: item.exercise, answer: r.answer, correct, nearMiss: r.verdict === 'almost', durationMs: r.durationMs })
              if (!item.retry) setAnswers((a) => [...a, { exercise: item.exercise, answer: r.answer, correct }])
              if (mode === 'practice' && !correct && !item.retry) setQueue((q) => [...q, { ...item, retry: true }])
            }}
            onNext={() => {
              setIndex((i) => i + 1)
              window.scrollTo({ top: 0 })
            }}
          />
        )
      )}
    </div>
  )
}

function PracticeSummary({ module, answers, onAgain }: { module: GrammarModule; answers: Answer[]; onAgain: () => void }) {
  const right = answers.filter((a) => a.correct).length
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-display">Gut geübt!</h1>
        <p className="mt-2 text-fg-muted">
          {right} von {answers.length} Aufgaben beim ersten Versuch richtig.
          {right < answers.length && ' Die anderen hast du am Ende noch einmal gemacht.'}
        </p>
      </div>
      <Card>
        <CardTitle>Bereit für die Lernkontrolle?</CardTitle>
        <p className="mt-2 text-fg-muted">
          {module.check.length} neue Fragen zu „{module.titleDe}“. Ab {passMark(module.check.length)} richtigen ist das Thema geschafft.
        </p>
      </Card>
      <div className="flex flex-col gap-3">
        <Button asChild size="lg" variant="accent" block>
          <Link to={`/grammatik/${module.id}/kontrolle`}>
            Zur Lernkontrolle <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button size="lg" variant="secondary" block onClick={onAgain}>
          Noch mal üben
        </Button>
        <Button asChild size="lg" variant="ghost" block>
          <Link to={`/grammatik/${module.id}`}>Zurück zum Thema</Link>
        </Button>
      </div>
    </div>
  )
}

function CheckResult({ module, answers, onAgain, onBack }: { module: GrammarModule; answers: Answer[]; onAgain: () => void; onBack: () => void }) {
  const exercises = new Map(answers.map((a) => [a.exercise.id, a.exercise]))
  const ev = evaluateCheck(module, exercises, new Map(answers.map((a) => [a.exercise.id, a.correct])))
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-display">{ev.passed ? 'Geschafft!' : 'Noch nicht ganz'}</h1>
        <p className="mt-2 text-fg-muted">
          {ev.correct} von {ev.total} richtig.{' '}
          {ev.passed
            ? `Das Thema „${module.titleDe}“ sitzt.`
            : `Zum Bestehen brauchst du ${passMark(ev.total)}. Schau dir unten an, was noch hakt, und übe gezielt.`}
        </p>
      </div>

      <Card aria-labelledby="by-tag">
        <CardTitle id="by-tag">Nach Fehlerart</CardTitle>
        <ul className="mt-3 flex flex-col divide-y divide-line">
          {ev.byTag.map((t) => (
            <li key={t.tag} className="flex items-center justify-between gap-3 py-3">
              <span>{t.label}</span>
              <Badge className="shrink-0 whitespace-nowrap" tone={t.wrong === 0 ? 'correct' : 'almost'}>
                {t.total - t.wrong} von {t.total}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Card aria-labelledby="solutions">
        <CardTitle id="solutions">Die Auflösung</CardTitle>
        <ol className="mt-3 flex flex-col divide-y divide-line">
          {answers.map((a, i) => (
            <li key={a.exercise.id} className="py-4">
              <p className="flex items-start gap-2">
                <span
                  className={cn('mt-0.5 grid size-6 shrink-0 place-items-center rounded-pill', a.correct ? 'bg-correct-surface text-correct' : 'bg-wrong-surface text-wrong')}
                >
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
                    Deine Antwort: <span lang="en" className="font-semibold">{a.answer}</span>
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
      </Card>

      <div className="flex flex-col gap-3">
        {ev.passed ? (
          <>
            <Button asChild size="lg" variant="accent" block>
              <Link to="/grammatik">
                Zur Grammatik-Übersicht <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" block onClick={onBack}>
              Zurück zum Thema
            </Button>
          </>
        ) : (
          <>
            <Button asChild size="lg" variant="accent" block>
              <Link to={`/grammatik/${module.id}/ueben`}>
                Noch mal üben <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" block onClick={onAgain}>
              Lernkontrolle wiederholen
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
