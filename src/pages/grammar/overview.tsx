import { ArrowRight, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { GrammarModule } from '@/content/schema'
import { isModuleLater, nextModule, type ModuleProgress } from '@/engine/grammar'
import { grammarModules, GRADE_LABEL, useGrammarProgress } from '@/lib/grammar-data'
import { useProfile } from '@/lib/hooks'
import { progressLine, STATE_BADGE } from './status'

export function GrammarOverviewPage() {
  const profile = useProfile()
  const progress = useGrammarProgress()
  if (!profile || !progress) return null

  const now = { grade: profile.grade, currentUnit: profile.currentUnit }
  const taught = grammarModules.filter((m) => !isModuleLater(m, now))
  const later = grammarModules.filter((m) => isModuleLater(m, now))
  const passed = taught.filter((m) => progress.get(m.id)?.state === 'passed').length
  const next = nextModule(grammarModules, progress, now)
  const grades = [...new Set(taught.map((m) => m.grade))]

  return (
    <>
      <PageHeader title="Grammatik">Regel lesen, üben und mit einer kurzen Lernkontrolle zeigen, dass es sitzt.</PageHeader>
      <div className="flex flex-col gap-6">
        <section className="rounded-card bg-inverse p-card text-fg-on-inverse shadow-raised" aria-labelledby="grammar-next">
          <p className="text-small font-semibold text-fg-on-inverse-muted">Als Nächstes</p>
          {next ? (
            <>
              <h2 id="grammar-next" className="mt-1 text-heading">{next.titleDe}</h2>
              <p className="mt-2 text-small text-fg-on-inverse-muted">{nextHint(progress.get(next.id))}</p>
              <Button asChild variant="accent" size="lg" block className="mt-6">
                <Link to={`/grammatik/${next.id}`}>
                  Zum Thema <ArrowRight aria-hidden />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <h2 id="grammar-next" className="mt-1 text-heading">Alles geschafft</h2>
              <p className="mt-2 text-small text-fg-on-inverse-muted">
                Alle Themen aus dem Unterricht hast du bestanden. Stark! Wiederholen kannst du jedes Thema unten jederzeit.
              </p>
            </>
          )}
          {taught.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-small text-fg-on-inverse-muted">
                {passed} von {taught.length} Themen geschafft
              </p>
              <Progress value={passed} max={taught.length} label="Geschaffte Grammatikthemen" tone="accent" />
            </div>
          )}
        </section>

        {grades.map((grade) => (
          <ModuleList key={grade} title={GRADE_LABEL(grade)} modules={taught.filter((m) => m.grade === grade)} progress={progress} />
        ))}

        {later.length > 0 && (
          <ModuleList
            title="Noch nicht im Unterricht"
            intro="Diese Themen kommen laut deinem Profil erst später dran. Reinschauen darfst du trotzdem."
            modules={later}
            progress={progress}
            later
          />
        )}
      </div>
    </>
  )
}

function nextHint(p?: ModuleProgress): string {
  switch (p?.state) {
    case 'started':
      return `Du hast schon angefangen: ${p.practised} Übungen gemacht. Mach einfach weiter.`
    case 'practised':
      return 'Fertig geübt. Jetzt fehlt nur noch die Lernkontrolle.'
    case 'check-failed':
      return `Bei der Lernkontrolle hattest du ${p.best!.correct} von ${p.best!.total}. Noch ein bisschen üben, dann klappt es.`
    default:
      return 'Erst die Regel lesen, dann üben. Dauert etwa 10 Minuten.'
  }
}

function ModuleList({ title, intro, modules, progress, later = false }: { title: string; intro?: string; modules: GrammarModule[]; progress: ReadonlyMap<string, ModuleProgress>; later?: boolean }) {
  const id = `grade-${title.replace(/\W+/g, '-').toLowerCase()}`
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-title font-bold">{title}</h2>
      {intro && <p className="mt-1 text-small text-fg-muted">{intro}</p>}
      <ul className="mt-3 flex flex-col gap-3">
        {modules.map((m) => {
          const p = progress.get(m.id)!
          const badge = later ? { label: 'kommt noch', tone: 'neutral' as const } : STATE_BADGE[p.state]
          return (
            <li key={m.id}>
              <Link
                to={`/grammatik/${m.id}`}
                className="flex min-h-touch items-center gap-3 rounded-card border border-line bg-card p-4 shadow-card transition-colors hover:border-line-strong"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{m.titleDe}</span>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </p>
                  <p className="mt-1 text-small text-fg-muted">{progressLine(p, m.practice.length)}</p>
                </div>
                <ChevronRight className="size-5 shrink-0 text-fg-muted" aria-hidden />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
