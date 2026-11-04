import { ArrowRight, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { library } from '@/content/library'
import { topicLabel } from '@/content/topics'
import { buildSession } from '@/engine/vocab'
import { useProfile } from '@/lib/hooks'
import { countVocab, useVocabProgress, vocabTopics } from '@/lib/vocab-data'

export function VocabularyOverviewPage() {
  const profile = useProfile()
  const progress = useVocabProgress()
  if (!profile || !progress) return null

  const all = countVocab(progress)
  const session = buildSession(library.vocabulary, progress, { now: Date.now(), currentUnit: profile.currentUnit })
  const dueInSession = session.filter((v) => progress.has(v.id)).length
  const newInSession = session.length - dueInSession

  return (
    <>
      <PageHeader title="Vokabeln">Wörter lernen und im richtigen Abstand wiederholen.</PageHeader>
      <div className="flex flex-col gap-6">
        <section className="rounded-card bg-inverse p-card text-fg-on-inverse shadow-raised" aria-labelledby="vocab-today">
          <p className="text-small font-semibold text-fg-on-inverse-muted">Heute</p>
          {session.length > 0 ? (
            <>
              <h2 id="vocab-today" className="mt-1 text-heading">
                {session.length} {session.length === 1 ? 'Wort' : 'Wörter'}
              </h2>
              <p className="mt-2 text-small text-fg-on-inverse-muted">
                {[dueInSession && `${dueInSession} zum Wiederholen`, newInSession && `${newInSession} neu`].filter(Boolean).join(', ')}. Dauert etwa {Math.max(2, Math.round(session.length * 0.3))} Minuten.
              </p>
              <Button asChild variant="accent" size="lg" block className="mt-6">
                <Link to="/vokabeln/lernen">
                  Lernen starten <ArrowRight aria-hidden />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <h2 id="vocab-today" className="mt-1 text-heading">Alles erledigt</h2>
              <p className="mt-2 text-small text-fg-on-inverse-muted">
                Heute ist nichts mehr fällig. Wenn du willst, such dir unten ein Thema aus und lerne neue Wörter.
              </p>
            </>
          )}
        </section>

        <Card>
          <CardTitle>Dein Lernstand</CardTitle>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[
              ['Neu', all.new],
              ['In Arbeit', all.learning],
              ['Sicher', all.mastered],
            ].map(([label, n]) => (
              <div key={label} className="rounded-control bg-muted p-3">
                <dd className="text-heading font-bold">{n}</dd>
                <dt className="text-small text-fg-muted">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-small text-fg-muted">
            „Sicher“ heißt: mehrmals mit Abstand richtig gewusst.
            {all.difficult > 0 && ` ${all.difficult} ${all.difficult === 1 ? 'Wort ist' : 'Wörter sind'} gerade schwierig und kommen öfter dran.`}
          </p>
        </Card>

        <section aria-labelledby="topics-title">
          <h2 id="topics-title" className="mb-3 text-title font-bold">Themen</h2>
          <ul className="flex flex-col gap-3">
            {vocabTopics().map(({ topic, unit }) => {
              const c = countVocab(progress, topic)
              const later = unit > profile.currentUnit
              return (
                <li key={topic}>
                  <Link to={`/vokabeln/thema/${topic}`} className="flex items-center gap-4 rounded-card border border-line bg-card p-4 shadow-card hover:border-line-strong">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{topicLabel(topic)}</p>
                      <p className="text-small text-fg-muted">
                        {unit === 0 ? 'Wiederholung Klasse 5' : `Unit ${unit}`}
                        {later && ' · kommt noch'} · {c.mastered} von {c.total} sicher
                      </p>
                      <Progress className="mt-2" value={c.mastered} max={c.total} label={`${topicLabel(topic)}: sicher gelernt`} />
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-fg-muted" aria-hidden />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </>
  )
}
