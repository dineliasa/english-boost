import { ArrowRight, Construction } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { Card, CardTitle } from '@/components/ui/card'
import { activeExam, readTo, type Exam } from '@/content/exams'
import { library } from '@/content/library'
import { useExamState } from '@/lib/exam-data'
import { examDateLabel } from '@/pages/exam/overview'

/**
 * Üben: Solange eine Klassenarbeit läuft, stehen hier Probearbeit, Schreibaufgabe und Vokabeln dazu.
 * Lesetexte zur Arbeit gibt es schon (ADR 025), Hören folgt in Phase 7 (ADR 024).
 */
export function PracticePage() {
  const active = activeExam(Date.now())
  return (
    <>
      <PageHeader title="Üben" />
      <div className="flex flex-col gap-6">
        {active && <ExamPractice exam={active.exam} />}
        <Card className="flex items-start gap-4">
          <Construction className="mt-0.5 size-6 shrink-0 text-fg-muted" aria-hidden />
          <div>
            <p className="font-semibold">{active ? 'Hören kommt noch.' : 'Lesen und Hören kommen noch.'}</p>
            <p className="text-small text-fg-muted">Geplant für Phase 7.</p>
          </div>
        </Card>
      </div>
    </>
  )
}

function ExamPractice({ exam }: { exam: Exam }) {
  const state = useExamState(exam)
  const task = library.writing.find((w) => w.id === exam.writingTaskId)
  const items = [
    {
      label: 'Probearbeit',
      to: '/arbeit/probe',
      hint: state?.probe ? `Zuletzt ${state.probe.correct} von ${state.probe.total} richtig` : '30 Aufgaben, etwa 30 Min.',
    },
    {
      label: task ? `Schreibaufgabe: ${task.title}` : 'Schreibaufgabe',
      to: '/arbeit/schreiben',
      hint: state?.submissions.length ? 'Schon abgegeben, du kannst weiter schreiben' : task ? `${task.minWords} bis ${task.maxWords} Wörter, etwa 20 Min.` : 'etwa 20 Min.',
    },
    ...exam.readingTexts.flatMap((id) => {
      const text = library.reading.find((t) => t.id === id)
      return text ? [{ label: `Lesen: ${text.title}`, to: `${readTo(id)}?zurueck=ueben`, hint: `${text.questions.length} Fragen, etwa 10 Min.` }] : []
    }),
    {
      label: `Vokabeln Unit ${exam.units.join(' und ')}`,
      to: `/vokabeln/lernen?unit=${exam.units.join(',')}&zurueck=arbeit`,
      hint: 'etwa 10 Min.',
    },
  ]
  return (
    <section aria-labelledby="practice-exam-title">
      <Card>
        <p className="text-small font-semibold text-fg-muted">Klassenarbeit · {examDateLabel(exam)}</p>
        <CardTitle id="practice-exam-title" className="mt-0.5">
          Für die Arbeit üben
        </CardTitle>
        <ul className="mt-3 flex flex-col divide-y divide-line">
          {items.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className="flex min-h-touch items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{item.label}</span>
                  <span className="text-small text-fg-muted">{item.hint}</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-fg-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/arbeit" className="mt-3 inline-flex min-h-touch items-center text-small font-semibold underline underline-offset-4">
          Ganzen Lernplan ansehen
        </Link>
      </Card>
    </section>
  )
}
