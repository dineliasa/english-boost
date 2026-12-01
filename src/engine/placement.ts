import { COMPETENCY_LABEL, PLACEMENT_AREAS, type Competency, type Exercise } from '@/content/schema'
import { DEFAULT_TOPIC_GRADE, TOPICS, topicLabel, type TopicInfo } from '@/content/topics'

/**
 * Einstufungstest: regelbasiert, deterministisch, nachvollziehbar.
 *
 * Ablauf pro Bereich (Wortschatz, Grammatik, Satzbau, Lesen, Übersetzen):
 * - 6 Fragen. Start auf Schwierigkeit 2.
 * - Richtig → nächste Frage eine Stufe schwerer. Falsch → eine Stufe leichter (Grenzen 1 und 5).
 * - Ausgewählt wird die erste noch nicht gestellte Aufgabe dieser Stufe in Bibliotheksreihenfolge.
 *   Fehlt eine, nimmt die Logik die nächstliegende Stufe (bei Gleichstand die leichtere).
 *
 * Ergebnis pro Bereich: die höchste Stufe S, bei der mindestens 2 Aufgaben mit Schwierigkeit ≥ S
 * richtig gelöst wurden. Sonst Stufe 0 (Grundlagen).
 *
 * Weil die Auswahl nur von den bisherigen Antworten abhängt, lässt sich jeder Test aus den
 * gespeicherten Versuchen exakt nachspielen (Fortsetzen nach Unterbrechung, Nachprüfung).
 */

export type PlacementArea = (typeof PLACEMENT_AREAS)[number]

export const QUESTIONS_PER_AREA = 6
export const START_LEVEL = 2
export const MIN_LEVEL = 1
export const MAX_LEVEL = 5
export const TOTAL_QUESTIONS = QUESTIONS_PER_AREA * PLACEMENT_AREAS.length

export interface PlacementAnswer {
  exerciseId: string
  competency: Competency
  topic: string
  difficulty: number
  correct: boolean
  errorTag?: string
}

export const LEVEL_LABEL: Record<number, string> = {
  0: 'Grundlagen',
  1: 'Stufe 1',
  2: 'Stufe 2',
  3: 'Stufe 3',
  4: 'Stufe 4',
  5: 'Stufe 5',
}

/** Was die Stufen inhaltlich bedeuten. Bezogen auf den Lernstoff, keine GER-Niveaus. */
export const LEVEL_MEANING: Record<number, string> = {
  0: 'Hier fangen wir mit den Grundlagen an.',
  1: 'Grundlagen aus dem Anfang von Klasse 5 sitzen.',
  2: 'Stoff aus Klasse 5 sitzt.',
  3: 'Übergang zu Klasse 6: simple past und Fragen damit sitzen.',
  4: 'Stoff aus Klasse 6 sitzt.',
  5: 'Klasse 6 sitzt sicher, auch schwierigere Themen.',
}

const clamp = (n: number) => Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, n))

export function poolFor(all: readonly Exercise[], area: PlacementArea): Exercise[] {
  return all.filter((e) => e.id.startsWith('pl.') && e.competency === area)
}

/** Nächste Aufgabe in einem Bereich, oder null wenn der Bereich fertig ist */
export function nextInArea(pool: readonly Exercise[], answered: readonly PlacementAnswer[]): Exercise | null {
  if (answered.length >= QUESTIONS_PER_AREA) return null
  const used = new Set(answered.map((a) => a.exerciseId))
  const last = answered.at(-1)
  const target = last ? clamp(last.difficulty + (last.correct ? 1 : -1)) : START_LEVEL
  const candidates = pool.filter((e) => !used.has(e.id))
  if (candidates.length === 0) return null
  let best: Exercise | null = null
  let bestScore = Infinity
  for (const e of candidates) {
    // Abstand zur Zielstufe; leichtere Stufen gewinnen bei Gleichstand (+0.5 für schwerere)
    const score = Math.abs(e.difficulty - target) + (e.difficulty > target ? 0.5 : 0)
    if (score < bestScore) {
      best = e
      bestScore = score
    }
  }
  return best
}

export interface PlacementStep {
  area: PlacementArea
  exercise: Exercise
  /** 1-basiert, über alle Bereiche */
  number: number
  areaNumber: number
}

/** Nächster Schritt im gesamten Test. Bereiche kommen nacheinander in fester Reihenfolge. */
export function nextStep(all: readonly Exercise[], answers: readonly PlacementAnswer[]): PlacementStep | null {
  for (const area of PLACEMENT_AREAS) {
    const inArea = answers.filter((a) => a.competency === area)
    const ex = nextInArea(poolFor(all, area), inArea)
    if (ex) return { area, exercise: ex, number: answers.length + 1, areaNumber: inArea.length + 1 }
  }
  return null
}

export interface AreaResult {
  level: number
  correct: number
  total: number
  reasonDe: string
}

export function scoreArea(answers: readonly PlacementAnswer[]): AreaResult {
  const correct = answers.filter((a) => a.correct)
  let level = 0
  for (let s = MAX_LEVEL; s >= MIN_LEVEL; s--) {
    if (correct.filter((a) => a.difficulty >= s).length >= 2) {
      level = s
      break
    }
  }
  const hardest = answers.length ? Math.max(...answers.map((a) => a.difficulty)) : 0
  const reasonDe =
    level === 0
      ? `${correct.length} von ${answers.length} richtig. Für eine Stufe braucht es mindestens 2 richtige Antworten.`
      : `${correct.length} von ${answers.length} richtig. Mindestens 2 Aufgaben ab Schwierigkeit ${level} gelöst` +
        (hardest > level ? `, bei Schwierigkeit ${hardest} noch unsicher.` : '.')
  return { level, correct: correct.length, total: answers.length, reasonDe }
}

export interface CompetencyProfile {
  areas: Record<PlacementArea, AreaResult>
  strengths: PlacementArea[]
  weaknesses: PlacementArea[]
  /** Themen mit Fehlern, häufigste zuerst */
  weakTopics: { topic: string; label: string; mistakes: number; notYetTaught: boolean }[]
  recommendations: string[]
}

/** Thema kommt laut Schulbuch erst nach der aktuellen Klasse und Unit dran (ADR 009) */
export function isNotYetTaught(topic: string, currentUnit: number, currentGrade: number = DEFAULT_TOPIC_GRADE): boolean {
  const info = (TOPICS as Record<string, TopicInfo>)[topic]
  if (!info) return false
  return isLater({ grade: info.grade ?? DEFAULT_TOPIC_GRADE, unit: info.unit }, { grade: currentGrade, unit: currentUnit })
}

/** Liegt der Stoff (Klasse, Unit) nach dem aktuellen Stand im Unterricht? */
export function isLater(stuff: { grade: number; unit?: number }, now: { grade: number; unit: number }): boolean {
  if (stuff.grade !== now.grade) return stuff.grade > now.grade
  return stuff.unit !== undefined && stuff.unit > now.unit
}

/**
 * @param currentUnit Aktuelle Unit im Schulbuch. Themen aus späteren Units werden nicht empfohlen,
 *   sondern als „kommt noch“ markiert. Die Stufen-Berechnung bleibt davon unberührt.
 */
export function buildProfile(answers: readonly PlacementAnswer[], currentUnit = 6): CompetencyProfile {
  const areas = Object.fromEntries(
    PLACEMENT_AREAS.map((a) => [a, scoreArea(answers.filter((x) => x.competency === a))]),
  ) as Record<PlacementArea, AreaResult>

  const levels = PLACEMENT_AREAS.map((a) => areas[a].level)
  const max = Math.max(...levels)
  const min = Math.min(...levels)
  // Stärken: bestes Ergebnis und mindestens Stufe 3. Schwächen: schwächstes Ergebnis und unter dem besten.
  const strengths = PLACEMENT_AREAS.filter((a) => areas[a].level >= 3 && areas[a].level === max)
  const weaknesses = PLACEMENT_AREAS.filter((a) => areas[a].level === min && (min < max || min <= 2))

  const counts = new Map<string, number>()
  for (const a of answers) if (!a.correct) counts.set(a.topic, (counts.get(a.topic) ?? 0) + 1)
  const weakTopics = [...counts.entries()]
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    .map(([topic, mistakes]) => ({ topic, label: topicLabel(topic), mistakes, notYetTaught: isNotYetTaught(topic, currentUnit) }))
  const teachable = weakTopics.filter((t) => !t.notYetTaught)

  const recommendations: string[] = []
  for (const area of weaknesses) {
    const topics = teachable.filter((t) => answers.some((a) => a.topic === t.topic && a.competency === area))
    const first = topics[0]
    recommendations.push(
      first
        ? `${COMPETENCY_LABEL[area]} üben, zuerst „${first.label}“.`
        : `${COMPETENCY_LABEL[area]} üben, mit leichten Aufgaben beginnen.`,
    )
  }
  for (const t of teachable.slice(0, 3)) {
    const line = `„${t.label}“ wiederholen (${t.mistakes} ${t.mistakes === 1 ? 'Fehler' : 'Fehler'} im Test).`
    if (!recommendations.some((r) => r.includes(`„${t.label}“`))) recommendations.push(line)
  }
  if (recommendations.length === 0) recommendations.push('Alles sicher. Weiter mit dem aktuellen Stoff aus dem Unterricht.')
  const later = weakTopics.filter((t) => t.notYetTaught).map((t) => `„${t.label}“`)
  if (later.length) recommendations.push(`Noch nicht im Unterricht: ${later.join(', ')}. Fehler dort sind normal, das kommt später.`)

  return { areas, strengths, weaknesses, weakTopics, recommendations }
}
