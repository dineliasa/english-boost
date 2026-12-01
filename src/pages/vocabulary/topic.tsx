import { ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { SpeakButton } from '@/components/learning/speak-button'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { library } from '@/content/library'
import { topicLabel } from '@/content/topics'
import { isDifficult, statusOf } from '@/engine/vocab'
import { useVocabProgress } from '@/lib/vocab-data'

const STATUS = {
  new: { label: 'neu', tone: 'neutral' },
  learning: { label: 'in Arbeit', tone: 'almost' },
  mastered: { label: 'sicher', tone: 'correct' },
} as const

export function VocabularyTopicPage() {
  const { topic = '' } = useParams()
  const progress = useVocabProgress()
  const words = library.vocabulary.filter((v) => v.topic === topic)
  if (!progress) return null
  if (words.length === 0) return <PageHeader title="Thema nicht gefunden" />
  const unsure = words.filter((v) => v.status === 'provisional').length

  return (
    <>
      <PageHeader eyebrow="Vokabeln" title={topicLabel(topic)}>
        {words.length} Wörter
        {unsure > 0 && (
          <p className="mt-2 text-small">
            {unsure} {unsure === 1 ? 'Wort ist' : 'Wörter sind'} als „unsicher“ markiert: vom unscharfen Foto gelesen. Bitte im Buch nachschauen.
          </p>
        )}
      </PageHeader>
      <Button asChild variant="accent" size="lg" block className="mb-6">
        <Link to={`/vokabeln/lernen?thema=${encodeURIComponent(topic)}`}>
          Dieses Thema lernen <ArrowRight aria-hidden />
        </Link>
      </Button>
      <ul className="divide-y divide-line rounded-card border border-line bg-card">
        {words.map((v) => {
          const p = progress.get(v.id)
          const s = STATUS[statusOf(p)]
          return (
            <li key={v.id} className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span lang="en" className="text-body font-bold">{v.en}</span>
                  <Badge tone={s.tone}>{s.label}</Badge>
                  {isDifficult(p) && <Badge tone="wrong">schwierig</Badge>}
                  {v.status === 'provisional' && <Badge tone="brand">unsicher</Badge>}
                </p>
                <p className="text-small">{v.de.join(', ')}</p>
                <p lang="en" className="mt-1 text-small italic text-fg-muted">{v.example}</p>
              </div>
              <SpeakButton text={v.en} />
            </li>
          )
        })}
      </ul>
    </>
  )
}
