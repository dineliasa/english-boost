import { ArrowRight, Check, CircleDashed } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { activeExam, EXAMS, type Exam } from '@/content/exams'
import { library } from '@/content/library'
import type { WritingTask } from '@/content/schema'
import { db, newId } from '@/db/db'
import { draftKey, useLocalValue } from '@/lib/exam-data'
import { cn } from '@/lib/cn'
import { countWords, usesStructure } from '@/engine/writing'

interface Draft {
  text: string
  checked: string[]
}

export function ExamWritingPage() {
  const exam = activeExam(Date.now())?.exam ?? EXAMS.at(-1)
  const task = exam && library.writing.find((w) => w.id === exam.writingTaskId)
  if (!exam || !task) return <p>Gerade keine Schreibaufgabe.</p>
  return <Writing exam={exam} task={task} />
}

function Writing({ exam, task }: { exam: Exam; task: WritingTask }) {
  const [draft, setDraft] = useLocalValue<Draft>(draftKey(exam), { text: '', checked: [] })
  const [finished, setFinished] = useState(false)
  const words = countWords(draft.text)
  const inRange = words >= task.minWords && words <= task.maxWords

  async function submit() {
    await db.writing.add({ id: newId(), taskId: task.id, originalText: draft.text, findings: [], checklistDone: draft.checked, createdAt: Date.now() })
    setFinished(true)
    window.scrollTo({ top: 0 })
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Schreibaufgabe" title="Gut geschrieben!">
          <p>Vergleich deinen Text mit dem Beispiel. Es gibt nicht die eine richtige Lösung, aber du siehst, wie man die Grammatik einbauen kann.</p>
        </PageHeader>
        <Card aria-labelledby="mine">
          <CardTitle id="mine">Dein Text</CardTitle>
          <p lang="en" className="mt-2 whitespace-pre-wrap">{draft.text}</p>
          <p className="mt-2 text-small text-fg-muted">{words} Wörter</p>
        </Card>
        <Card aria-labelledby="model">
          <CardTitle id="model">Ein Beispieltext</CardTitle>
          <p lang="en" className="mt-2 text-lesson leading-relaxed">{task.modelAnswer}</p>
        </Card>
        <div className="flex flex-col gap-3">
          <Button asChild size="lg" variant="accent" block>
            <Link to="/arbeit">
              Zurück zum Plan <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button size="lg" variant="secondary" block onClick={() => setFinished(false)}>
            Text weiter bearbeiten
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Schreibaufgabe" title={task.title}>
        <p>{task.instructionDe}</p>
      </PageHeader>

      <label className="block">
        <span className="text-small font-semibold">Dein Text ({task.minWords} bis {task.maxWords} Wörter)</span>
        <textarea
          lang="en"
          spellCheck={false}
          autoCapitalize="sentences"
          value={draft.text}
          onChange={(e) => setDraft({ ...draft, text: e.target.value.slice(0, 2000) })}
          rows={10}
          className="mt-1 w-full rounded-control border-2 border-line-strong bg-card p-3 text-body outline-none focus-visible:border-line-brand"
          aria-describedby="word-count"
        />
        <span id="word-count" className="mt-1 flex items-center gap-2 text-small text-fg-muted" aria-live="polite">
          <Badge tone={inRange ? 'correct' : words > task.maxWords ? 'almost' : 'neutral'}>{words} Wörter</Badge>
          {words < task.minWords ? `noch ${task.minWords - words} bis zum Ziel` : words > task.maxWords ? 'etwas zu lang' : 'passt'}
        </span>
      </label>

      <Card aria-labelledby="must">
        <CardTitle id="must">Darin sollte vorkommen</CardTitle>
        <ul className="mt-3 flex flex-col gap-2">
          {task.mustUse.map((m) => {
            const ok = usesStructure(draft.text, m)
            return (
              <li key={m} className="flex items-center gap-2">
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-pill', ok ? 'bg-correct-surface text-correct' : 'text-fg-muted')}>
                  {ok ? <Check className="size-4" aria-hidden /> : <CircleDashed className="size-5" aria-hidden />}
                </span>
                <span lang="en" className="font-semibold">{m}</span>
                <span className="sr-only">{ok ? 'kommt vor' : 'fehlt noch'}</span>
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-small text-fg-muted">Die App prüft nur, ob die Wörter vorkommen, nicht ob der Satz stimmt.</p>
      </Card>

      <Card aria-labelledby="check">
        <CardTitle id="check">Prüf selbst</CardTitle>
        <ul className="mt-3 flex flex-col gap-1">
          {task.checklistDe.map((c) => {
            const on = draft.checked.includes(c)
            return (
              <li key={c}>
                <label className="flex min-h-touch cursor-pointer items-start gap-3 py-2">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setDraft({ ...draft, checked: on ? draft.checked.filter((x) => x !== c) : [...draft.checked, c] })}
                    className="mt-0.5 size-5 shrink-0 accent-primary"
                  />
                  <span>{c}</span>
                </label>
              </li>
            )
          })}
        </ul>
      </Card>

      <Button size="lg" variant="accent" block disabled={words < 10} onClick={submit}>
        Fertig, Beispiel zeigen
      </Button>
      {words < 10 && <p className="-mt-3 text-small text-fg-muted">Schreib erst ein paar Sätze. Dein Entwurf wird automatisch gespeichert.</p>}
    </div>
  )
}
