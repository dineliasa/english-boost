import { AlertTriangle, ArrowRight, ClipboardCheck } from 'lucide-react'
import { Link, useParams } from 'react-router'
import type { z } from 'zod'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import type { ExplanationBlock } from '@/content/schema'
import { isModuleLater, passMark } from '@/engine/grammar'
import { getModule, GRADE_LABEL, useGrammarProgress } from '@/lib/grammar-data'
import { useProfile } from '@/lib/hooks'
import { STATE_BADGE } from './status'

export function GrammarModulePage() {
  const { id = '' } = useParams()
  const profile = useProfile()
  const progress = useGrammarProgress()
  const module = getModule(id)
  if (!profile || !progress) return null
  if (!module) return <PageHeader title="Thema nicht gefunden" />

  const p = progress.get(module.id)!
  const later = isModuleLater(module, { grade: profile.grade, currentUnit: profile.currentUnit })
  const badge = later ? { label: 'kommt noch', tone: 'neutral' as const } : STATE_BADGE[p.state]
  const need = passMark(module.check.length)

  return (
    <>
      <PageHeader eyebrow={`Grammatik · ${GRADE_LABEL(module.grade)}`} title={module.titleDe}>
        <p className="flex flex-wrap items-center gap-2">
          <span lang="en" className="font-semibold text-fg">{module.title}</span>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </p>
        <p className="mt-2">{module.summary}</p>
        {later && <p className="mt-2 text-small">Kommt laut deinem Profil erst später im Unterricht. Du kannst trotzdem schon reinschauen.</p>}
      </PageHeader>

      <div className="flex flex-col gap-6">
        <Card aria-labelledby="rule-title">
          <CardTitle id="rule-title">So geht’s</CardTitle>
          <div className="mt-4 flex flex-col gap-4">
            {module.explanation.map((b, i) => (
              <Block key={i} block={b} />
            ))}
          </div>
        </Card>

        <Card aria-labelledby="state-title">
          <CardTitle id="state-title">Dein Stand</CardTitle>
          <div className="mt-4">
            <p className="mb-2 text-small text-fg-muted">
              {p.practised} von {module.practice.length} Übungen gemacht
            </p>
            <Progress value={p.practised} max={module.practice.length} label="Übungen in diesem Thema" tone="accent" />
          </div>
          <p className="mt-4 text-small text-fg-muted">
            {p.best
              ? `Beste Lernkontrolle: ${p.best.correct} von ${p.best.total} richtig${p.best.passed ? ', bestanden.' : '.'}`
              : `Lernkontrolle: ${module.check.length} Fragen, die Auflösung kommt am Ende. Ab ${need} richtigen ist das Thema geschafft.`}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button asChild variant="accent" size="lg" block>
              <Link to={`/grammatik/${module.id}/ueben`}>
                {p.practised > 0 ? 'Weiter üben' : 'Üben'} <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg" block>
              <Link to={`/grammatik/${module.id}/kontrolle`}>
                <ClipboardCheck aria-hidden /> {p.checks.length > 0 ? 'Lernkontrolle wiederholen' : 'Lernkontrolle machen'}
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </>
  )
}

function Block({ block: b }: { block: z.infer<typeof ExplanationBlock> }) {
  switch (b.kind) {
    case 'text':
      return <p>{b.de}</p>
    case 'rule':
      return <p className="rounded-control border-l-4 border-line-brand bg-brand-subtle p-4 font-semibold">{b.de}</p>
    case 'example':
      return (
        <p className="border-l-4 border-line pl-4">
          <span lang="en" className="block text-lesson font-semibold">{b.en}</span>
          {b.de && <span className="block text-small text-fg-muted">{b.de}</span>}
        </p>
      )
    case 'table':
      return (
        // Breite Tabellen scrollen auf dem iPhone seitlich: per Tastatur erreichbar machen (axe scrollable-region-focusable)
        <div className="-mx-1 overflow-x-auto" tabIndex={0} role="region" aria-label={`Tabelle: ${b.head.filter(Boolean).join(', ')}`}>
          <table className="w-full border-collapse text-left text-body">
            <thead>
              <tr>
                {b.head.map((h, i) => (
                  <th key={i} scope="col" className="border-b-2 border-line-strong px-2 py-2 text-small font-semibold text-fg-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i} className="border-b border-line last:border-b-0">
                  {r.map((c, k) => (
                    <td key={k} className="px-2 py-2 align-top">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'warning':
      return (
        <p className="flex gap-3 rounded-control bg-almost-surface p-4 text-almost">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            <span className="sr-only">Achtung: </span>
            {b.de}
          </span>
        </p>
      )
  }
}
