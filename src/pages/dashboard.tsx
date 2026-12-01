import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, CalendarClock, Languages, Settings, Target } from 'lucide-react'
import { Link } from 'react-router'
import { AREA_ROUTE, SESSION_LABEL } from '@/app/areas'
import { LevelMeter } from '@/components/level-meter'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { COMPETENCY_LABEL, PLACEMENT_AREAS } from '@/content/schema'
import { db } from '@/db/db'
import { activePlacementSession, latestPlacement, sessionAttempts, toPlacementAnswer } from '@/db/repo'
import { buildProfile, LEVEL_LABEL, TOTAL_QUESTIONS, type PlacementArea } from '@/engine/placement'
import { minutesToday, summarizeSessions } from '@/engine/stats'
import { formatDateTime, formatToday } from '@/lib/format'
import { useProfile } from '@/lib/hooks'
import { library } from '@/content/library'
import { buildSession } from '@/engine/vocab'
import { useVocabProgress } from '@/lib/vocab-data'
import { activeExam, todayIndex, type ActiveExam } from '@/content/exams'
import { useStepDone } from '@/lib/exam-data'
import { countdownLabel, examDateLabel } from '@/pages/exam/overview'

export function DashboardPage() {
  const profile = useProfile()
  const data = useLiveQuery(async () => {
    const [attempts, sessions, placement, active] = await Promise.all([db.attempts.toArray(), db.sessions.toArray(), latestPlacement(), activePlacementSession()])
    const activeCount = active ? (await sessionAttempts(active.id)).length : 0
    const unit = (await db.profile.get('me'))?.currentUnit ?? 6
    const placementProfile = placement ? buildProfile((await sessionAttempts(placement.sessionId)).map(toPlacementAnswer), unit) : null
    return { attempts, sessions, placement, placementProfile, active, activeCount }
  }, [])

  const vocabProgress = useVocabProgress()
  if (!profile || !data || !vocabProgress) return null
  const vocabToday = buildSession(library.vocabulary, vocabProgress, { now: Date.now(), currentUnit: profile.currentUnit })
  const vocabDue = vocabToday.filter((v) => vocabProgress.has(v.id)).length
  const minutes = minutesToday(data.attempts)
  const goal = profile.dailyGoalMinutes
  const recent = summarizeSessions(data.sessions, data.attempts)
  const exam = activeExam(Date.now())

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-small font-semibold text-fg-muted">{formatToday()}</p>
          <h1 className="mt-1 text-display">Hallo, {profile.displayName}!</h1>
        </div>
        <Button asChild size="icon" variant="secondary">
          <Link to="/profil" aria-label="Profil bearbeiten">
            <Settings aria-hidden />
          </Link>
        </Button>
      </header>

      {exam && !data.active ? <ExamCard active={exam} /> : <NextStep data={data} />}

      <Card>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Target className="size-5" aria-hidden /> Tagesziel
          </CardTitle>
          <span className="text-small font-semibold text-fg-muted">
            {Math.min(minutes, goal)} / {goal} Min.
          </span>
        </div>
        <Progress className="mt-4" value={Math.min(minutes, goal)} max={goal} label="Lernzeit heute" tone="accent" />
        <p className="mt-3 text-small text-fg-muted">
          {minutes === 0
            ? 'Heute noch nicht gelernt.'
            : minutes >= goal
              ? `Tagesziel geschafft. ${minutes} Minuten heute.`
              : `Noch ${goal - minutes} ${goal - minutes === 1 ? 'Minute' : 'Minuten'} bis zum Tagesziel.`}
        </p>
      </Card>

      <Card className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-control bg-accent text-fg-on-accent">
          <Languages className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Vokabeln</p>
          <p className="text-small text-fg-muted">
            {vocabToday.length === 0
              ? 'Heute alles erledigt.'
              : vocabDue > 0
                ? `${vocabDue} zum Wiederholen, ${vocabToday.length - vocabDue} neu`
                : `${vocabToday.length} neue Wörter`}
          </p>
        </div>
        {vocabToday.length > 0 && (
          <Button asChild variant="secondary">
            <Link to="/vokabeln/lernen">Lernen</Link>
          </Button>
        )}
      </Card>

      {data.placement && data.placementProfile && (
        <Card>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Dein Stand</CardTitle>
            <Link to={`/einstufung/ergebnis/${data.placement.id}`} className="min-h-touch content-center text-small font-semibold underline underline-offset-4">
              Details
            </Link>
          </div>
          <ul className="mt-4 flex flex-col gap-3">
            {PLACEMENT_AREAS.map((a) => (
              <li key={a} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5">
                <span className="text-small font-semibold">{COMPETENCY_LABEL[a]}</span>
                <span className="text-small text-fg-muted">{LEVEL_LABEL[data.placementProfile!.areas[a].level]}</span>
                <LevelMeter level={data.placementProfile!.areas[a].level} className="col-span-2" />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardTitle>Letzte Ergebnisse</CardTitle>
        {recent.length === 0 ? (
          <p className="mt-2 text-small text-fg-muted">Noch keine Ergebnisse. Sobald du übst, siehst du hier deine letzten Einheiten.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {recent.map(({ session, correct, total }) => (
              <li key={session.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{SESSION_LABEL[session.kind]}</p>
                  <p className="text-small text-fg-muted">
                    {formatDateTime(session.startedAt)}
                    {!session.endedAt && ' · nicht beendet'}
                  </p>
                </div>
                <Badge tone={correct / total >= 0.8 ? 'correct' : correct / total >= 0.5 ? 'almost' : 'wrong'}>
                  {correct} / {total} richtig
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

type DashData = {
  placementProfile: ReturnType<typeof buildProfile> | null
  active: unknown
  activeCount: number
}

/** Die eine empfohlene nächste Lerneinheit. Begründung kommt aus echten Daten. */
function NextStep({ data }: { data: DashData }) {
  let eyebrow: string
  let title: string
  let reason: string
  let to: string
  let cta = 'Lernen starten'

  if (data.active) {
    eyebrow = 'Weitermachen'
    title = 'Einstufungstest fortsetzen'
    reason = `Du hast ${data.activeCount} von ${TOTAL_QUESTIONS} Fragen beantwortet. Dein Stand ist gespeichert.`
    to = '/einstufung/test'
    cta = 'Fortsetzen'
  } else if (!data.placementProfile) {
    eyebrow = 'Dein erster Schritt'
    title = 'Finde heraus, wo du stehst'
    reason = 'Der Einstufungstest hat 30 Fragen aus 5 Bereichen und dauert etwa 15 Minuten. Danach weißt du, was du schon gut kannst und was du üben solltest.'
    to = '/fortschritt/einstufung'
    cta = 'Zum Einstufungstest'
  } else {
    const p = data.placementProfile
    const area: PlacementArea = p.weaknesses[0] ?? PLACEMENT_AREAS.reduce((min, a) => (p.areas[a].level < p.areas[min].level ? a : min))
    const topic = p.weakTopics.find((t) => !t.notYetTaught && t.topic.startsWith(area === 'vocabulary' ? 'vocab' : area))
    eyebrow = 'Empfohlen für heute'
    title = topic ? `${COMPETENCY_LABEL[area]}: ${topic.label}` : COMPETENCY_LABEL[area]
    reason = `Im Einstufungstest: ${LEVEL_LABEL[p.areas[area].level]} in ${COMPETENCY_LABEL[area]}${topic ? `, ${topic.mistakes} ${topic.mistakes === 1 ? 'Fehler' : 'Fehler'} bei „${topic.label}“` : ''}.`
    to = AREA_ROUTE[area]
  }

  return (
    <section className="rounded-card bg-inverse p-card text-fg-on-inverse shadow-raised" aria-labelledby="next-title">
      <p className="text-small font-semibold text-fg-on-inverse-muted">{eyebrow}</p>
      <h2 id="next-title" className="mt-1 text-heading">{title}</h2>
      <p className="mt-2 text-small text-fg-on-inverse-muted">{reason}</p>
      <Button asChild variant="accent" size="lg" block className="mt-6">
        <Link to={to}>
          {cta} <ArrowRight aria-hidden />
        </Link>
      </Button>
    </section>
  )
}

/** Steht eine Arbeit an, ersetzt diese Karte die Empfehlung: nur noch Arbeits-Themen (Phase 6). */
function ExamCard({ active }: { active: ActiveExam }) {
  const { exam, phase } = active
  const { isDone, ready } = useStepDone(exam)
  const day = exam.plan[todayIndex(exam, Date.now())]
  const next = phase === 'after' || !day ? undefined : day.steps.find((s) => !isDone(s, day.date))
  const reason =
    phase === 'after'
      ? 'Wie lief es? Sag kurz, was schwer war. Dann weißt du, was du noch üben kannst.'
      : !ready
        ? ''
        : next
          ? `Heute dran: ${next.label}, etwa ${next.minutes} Minuten.`
          : 'Für heute ist alles erledigt. Stark!'
  return (
    <section className="rounded-card bg-inverse p-card text-fg-on-inverse shadow-raised" aria-labelledby="exam-card-title">
      <p className="flex items-center gap-2 text-small font-semibold text-fg-on-inverse-muted">
        <CalendarClock className="size-4" aria-hidden /> Englischarbeit · {examDateLabel(exam)}
      </p>
      <h2 id="exam-card-title" className="mt-1 text-heading">
        {countdownLabel(active)}
      </h2>
      <p className="mt-2 min-h-5 text-small text-fg-on-inverse-muted">{reason}</p>
      <Button asChild variant="accent" size="lg" block className="mt-6">
        <Link to={next?.to ?? '/arbeit'}>
          {phase === 'after' ? 'Was war schwer?' : next ? 'Los geht’s' : 'Zum Lernplan'} <ArrowRight aria-hidden />
        </Link>
      </Button>
      {next && (
        <Link to="/arbeit" className="mt-3 flex min-h-touch items-center justify-center text-small font-semibold underline underline-offset-4">
          Ganzen Lernplan ansehen
        </Link>
      )}
    </section>
  )
}
