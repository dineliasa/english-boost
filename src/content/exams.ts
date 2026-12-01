import type { Exercise } from './schema'

/**
 * Klassenarbeiten (Phase 6). Jede Arbeit ist ein Lernpaket: Units, Grammatik, Tagesplan,
 * Probearbeit (Aufgaben mit ID-Präfix `probePrefix`) und eine Schreibaufgabe.
 * Der Modus ist nur zeitlich aktiv: ab `showFromDays` vor dem Termin bis zum Prüfungstag,
 * danach noch `afterDays` Tage für „Was war schwer?“. Gelerntes bleibt im normalen Wiederholungssystem.
 */

export interface ExamStep {
  label: string
  to: string
  kind: 'vocab' | 'grammar' | 'probe' | 'writing' | 'reading'
  /** Units (Vokabeln), Modul-ID (Grammatik) oder Lesetext-ID für den Erledigt-Haken */
  units?: number[]
  module?: string
  text?: string
  /** Geschätzte Minuten */
  minutes: number
}

export interface ExamDay {
  /** YYYY-MM-DD, Ortszeit */
  date: string
  title: string
  steps: ExamStep[]
  note?: string
}

/** Bereich der Probearbeit, für die Auswertung */
export interface ExamSection {
  id: string
  label: string
  /** Gehört eine Aufgabe zu diesem Bereich? */
  match: (e: Exercise) => boolean
  /** Wohin zum gezielten Üben */
  practiceTo: string
}

export interface Exam {
  id: string
  date: string
  title: string
  /** Kurz, was drankommt (für Kopf der Arbeitsseite) */
  focusDe: string
  units: number[]
  /** Grammatikmodule der Arbeit in Lernreihenfolge */
  grammar: string[]
  sections: ExamSection[]
  probePrefix: string
  writingTaskId: string
  /** Lesetexte zur Arbeit (IDs aus reading) */
  readingTexts: string[]
  plan: ExamDay[]
  showFromDays: number
  afterDays: number
}

const vocabTo = (units: number[]) => `/vokabeln/lernen?unit=${units.join(',')}&zurueck=arbeit`
export const readTo = (textId: string) => `/arbeit/lesen/${textId}`
const topicIn = (...topics: string[]) => (e: Exercise) => topics.includes(e.topic)

export const EXAMS: Exam[] = [
  {
    id: 'ka-2026-12-04',
    date: '2026-12-04',
    title: 'Englischarbeit Unit 1 und 2',
    focusDe: 'Hören, Lesen, Schreiben und Grammatik: Relativpronomen, Relativsätze, Contact clauses, Past Progressive mit Simple Past. Dazu Vokabeln Unit 1 und 2.',
    units: [1, 2],
    // Laut Mail der Lehrerin (01.12.2026), Steigerung kommt nicht dran
    grammar: ['g6.relative-clauses', 'g6.contact-clauses', 'g6.past-progressive', 'g6.simple-past', 'g6.simple-past-questions'],
    sections: [
      { id: 'vocab', label: 'Wortschatz', match: (e) => e.competency === 'vocabulary', practiceTo: vocabTo([1, 2]) },
      { id: 'past', label: 'Simple Past', match: topicIn('grammar.simple-past', 'grammar.simple-past-questions'), practiceTo: '/grammatik/g6.simple-past' },
      { id: 'relative', label: 'Relativsätze', match: topicIn('grammar.relative-clauses'), practiceTo: '/grammatik/g6.relative-clauses' },
      { id: 'contact', label: 'Contact clauses', match: topicIn('grammar.contact-clauses'), practiceTo: '/grammatik/g6.contact-clauses' },
      { id: 'past-prog', label: 'Past Progressive', match: topicIn('grammar.past-progressive'), practiceTo: '/grammatik/g6.past-progressive' },
    ],
    probePrefix: 'ka1.',
    writingTaskId: 'ka1.writing',
    readingTexts: ['ka1lesen.t1', 'ka1lesen.t2'],
    plan: [
      {
        date: '2026-12-01',
        title: 'Wörter Unit 1 und Simple Past',
        steps: [
          { label: 'Vokabeln Unit 1', to: vocabTo([1]), kind: 'vocab', units: [1], minutes: 10 },
          { label: 'Simple Past: Aussagen', to: '/grammatik/g6.simple-past', kind: 'grammar', module: 'g6.simple-past', minutes: 10 },
          { label: 'Simple Past: Fragen und Verneinung', to: '/grammatik/g6.simple-past-questions', kind: 'grammar', module: 'g6.simple-past-questions', minutes: 10 },
        ],
      },
      {
        date: '2026-12-02',
        title: 'Probearbeit',
        steps: [
          { label: 'Vokabeln Unit 2', to: vocabTo([2]), kind: 'vocab', units: [2], minutes: 10 },
          { label: 'Relativsätze mit who, which, that, whose', to: '/grammatik/g6.relative-clauses', kind: 'grammar', module: 'g6.relative-clauses', minutes: 10 },
          { label: 'Probearbeit schreiben', to: '/arbeit/probe', kind: 'probe', minutes: 30 },
        ],
        note: 'Die Probearbeit zeigt dir, was schon sitzt. Was noch hakt, übst du morgen.',
      },
      {
        date: '2026-12-03',
        title: 'Lücken schließen',
        steps: [
          { label: 'Contact clauses (ohne who, which, that)', to: '/grammatik/g6.contact-clauses', kind: 'grammar', module: 'g6.contact-clauses', minutes: 10 },
          { label: 'Past Progressive und Simple Past', to: '/grammatik/g6.past-progressive', kind: 'grammar', module: 'g6.past-progressive', minutes: 10 },
          { label: 'Lesen: A new girl in our class', to: readTo('ka1lesen.t1'), kind: 'reading', text: 'ka1lesen.t1', minutes: 10 },
          { label: 'Lesen: A wet weekend in Wales', to: readTo('ka1lesen.t2'), kind: 'reading', text: 'ka1lesen.t2', minutes: 10 },
          { label: 'Schreibaufgabe: Abenteuer-Wochenende', to: '/arbeit/schreiben', kind: 'writing', minutes: 20 },
        ],
      },
      {
        date: '2026-12-04',
        title: 'Heute ist die Arbeit',
        steps: [{ label: 'Zum Aufwärmen: 10 Minuten Vokabeln', to: vocabTo([1, 2]), kind: 'vocab', units: [1, 2], minutes: 10 }],
        note: 'Nicht mehr viel Neues. Gut frühstücken, ruhig bleiben. Du hast geübt.',
      },
    ],
    showFromDays: 14,
    afterDays: 7,
  },
]

const DAY = 24 * 60 * 60 * 1000

/** YYYY-MM-DD als Tagesbeginn in Ortszeit */
export function dayStart(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y!, m! - 1, d!).getTime()
}

/** Ganze Kalendertage von a bis b (Ortszeit, sommerzeitfest) */
export function daysBetween(a: number, b: number): number {
  const s = (t: number) => {
    const d = new Date(t)
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  }
  return Math.round((s(b) - s(a)) / DAY)
}

export type ExamPhase = 'before' | 'today' | 'after'

export interface ActiveExam {
  exam: Exam
  phase: ExamPhase
  /** Tage bis zur Arbeit (0 am Prüfungstag, negativ danach) */
  daysLeft: number
}

/** Die Arbeit, die gerade läuft, oder null. Bei mehreren gewinnt die nächste. */
export function activeExam(now: number, exams: readonly Exam[] = EXAMS): ActiveExam | null {
  const found = exams
    .map((exam) => ({ exam, daysLeft: daysBetween(now, dayStart(exam.date)) }))
    .filter(({ exam, daysLeft }) => daysLeft <= exam.showFromDays && daysLeft >= -exam.afterDays)
    .sort((a, b) => Math.abs(a.daysLeft) - Math.abs(b.daysLeft) || b.daysLeft - a.daysLeft)[0]
  if (!found) return null
  return { ...found, phase: found.daysLeft > 0 ? 'before' : found.daysLeft === 0 ? 'today' : 'after' }
}

/** Tag im Plan, der zu heute gehört, sonst der nächste kommende */
export function todayIndex(exam: Exam, now: number): number {
  const i = exam.plan.findIndex((d) => daysBetween(now, dayStart(d.date)) >= 0)
  return i === -1 ? exam.plan.length - 1 : i
}

export const getExam = (id: string) => EXAMS.find((e) => e.id === id)
