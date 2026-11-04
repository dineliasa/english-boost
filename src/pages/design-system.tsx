import { ArrowRight, Volume2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { LogoMark } from '@/components/layout/logo'
import { LearningLine } from '@/components/learning/learning-line'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardEyebrow, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'

/** Interne Übersicht des Designsystems (Route #/design). Beispielinhalte, keine Nutzerdaten. */
export function DesignSystemPage() {
  const swatches = [
    ['bg-page', 'Seite'],
    ['bg-card', 'Karte'],
    ['bg-muted', 'Gedämpft'],
    ['bg-brand-subtle', 'Navy hell'],
    ['bg-inverse', 'Navy'],
    ['bg-accent', 'Lime'],
    ['bg-accent-subtle', 'Lime hell'],
    ['bg-correct-surface', 'Richtig'],
    ['bg-wrong-surface', 'Falsch'],
    ['bg-almost-surface', 'Fast'],
  ] as const

  return (
    <div className="flex flex-col gap-section">
      <PageHeader eyebrow="Intern" title="Designsystem">
        Tokens, Komponenten und Zustände. Alle Farben sind semantische Tokens, Kontraste werden automatisch geprüft.
      </PageHeader>

      <Card>
        <CardEyebrow>Farben</CardEyebrow>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {swatches.map(([cls, label]) => (
            <li key={cls} className="flex flex-col gap-2">
              <span className={`h-14 rounded-control border border-line ${cls}`} />
              <span className="text-caption text-fg-muted">{label}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardEyebrow>Typografie</CardEyebrow>
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-display font-bold">Display 32/40</p>
          <p className="text-heading font-bold">Heading 24</p>
          <p className="text-title font-bold">Title 20</p>
          <p className="text-body">Body 17: Erklärungen auf Deutsch, gut lesbar.</p>
          <p className="text-small text-fg-muted">Small 15: Hinweise und Metadaten.</p>
          <p lang="en" className="text-lesson font-semibold">Lesson 24: Where were you yesterday?</p>
        </div>
      </Card>

      <Card>
        <CardEyebrow>Buttons</CardEyebrow>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button size="lg" variant="accent">
            Los geht’s <ArrowRight aria-hidden />
          </Button>
          <Button size="lg">Antwort prüfen</Button>
          <Button size="lg" variant="secondary">Überspringen</Button>
          <Button variant="ghost">Abbrechen</Button>
          <Button size="icon" variant="secondary" aria-label="Vorlesen">
            <Volume2 aria-hidden />
          </Button>
          <Button size="lg" disabled>Deaktiviert</Button>
        </div>
      </Card>

      <Card>
        <CardEyebrow>Rückmeldung</CardEyebrow>
        <div className="mt-4 flex flex-col gap-3">
          <div className="rounded-control bg-correct-surface p-4 text-correct">
            <p className="font-bold">Richtig!</p>
            <p className="text-small">Nach „did“ steht immer die Grundform: take.</p>
          </div>
          <div className="rounded-control bg-almost-surface p-4 text-almost">
            <p className="font-bold">Fast! Achte auf die Schreibung.</p>
            <p className="text-small">Richtig ist: planned (Konsonant wird verdoppelt).</p>
          </div>
          <div className="rounded-control bg-wrong-surface p-4 text-wrong">
            <p className="font-bold">Noch nicht ganz.</p>
            <p className="text-small">Bei I/he/she/it heißt es „was“, nicht „were“.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="correct">beherrscht</Badge>
            <Badge tone="almost">in Arbeit</Badge>
            <Badge tone="wrong">wiederholen</Badge>
            <Badge tone="accent">neu</Badge>
            <Badge tone="brand">Unit 2</Badge>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="bg-inverse text-fg-on-inverse border-transparent">
          <p className="text-small text-fg-on-inverse-muted">Heute</p>
          <p className="mt-1 text-heading font-bold">Simple Past: Fragen</p>
          <p className="mt-1 text-small text-fg-on-inverse-muted">Beispielkarte: empfohlene Einheit</p>
          <Button variant="accent" size="lg" block className="mt-6">
            Lernen starten <ArrowRight aria-hidden />
          </Button>
        </Card>
        <Card>
          <CardTitle>Fortschritt</CardTitle>
          <div className="mt-4 flex flex-col gap-4">
            <div>
              <div className="mb-1.5 flex justify-between text-small"><span>Tagesziel</span><span className="text-fg-muted">6 / 10 Min.</span></div>
              <Progress value={6} max={10} label="Tagesziel Beispiel" tone="accent" />
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-small"><span>Unit 2</span><span className="text-fg-muted">3 / 5</span></div>
              <Progress value={3} max={5} label="Unit 2 Beispiel" />
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardEyebrow>Lernlinie</CardEyebrow>
        <LearningLine
          className="mt-5"
          stations={[
            { id: 'a', label: 'Simple Past', hint: 'beherrscht', state: 'done' },
            { id: 'b', label: 'Fragen mit did / was / were', hint: 'beherrscht', state: 'done' },
            { id: 'c', label: 'Past Progressive', hint: 'jetzt dran', state: 'current' },
            { id: 'd', label: 'Relativsätze', state: 'todo' },
          ]}
        />
      </Card>

      <Card className="flex items-center gap-4">
        <LogoMark className="size-16" />
        <div>
          <p className="font-bold">App-Icon</p>
          <p className="text-small text-fg-muted">Lernlinie mit Station. Navy und Lime.</p>
        </div>
      </Card>
    </div>
  )
}
