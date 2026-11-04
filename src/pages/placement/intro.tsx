import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, ListChecks } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { COMPETENCY_LABEL, PLACEMENT_AREAS } from '@/content/schema'
import { db } from '@/db/db'
import { abandonSession, activePlacementSession, sessionAttempts, startSession } from '@/db/repo'
import { QUESTIONS_PER_AREA, TOTAL_QUESTIONS } from '@/engine/placement'
import { formatDateTime } from '@/lib/format'

export function PlacementIntroPage() {
  const navigate = useNavigate()
  const data = useLiveQuery(async () => {
    const active = await activePlacementSession()
    const answered = active ? (await sessionAttempts(active.id)).length : 0
    const history = await db.placements.orderBy('createdAt').reverse().toArray()
    return { active, answered, history }
  }, [])
  if (!data) return null

  async function start() {
    if (data!.active) await abandonSession(data!.active.id)
    await startSession('placement')
    navigate('/einstufung/test')
  }

  return (
    <>
      <PageHeader eyebrow="Fortschritt" title="Einstufungstest">
        Finde heraus, was du schon gut kannst und wo du noch üben solltest.
      </PageHeader>

      <div className="flex flex-col gap-6">
        <Card>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="size-5" aria-hidden /> So läuft der Test
          </CardTitle>
          <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-body">
            <li>{TOTAL_QUESTIONS} Fragen, etwa 15 Minuten.</li>
            <li>
              {PLACEMENT_AREAS.length} Bereiche mit je {QUESTIONS_PER_AREA} Fragen: {PLACEMENT_AREAS.map((a) => COMPETENCY_LABEL[a]).join(', ')}.
            </li>
            <li>Die Fragen passen sich an: Nach einer richtigen Antwort wird es etwas schwerer, nach einer falschen etwas leichter.</li>
            <li>Du kannst jederzeit Pause machen. Dein Stand wird gespeichert.</li>
            <li>Kein Zeitdruck, keine Noten. Wenn du etwas nicht weißt, rate ruhig.</li>
          </ul>
        </Card>

        {data.active ? (
          <div className="flex flex-col gap-3">
            <Button asChild size="lg" variant="accent" block>
              <Link to="/einstufung/test">
                Test fortsetzen ({data.answered} von {TOTAL_QUESTIONS}) <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" block onClick={start}>
              Neu beginnen
            </Button>
          </div>
        ) : (
          <Button size="lg" variant="accent" block onClick={start}>
            {data.history.length ? 'Test noch einmal machen' : 'Test starten'} <ArrowRight aria-hidden />
          </Button>
        )}

        {data.history.length > 0 && (
          <Card>
            <CardTitle>Frühere Ergebnisse</CardTitle>
            <ul className="mt-2 divide-y divide-line">
              {data.history.map((p) => (
                <li key={p.id}>
                  <Link to={`/einstufung/ergebnis/${p.id}`} className="flex min-h-touch items-center justify-between py-3 font-semibold">
                    {formatDateTime(p.createdAt)} <ArrowRight className="size-5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  )
}
