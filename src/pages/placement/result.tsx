import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Check, Info, X } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { LevelMeter } from '@/components/level-meter'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { getExercise } from '@/content/library'
import { COMPETENCY_LABEL, PLACEMENT_AREAS } from '@/content/schema'
import { db } from '@/db/db'
import { sessionAttempts, toPlacementAnswer } from '@/db/repo'
import { buildProfile, LEVEL_LABEL, LEVEL_MEANING } from '@/engine/placement'
import { formatDateTime } from '@/lib/format'

/**
 * Kompetenzprofil. Wird beim Anzeigen aus den gespeicherten Antworten neu berechnet
 * und muss mit dem gespeicherten Ergebnis übereinstimmen (Nachvollziehbarkeit).
 */
export function PlacementResultPage() {
  const { id } = useParams()
  const data = useLiveQuery(async () => {
    const result = id ? await db.placements.get(id) : undefined
    if (!result) return null
    const attempts = await sessionAttempts(result.sessionId)
    const unit = (await db.profile.get('me'))?.currentUnit ?? 6
    return { result, attempts, profile: buildProfile(attempts.map(toPlacementAnswer), unit) }
  }, [id])

  if (data === undefined) return null
  if (data === null) return <PageHeader title="Ergebnis nicht gefunden" />
  const { result, attempts, profile } = data

  return (
    <>
      <PageHeader eyebrow={`Einstufungstest vom ${formatDateTime(result.createdAt)}`} title="Dein Kompetenzprofil">
        {attempts.filter((a) => a.correct).length} von {attempts.length} Fragen richtig.
      </PageHeader>

      <div className="flex flex-col gap-6">
        <Card>
          <CardTitle>Ergebnis pro Bereich</CardTitle>
          <ul className="mt-4 flex flex-col gap-5">
            {PLACEMENT_AREAS.map((a) => {
              const r = profile.areas[a]
              return (
                <li key={a}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{COMPETENCY_LABEL[a]}</span>
                    <span className="text-small font-semibold">{LEVEL_LABEL[r.level]}</span>
                  </div>
                  <LevelMeter level={r.level} className="mt-2" />
                  <p className="mt-1.5 text-small text-fg-muted">{r.reasonDe}</p>
                </li>
              )
            })}
          </ul>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardTitle>Das kannst du gut</CardTitle>
            <p className="mt-2 text-body">
              {profile.strengths.length ? profile.strengths.map((a) => COMPETENCY_LABEL[a]).join(', ') : 'Noch kein Bereich ab Stufe 3. Das kommt mit dem Üben.'}
            </p>
          </Card>
          <Card>
            <CardTitle>Hier lohnt sich Üben</CardTitle>
            <p className="mt-2 text-body">
              {profile.weaknesses.length ? profile.weaknesses.map((a) => COMPETENCY_LABEL[a]).join(', ') : 'Kein Bereich fällt deutlich ab.'}
            </p>
          </Card>
        </div>

        <Card className="bg-accent-subtle border-transparent">
          <CardTitle>Empfehlungen</CardTitle>
          <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5">
            {profile.recommendations.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </Card>

        <details className="rounded-card border border-line bg-card p-card">
          <summary className="flex min-h-touch cursor-pointer items-center gap-2 font-semibold">
            <Info className="size-5" aria-hidden /> Was bedeuten die Stufen?
          </summary>
          <dl className="mt-3 flex flex-col gap-2 text-small">
            {Object.entries(LEVEL_MEANING).map(([lvl, text]) => (
              <div key={lvl} className="grid grid-cols-[96px_1fr] gap-2">
                <dt className="font-semibold">{LEVEL_LABEL[Number(lvl)]}</dt>
                <dd className="text-fg-muted">{text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-small text-fg-muted">
            Die Stufen beziehen sich auf den Lernstoff der Klassen 5 und 6. Sie sind kein offizielles Sprachniveau wie A1 oder A2.
            Eine Stufe gilt als erreicht, wenn mindestens 2 Aufgaben auf dieser oder einer höheren Schwierigkeit richtig waren.
          </p>
        </details>

        <details className="rounded-card border border-line bg-card p-card">
          <summary className="flex min-h-touch cursor-pointer items-center font-semibold">Alle Antworten ansehen</summary>
          <ol className="mt-3 divide-y divide-line">
            {attempts.map((a, i) => {
              const e = getExercise(a.exerciseId)
              return (
                <li key={a.id} className="flex gap-3 py-3">
                  <span className={a.correct ? 'text-correct' : 'text-wrong'}>
                    {a.correct ? <Check className="size-5" aria-label="richtig" /> : <X className="size-5" aria-label="falsch" />}
                  </span>
                  <div className="min-w-0 text-small">
                    <p className="font-semibold">
                      {i + 1}. {e?.prompt ?? a.exerciseId}
                    </p>
                    <p className="text-fg-muted">
                      Deine Antwort: <span lang="en">{a.answer}</span>
                      {a.nearMiss && ' (fast richtig)'} · {COMPETENCY_LABEL[a.competency]}, Schwierigkeit {a.difficulty}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </details>

        <Button asChild size="lg" variant="accent" block>
          <Link to="/">
            Zum Start <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </>
  )
}
