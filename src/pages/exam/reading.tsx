import { ArrowRight, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ExercisePlayer } from '@/components/learning/exercise-player'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { getExercise, library } from '@/content/library'
import type { Exercise, ReadingText } from '@/content/schema'
import { finishSession, recordAttempt, startSession } from '@/db/repo'
import { useProfile } from '@/lib/hooks'

/** Leseverstehen zur Klassenarbeit: Text oben, Fragen darunter mit sofortiger Rückmeldung (ADR 025). */
export function ExamReadingPage() {
  const { id } = useParams()
  const profile = useProfile()
  const [round, setRound] = useState(0)
  const text = library.reading.find((t) => t.id === id)
  if (!profile) return null
  if (!text) return <p className="p-page-x">Diesen Lesetext gibt es nicht.</p>
  return <Run key={`${text.id}:${round}`} text={text} onAgain={() => setRound((r) => r + 1)} />
}

function Run({ text, onAgain }: { text: ReadingText; onAgain: () => void }) {
  const [params] = useSearchParams()
  const back = params.get('zurueck') === 'ueben' ? '/ueben' : '/arbeit'
  const questions = useMemo(() => text.questions.map(getExercise).filter((e): e is Exercise => !!e), [text])
  const [index, setIndex] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [right, setRight] = useState(0)
  const done = index >= questions.length
  const item = questions[index]

  useEffect(() => {
    if (done && sessionId) void finishSession(sessionId)
  }, [done, sessionId])

  async function ensureSession(): Promise<string> {
    if (sessionId) return sessionId
    const sid = await startSession('reading', text.id)
    setSessionId(sid)
    return sid
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-content flex-col px-page-x pt-[calc(env(safe-area-inset-top)+16px)] pb-12">
      <header className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-small font-semibold">
            Lesen
            {!done && (
              <>
                {' '}
                · <span className="whitespace-nowrap">Frage {index + 1} von {questions.length}</span>
              </>
            )}
          </p>
          <Button asChild variant="ghost">
            <Link to={back}>
              <X aria-hidden /> {done ? 'Schließen' : 'Abbrechen'}
            </Link>
          </Button>
        </div>
        <Progress className="mt-2" value={Math.min(index, questions.length)} max={Math.max(questions.length, 1)} label="Fortschritt" tone="accent" />
        {index === 0 && !done && <p className="mt-3 text-small text-fg-muted">Lies den Text in Ruhe. Du kannst bei jeder Frage wieder nachlesen.</p>}
      </header>

      <Card aria-labelledby="reading-title" className="mb-6">
        <CardTitle id="reading-title" lang="en">
          {text.title}
        </CardTitle>
        <div lang="en" className="mt-3 text-body leading-relaxed">
          {text.body.map((p, i) => (
            <p key={i} className="[&+p]:mt-3">
              {p}
            </p>
          ))}
        </div>
        {text.glossary.length > 0 && (
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-line pt-3 text-small">
            {text.glossary.map((g) => (
              <div key={g.en} className="contents">
                <dt lang="en" className="font-semibold">
                  {g.en}
                </dt>
                <dd className="text-fg-muted">{g.de}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>

      {done ? (
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="text-display">Geschafft!</h1>
            <p className="mt-2 text-fg-muted">
              {right} von {questions.length} richtig.{' '}
              {right === questions.length ? 'Du hast alles gefunden.' : 'Lies die Stellen, bei denen es nicht geklappt hat, noch einmal nach.'}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button asChild size="lg" variant="accent" block>
              <Link to={back}>
                Fertig <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" block onClick={onAgain}>
              Noch einmal
            </Button>
          </div>
        </div>
      ) : (
        item && (
          <ExercisePlayer
            key={item.id}
            exercise={item}
            allowAlmost={false}
            nextLabel={index === questions.length - 1 ? 'Fertig' : 'Nächste Frage'}
            onAnswered={async (r) => {
              const sid = await ensureSession()
              const correct = r.verdict === 'correct'
              await recordAttempt({ sessionId: sid, exercise: item, answer: r.answer, correct, nearMiss: false, durationMs: r.durationMs })
              if (correct) setRight((n) => n + 1)
            }}
            onNext={() => setIndex((i) => i + 1)}
          />
        )
      )}
    </div>
  )
}
