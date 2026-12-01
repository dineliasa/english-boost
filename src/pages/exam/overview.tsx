import { ArrowRight, Check, CircleDashed } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { activeExam, dayStart, daysBetween, todayIndex, type ActiveExam, type Exam } from '@/content/exams'
import { feedbackKey, useLocalValue, useStepDone } from '@/lib/exam-data'
import { cn } from '@/lib/cn'

const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' })
export const examDateLabel = (exam: Exam) => weekday.format(dayStart(exam.date))

export function countdownLabel(a: ActiveExam): string {
  if (a.phase === 'today') return 'Heute ist die Arbeit'
  if (a.phase === 'after') return 'Die Arbeit ist geschrieben'
  return a.daysLeft === 1 ? 'Morgen ist die Arbeit' : `Noch ${a.daysLeft} Tage`
}

export function ExamPage() {
  const active = activeExam(Date.now())
  if (!active) {
    return (
      <div>
        <PageHeader eyebrow="Klassenarbeit" title="Gerade keine Arbeit">
          <p>Sobald eine Englischarbeit ansteht, findest du hier deinen Lernplan und eine Probearbeit.</p>
        </PageHeader>
        <Button asChild variant="secondary">
          <Link to="/">Zur Startseite</Link>
        </Button>
      </div>
    )
  }
  return <ActiveExamView active={active} />
}

function ActiveExamView({ active }: { active: ActiveExam }) {
  const { exam, phase } = active
  const { isDone, state } = useStepDone(exam)
  const now = Date.now()
  const current = todayIndex(exam, now)

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-card bg-inverse p-card text-fg-on-inverse shadow-raised" aria-labelledby="exam-title">
        <p className="text-small font-semibold text-fg-on-inverse-muted">Klassenarbeit · {examDateLabel(exam)}</p>
        <h1 id="exam-title" className="mt-1 text-display">
          {countdownLabel(active)}
        </h1>
        <p className="mt-2 text-small text-fg-on-inverse-muted">{exam.focusDe}</p>
      </section>

      {phase === 'after' ? (
        <AfterExam exam={exam} />
      ) : (
        <>
          <section aria-labelledby="plan-title" className="flex flex-col gap-3">
            <h2 id="plan-title" className="text-heading">
              Dein Plan
            </h2>
            <ol className="flex flex-col gap-3">
              {exam.plan.map((day, i) => {
                const past = daysBetween(now, dayStart(day.date)) < 0
                const isToday = i === current
                const doneCount = day.steps.filter((s) => isDone(s, day.date)).length
                return (
                  <li key={day.date}>
                    <Card className={cn(isToday && 'border-2 border-line-brand')} aria-current={isToday ? 'date' : undefined}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-small font-semibold text-fg-muted">{weekday.format(dayStart(day.date))}</p>
                          <CardTitle className="mt-0.5">{day.title}</CardTitle>
                        </div>
                        {isToday ? (
                          <Badge tone="accent" className="shrink-0">Heute</Badge>
                        ) : (
                          doneCount === day.steps.length && <Badge tone="correct" className="shrink-0">Erledigt</Badge>
                        )}
                      </div>
                      {(isToday || !past || doneCount < day.steps.length) && (
                        <ul className="mt-3 flex flex-col divide-y divide-line">
                          {day.steps.map((step) => {
                            const done = isDone(step, day.date)
                            return (
                              <li key={step.label}>
                                <Link to={step.to} className="flex min-h-touch items-center gap-3 py-2">
                                  <span className={cn('grid size-6 shrink-0 place-items-center rounded-pill', done ? 'bg-correct-surface text-correct' : 'text-fg-muted')}>
                                    {done ? <Check className="size-4" aria-hidden /> : <CircleDashed className="size-5" aria-hidden />}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className={cn('block font-semibold', done && 'text-fg-muted')}>{step.label}</span>
                                    <span className="text-small text-fg-muted">
                                      {done ? 'Erledigt' : `etwa ${step.minutes} Min.`}
                                    </span>
                                  </span>
                                  <ArrowRight className="size-5 shrink-0 text-fg-muted" aria-hidden />
                                </Link>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                      {isToday && day.note && <p className="mt-3 text-small text-fg-muted">{day.note}</p>}
                    </Card>
                  </li>
                )
              })}
            </ol>
          </section>

          {state?.probe && (
            <Card aria-labelledby="probe-title">
              <div className="flex items-center justify-between gap-3">
                <CardTitle id="probe-title">Deine Probearbeit</CardTitle>
                <Badge tone={state.probe.correct / state.probe.total >= 0.8 ? 'correct' : 'almost'} className="shrink-0">
                  {state.probe.correct} von {state.probe.total}
                </Badge>
              </div>
              <ul className="mt-3 flex flex-col divide-y divide-line">
                {state.probe.sections.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                    <span>{s.label}</span>
                    {s.correct < s.total ? (
                      <Link to={s.practiceTo} className="min-h-touch content-center text-small font-semibold underline underline-offset-4">
                        {s.correct} von {s.total} · üben
                      </Link>
                    ) : (
                      <Badge tone="correct">{s.correct} von {s.total}</Badge>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

const HARD_OPTIONS = ['Vokabeln', 'Relativsätze', 'Contact clauses', 'Past Progressive', 'Simple Past', 'Lesen', 'Hören', 'Text schreiben', 'Zeit hat nicht gereicht']

interface Feedback {
  hard: string[]
  note: string
  savedAt?: number
}

/** Nach der Arbeit: nur „Was war schwer?“, keine Note (Antwort 4 vom 01.12.2026). */
function AfterExam({ exam }: { exam: Exam }) {
  const [saved, setSaved] = useLocalValue<Feedback>(feedbackKey(exam), { hard: [], note: '' })
  const [draft, setDraft] = useLocalValue<Feedback>(`${feedbackKey(exam)}.draft`, saved)
  const toggle = (o: string) => setDraft({ ...draft, hard: draft.hard.includes(o) ? draft.hard.filter((h) => h !== o) : [...draft.hard, o] })

  return (
    <Card aria-labelledby="hard-title">
      <CardTitle id="hard-title">Was war schwer?</CardTitle>
      <p className="mt-1 text-small text-fg-muted">Tipp alles an, was dir schwergefallen ist. Das bleibt nur auf deinem Handy.</p>
      <fieldset className="mt-4">
        <legend className="sr-only">Schwere Bereiche</legend>
        <div className="flex flex-wrap gap-2">
          {HARD_OPTIONS.map((o) => {
            const on = draft.hard.includes(o)
            return (
              <button
                key={o}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(o)}
                className={cn(
                  'min-h-touch rounded-pill border-2 px-4 text-small font-semibold outline-none focus-visible:border-line-brand',
                  on ? 'border-line-brand bg-brand-subtle' : 'border-line-strong bg-card',
                )}
              >
                {on && <Check className="mr-1 inline size-4" aria-hidden />}
                {o}
              </button>
            )
          })}
        </div>
      </fieldset>
      <label className="mt-4 block">
        <span className="text-small font-semibold">Noch etwas? (freiwillig)</span>
        <textarea
          value={draft.note}
          onChange={(e) => setDraft({ ...draft, note: e.target.value.slice(0, 500) })}
          rows={3}
          className="mt-1 w-full rounded-control border-2 border-line-strong bg-card p-3 text-body outline-none focus-visible:border-line-brand"
        />
      </label>
      <Button className="mt-4" variant="accent" block onClick={() => setSaved({ ...draft, savedAt: Date.now() })}>
        Speichern
      </Button>
      {saved.savedAt && <p role="status" className="mt-2 text-small text-fg-muted">Gespeichert. Danke!</p>}
    </Card>
  )
}
