import { ArrowRight, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ExercisePlayer } from '@/components/learning/exercise-player'
import { SolutionList, type GivenAnswer } from '@/components/learning/solution-list'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { activeExam, EXAMS, type Exam } from '@/content/exams'
import { finishSession, recordAttempt, startSession } from '@/db/repo'
import { probeExercises } from '@/lib/exam-data'
import { useProfile } from '@/lib/hooks'

/** Probearbeit: wie eine Lernkontrolle, Auflösung und Auswertung nach Bereichen erst am Ende. */
export function ExamProbePage() {
  const profile = useProfile()
  const [round, setRound] = useState(0)
  // Auch nach dem Termin noch erreichbar (z. B. aus dem Verlauf), dann die letzte Arbeit
  const exam = activeExam(Date.now())?.exam ?? EXAMS.at(-1)
  if (!profile) return null
  if (!exam) return <p className="p-page-x">Gerade keine Probearbeit.</p>
  return <Run key={`${exam.id}:${round}`} exam={exam} onAgain={() => setRound((r) => r + 1)} />
}

function Run({ exam, onAgain }: { exam: Exam; onAgain: () => void }) {
  const exercises = useMemo(() => probeExercises(exam), [exam])
  const [index, setIndex] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [answers, setAnswers] = useState<GivenAnswer[]>([])
  const done = index >= exercises.length
  const item = exercises[index]

  useEffect(() => {
    if (done && sessionId) void finishSession(sessionId)
  }, [done, sessionId])

  async function ensureSession(): Promise<string> {
    if (sessionId) return sessionId
    const sid = await startSession('exam', exam.id)
    setSessionId(sid)
    return sid
  }

  const sectionOf = (i: number) => exam.sections.find((s) => exercises[i] && s.match(exercises[i]!))

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-content flex-col px-page-x pt-[calc(env(safe-area-inset-top)+16px)] pb-12">
      <header className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-small font-semibold">
            Probearbeit
            {!done && (
              <>
                {' '}
                · <span className="whitespace-nowrap">{index + 1} von {exercises.length}</span>
              </>
            )}
          </p>
          <Button asChild variant="ghost">
            <Link to="/arbeit">
              <X aria-hidden /> {done ? 'Schließen' : 'Abbrechen'}
            </Link>
          </Button>
        </div>
        <Progress className="mt-2" value={Math.min(index, exercises.length)} max={Math.max(exercises.length, 1)} label="Fortschritt" tone="accent" />
        {!done && index === 0 && (
          <p className="mt-3 text-small text-fg-muted">
            {exercises.length} Aufgaben, wie in einer echten Arbeit. Du siehst erst am Ende, was richtig war. Nimm dir etwa 30 Minuten Ruhe.
          </p>
        )}
        {!done && sectionOf(index) && (index === 0 || sectionOf(index) !== sectionOf(index - 1)) && (
          <p className="mt-3">
            <Badge tone="brand">{sectionOf(index)!.label}</Badge>
          </p>
        )}
      </header>

      {done ? (
        <ProbeResult exam={exam} answers={answers} onAgain={onAgain} />
      ) : (
        item && (
          <ExercisePlayer
            key={item.id}
            exercise={item}
            deferFeedback
            allowAlmost={false}
            promptLang={item.instruction.includes('auf Englisch') || item.type === 'order' ? 'de' : undefined}
            nextLabel={index === exercises.length - 1 ? 'Abgeben' : 'Weiter'}
            onAnswered={async (r) => {
              const sid = await ensureSession()
              const correct = r.verdict === 'correct'
              await recordAttempt({ sessionId: sid, exercise: item, answer: r.answer, correct, nearMiss: r.verdict === 'almost', durationMs: r.durationMs })
              setAnswers((a) => [...a, { exercise: item, answer: r.answer, correct }])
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

function ProbeResult({ exam, answers, onAgain }: { exam: Exam; answers: GivenAnswer[]; onAgain: () => void }) {
  const right = answers.filter((a) => a.correct).length
  const sections = exam.sections
    .map((s) => {
      const mine = answers.filter((a) => s.match(a.exercise))
      return { ...s, correct: mine.filter((a) => a.correct).length, total: mine.length }
    })
    .filter((s) => s.total > 0)
  const weak = sections.filter((s) => s.correct / s.total < 0.8)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-display">Abgegeben!</h1>
        <p className="mt-2 text-fg-muted">
          {right} von {answers.length} richtig.{' '}
          {weak.length === 0
            ? 'Alle Bereiche sitzen gut. Morgen nur noch kurz wiederholen.'
            : `Üb noch einmal: ${weak.map((s) => s.label).join(', ')}.`}
        </p>
      </div>

      <Card aria-labelledby="by-section">
        <CardTitle id="by-section">Nach Bereich</CardTitle>
        <ul className="mt-3 flex flex-col divide-y divide-line">
          {sections.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-3">
              <span>{s.label}</span>
              <span className="flex items-center gap-3">
                {s.correct / s.total < 0.8 && (
                  <Link to={s.practiceTo} className="min-h-touch content-center text-small font-semibold underline underline-offset-4">
                    Üben
                  </Link>
                )}
                <Badge className="shrink-0 whitespace-nowrap" tone={s.correct === s.total ? 'correct' : s.correct / s.total >= 0.8 ? 'brand' : 'almost'}>
                  {s.correct} von {s.total}
                </Badge>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card aria-labelledby="solutions">
        <CardTitle id="solutions">Die Auflösung</CardTitle>
        <SolutionList answers={answers} />
      </Card>

      <div className="flex flex-col gap-3">
        <Button asChild size="lg" variant="accent" block>
          <Link to="/arbeit">
            Zurück zum Plan <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button size="lg" variant="secondary" block onClick={onAgain}>
          Probearbeit wiederholen
        </Button>
      </div>
    </div>
  )
}
