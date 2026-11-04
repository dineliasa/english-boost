import { Construction } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Card } from '@/components/ui/card'

/** Ehrlicher Platzhalter: zeigt, dass der Bereich noch gebaut wird. Keine Fake-Daten. */
export function Placeholder({ title, phase }: { title: string; phase: number }) {
  return (
    <>
      <PageHeader title={title} />
      <Card className="flex items-start gap-4">
        <Construction className="mt-0.5 size-6 shrink-0 text-fg-muted" aria-hidden />
        <div>
          <p className="font-semibold">Dieser Bereich ist noch im Bau.</p>
          <p className="text-small text-fg-muted">Geplant für Phase {phase}.</p>
        </div>
      </Card>
    </>
  )
}
