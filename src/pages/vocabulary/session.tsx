import { ArrowRight, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ExercisePlayer } from '@/components/learning/exercise-player'
import { SpeakButton } from '@/components/learning/speak-button'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { library } from '@/content/library'
import type { VocabularyItem } from '@/content/schema'
import { topicLabel } from '@/content/topics'
import { db } from '@/db/db'
import { finishSession, recordVocabAttempt, startSession } from '@/db/repo'
import { buildSession, modeForBox, toExercise, type VocabMode } from '@/engine/vocab'
import { useProfile } from '@/lib/hooks'

interface Card {
  item: VocabularyItem
  mode: VocabMode
  /** Wiederholung eines falsch beantworteten Wortes in derselben Einheit */
  retry: boolean
}

/** Lerneinheit Vokabeln im Fokusmodus. Falsche Wörter kommen am Ende noch einmal. */
export function VocabularySessionPage() {
  const profile = useProfile()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const topic = params.get('thema') ?? undefined
  const unitParam = params.get('unit') ?? ''
  const units = useMemo(() => unitParam.split(',').filter(Boolean).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6), [unitParam])
  const back = params.get('zurueck') === 'arbeit' ? '/arbeit' : '/vokabeln'
  const title = topic ? topicLabel(topic) : units.length ? `Vokabeln Unit ${units.join(' und ')}` : 'Vokabeln'
  const [queue, setQueue] = useState<Card[] | null>(null)
  const [index, setIndex] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [results, setResults] = useState<{ item: VocabularyItem; correct: boolean }[]>([])
  const [round, setRound] = useState(0)

  // Einheit einmalig zusammenstellen (pro Runde)
  useEffect(() => {
    if (!profile) return
    let cancelled = false
    ;(async () => {
      const progress = new Map((await db.vocabProgress.toArray()).map((p) => [p.itemId, p] as const))
      const items = buildSession(library.vocabulary, progress, { now: Date.now(), currentUnit: profile.currentUnit, topic, units })
      if (cancelled) return
      setQueue(items.map((item) => ({ item, mode: modeForBox(progress.get(item.id)?.box), retry: false })))
      setIndex(0)
      setResults([])
      setSessionId(null)
    })()
    return () => {
      cancelled = true
    }
  }, [profile?.id, topic, unitParam, round]) // eslint-disable-line react-hooks/exhaustive-deps

  const card = queue?.[index]
  const exercise = useMemo(() => (card ? toExercise(card.item, card.mode, library.vocabulary) : null), [card])

  if (!queue || !profile) return null
  const done = index >= queue.length

  async function ensureSession(): Promise<string> {
    if (sessionId) return sessionId
    const id = await startSession('vocabulary', topic ?? (units.length ? `unit:${units.join(',')}` : undefined))
    setSessionId(id)
    return id
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-content flex-col px-page-x pt-[calc(env(safe-area-inset-top)+16px)]">
      <header className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-small font-semibold">
            {title}
            {!done && queue.length > 0 && ` · ${index + 1} von ${queue.length}`}
          </p>
          <Button asChild variant="ghost">
            <Link to={back} onClick={() => sessionId && finishSession(sessionId)}>
              <X aria-hidden /> Beenden
            </Link>
          </Button>
        </div>
        <Progress className="mt-2" value={Math.min(index, queue.length)} max={Math.max(queue.length, 1)} label="Fortschritt in der Lerneinheit" tone="accent" />
      </header>

      {queue.length === 0 ? (
        <Card>
          <CardTitle>Gerade nichts zu lernen</CardTitle>
          <p className="mt-2 text-fg-muted">In diesem Bereich ist heute nichts fällig. Such dir ein anderes Thema aus.</p>
          <Button asChild size="lg" className="mt-6">
            <Link to={back}>Zur Übersicht</Link>
          </Button>
        </Card>
      ) : done ? (
        <Summary results={results} onAgain={() => setRound((r) => r + 1)} onDone={() => navigate(back)} backLabel={back === '/arbeit' ? 'Zurück zur Klassenarbeit' : 'Zurück zu den Vokabeln'} />
      ) : (
        exercise &&
        card && (
          <ExercisePlayer
            key={`${exercise.id}:${index}`}
            exercise={exercise}
            promptLang={card.mode === 'en-de-choice' ? 'en' : 'de'}
            promptAddon={card.mode === 'en-de-choice' ? <SpeakButton text={card.item.en} /> : undefined}
            feedbackAddon={
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-current/20 pt-3">
                <p lang="en" className="text-small italic">{card.item.example}</p>
                <SpeakButton text={card.item.example} label="Beispielsatz vorlesen" />
              </div>
            }
            nextLabel={index === queue.length - 1 ? 'Fertig' : 'Nächstes Wort'}
            onAnswered={async (r) => {
              const sid = await ensureSession()
              await recordVocabAttempt({ sessionId: sid, item: card.item, mode: card.mode, answer: r.answer, verdict: r.verdict, durationMs: r.durationMs, updateBox: !card.retry })
              if (!card.retry) setResults((x) => [...x, { item: card.item, correct: r.verdict === 'correct' }])
              if (r.verdict !== 'correct' && !card.retry) setQueue((q) => [...q!, { ...card, retry: true }])
            }}
            onNext={() => {
              if (index + 1 >= queue.length && sessionId) void finishSession(sessionId)
              setIndex((i) => i + 1)
              window.scrollTo({ top: 0 })
            }}
          />
        )
      )}
    </div>
  )
}

function Summary({ results, onAgain, onDone, backLabel }: { results: { item: VocabularyItem; correct: boolean }[]; onAgain: () => void; onDone: () => void; backLabel: string }) {
  const right = results.filter((r) => r.correct).length
  const wrong = results.filter((r) => !r.correct)
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-display">Geschafft!</h1>
        <p className="mt-2 text-fg-muted">
          {right} von {results.length} {results.length === 1 ? 'Wort' : 'Wörtern'} beim ersten Versuch richtig.
        </p>
      </div>
      {wrong.length > 0 && (
        <Card>
          <CardTitle>Diese Wörter kommen bald wieder</CardTitle>
          <ul className="mt-3 flex flex-col gap-2">
            {wrong.map(({ item }) => (
              <li key={item.id}>
                <span lang="en" className="font-semibold">{item.en}</span> · {item.de.join(', ')}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="flex flex-col gap-3">
        <Button size="lg" variant="accent" block onClick={onAgain}>
          Noch eine Runde <ArrowRight aria-hidden />
        </Button>
        <Button size="lg" variant="secondary" block onClick={onDone}>
          {backLabel}
        </Button>
      </div>
    </div>
  )
}
