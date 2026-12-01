import type { Exercise, VocabularyItem } from '@/content/schema'
import type { VocabularyProgress } from '@/db/db'
import { seededShuffle } from '@/lib/format'
import { canonical, checkText, type CheckResult, type Verdict } from './answer'
import { startOfDay } from './stats'

/**
 * Vokabeltrainer mit Leitner-System (5 Boxen).
 *
 * - Neues Wort: Box 1. Richtig → eine Box höher. Falsch → zurück in Box 1, sofort wieder fällig.
 * - „Fast richtig“ (ein Tippfehler): Box bleibt, morgen wieder fällig.
 * - Wiederholung nach 1, 2, 4, 8, 16 Tagen (Box 1–5), jeweils ab Tagesbeginn.
 * - Schwierige Wörter (mind. 3 Versuche, mind. 40 % falsch) kommen doppelt so oft dran.
 * - Abfrageart wächst mit dem Lernstand:
 *   Box 1: Englisch → Deutsch, Auswahl · Box 2: Deutsch → Englisch, Auswahl · ab Box 3: Deutsch → Englisch, selbst schreiben.
 * - Nur die erste Antwort pro Wort und Lerneinheit verändert die Box.
 */

export const MAX_BOX = 5
export const INTERVAL_DAYS: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 }
const DAY = 24 * 60 * 60 * 1000

export type VocabMode = 'en-de-choice' | 'de-en-choice' | 'de-en-text'

export function modeForBox(box: number | undefined): VocabMode {
  if (!box || box <= 1) return 'en-de-choice'
  if (box === 2) return 'de-en-choice'
  return 'de-en-text'
}

export function isDifficult(p: Pick<VocabularyProgress, 'correctCount' | 'wrongCount'> | undefined): boolean {
  if (!p) return false
  const total = p.correctCount + p.wrongCount
  return total >= 3 && p.wrongCount / total >= 0.4
}

export type VocabStatus = 'new' | 'learning' | 'mastered'
export function statusOf(p: VocabularyProgress | undefined): VocabStatus {
  if (!p) return 'new'
  return p.box >= 4 ? 'mastered' : 'learning'
}

/** Neuer Lernstand nach einer Antwort (reine Funktion) */
export function review(itemId: string, prev: VocabularyProgress | undefined, verdict: Verdict, now: number): VocabularyProgress {
  const base: VocabularyProgress = prev ?? { itemId, box: 1, dueAt: now, correctCount: 0, wrongCount: 0, lastSeenAt: now }
  const correctCount = base.correctCount + (verdict === 'correct' ? 1 : 0)
  const wrongCount = base.wrongCount + (verdict === 'correct' ? 0 : 1)
  let box = base.box
  let dueAt: number
  if (verdict === 'correct') {
    box = Math.min(MAX_BOX, base.box + 1)
    const factor = isDifficult({ correctCount, wrongCount }) ? 0.5 : 1
    // Intervall richtet sich nach der Box, aus der das Wort kam (Box 1 → 1 Tag, Box 2 → 2 Tage …)
    dueAt = startOfDay(now) + Math.max(1, Math.round(INTERVAL_DAYS[Math.min(MAX_BOX, base.box)]! * factor)) * DAY
  } else if (verdict === 'almost') {
    dueAt = startOfDay(now) + DAY
  } else {
    box = 1
    dueAt = now
  }
  return { itemId, box, dueAt, correctCount, wrongCount, lastSeenAt: now, introducedAt: prev ? prev.introducedAt : now }
}

export const isDue = (p: VocabularyProgress, now: number) => p.dueAt <= now

/** Ohne Artikel, "to", Klammerzusätze. Für den Vergleich von Vokabelantworten. */
export function stripVocab(s: string): string {
  return canonical(s.replace(/\([^)]*\)/g, ' '))
    .replace(/^(to|the|a|an)\s+/, '')
    .replace(/^(der|die|das|ein|eine|einen)\s+/, '')
    .trim()
}

export const acceptedEnglish = (item: VocabularyItem) => [item.en, ...item.enAlternatives]

export function checkVocabEnglish(given: string, item: VocabularyItem): CheckResult {
  const accepted = acceptedEnglish(item)
  const r = checkText(stripVocab(given), accepted.map(stripVocab))
  return { verdict: r.verdict, closest: accepted[accepted.map(stripVocab).indexOf(r.closest)] ?? item.en }
}

/** Zwei Vokabeln überschneiden sich in der Bedeutung, wenn ein Wort/eine Bedeutung im anderen steckt */
export function overlaps(a: VocabularyItem, b: VocabularyItem): boolean {
  const en = (i: VocabularyItem) => acceptedEnglish(i).map(stripVocab)
  const de = (i: VocabularyItem) => i.de.map(stripVocab)
  const clash = (x: string[], y: string[]) => x.some((s) => y.some((t) => s === t || s.startsWith(t) || t.startsWith(s)))
  return clash(en(a), en(b)) || clash(de(a), de(b))
}

/** 3 falsche Antwortmöglichkeiten: gleiches Thema und Wortart bevorzugt, nie bedeutungsgleich */
export function distractors(item: VocabularyItem, all: readonly VocabularyItem[], n = 3): VocabularyItem[] {
  const ok = all.filter((o) => o.id !== item.id && !overlaps(item, o))
  const tiers = [
    ok.filter((o) => o.topic === item.topic && o.partOfSpeech === item.partOfSpeech),
    ok.filter((o) => o.topic !== item.topic && o.partOfSpeech === item.partOfSpeech),
    ok.filter((o) => o.topic === item.topic && o.partOfSpeech !== item.partOfSpeech),
    ok,
  ]
  const picked: VocabularyItem[] = []
  for (const tier of tiers) {
    for (const o of seededShuffle(tier, item.id)) {
      if (picked.length >= n) break
      if (!picked.includes(o) && !picked.some((p) => overlaps(p, o))) picked.push(o)
    }
  }
  return picked
}

export interface SessionOptions {
  now: number
  currentUnit: number
  topic?: string
  /** Nur Wörter dieser Units (Klassenarbeit). Wie beim Thema gilt keine Tagesgrenze. */
  units?: readonly number[]
  size?: number
  /** Neue Wörter pro Einheit */
  newLimit?: number
  /** Neue Wörter pro Tag (gilt nicht bei gewähltem Thema) */
  dailyNewLimit?: number
}

export const DAILY_NEW_LIMIT = 15
/** Neue Wörter pro Einheit beim Lernen für die Klassenarbeit */
export const EXAM_NEW_LIMIT = 10

export function newToday(progress: ReadonlyMap<string, VocabularyProgress>, now: number): number {
  const from = startOfDay(now)
  let n = 0
  for (const p of progress.values()) if ((p.introducedAt ?? 0) >= from) n++
  return n
}

/**
 * Stellt eine Lerneinheit zusammen: erst fällige Wörter (schwierige zuerst, dann niedrige Boxen),
 * dann neue Wörter bis zur aktuellen Unit in Buchreihenfolge (höchstens 5 pro Einheit, 15 pro Tag).
 * Bei gewähltem Thema gilt die Tagesgrenze nicht, weil das Kind bewusst mehr lernen will.
 * Gleiches gilt für gewählte Units (Klassenarbeit), dort bis zu 10 neue Wörter pro Einheit.
 */
export function buildSession(items: readonly VocabularyItem[], progress: ReadonlyMap<string, VocabularyProgress>, opts: SessionOptions): VocabularyItem[] {
  const { now, currentUnit, topic, units, size = 12, dailyNewLimit = DAILY_NEW_LIMIT } = opts
  const chosen = !!topic || !!units?.length
  const newLimit = topic
    ? (opts.newLimit ?? 5)
    : units?.length
      ? (opts.newLimit ?? EXAM_NEW_LIMIT)
      : Math.max(0, Math.min(opts.newLimit ?? 5, dailyNewLimit - newToday(progress, now)))
  const pool = items.filter((i) => (!topic || i.topic === topic) && (!units?.length || units.includes(i.unit ?? 0)))
  const due = pool
    .filter((i) => {
      const p = progress.get(i.id)
      return p && isDue(p, now)
    })
    .sort((a, b) => {
      const pa = progress.get(a.id)!
      const pb = progress.get(b.id)!
      return Number(isDifficult(pb)) - Number(isDifficult(pa)) || pa.box - pb.box || pa.dueAt - pb.dueAt
    })
  const fresh = pool
    .filter((i) => !progress.has(i.id) && (chosen || (i.unit ?? 0) <= currentUnit))
    .sort((a, b) => (a.unit ?? 0) - (b.unit ?? 0) || a.difficulty - b.difficulty)
  const session = due.slice(0, size)
  for (const i of fresh) {
    if (session.length >= size || session.length - Math.min(due.length, size) >= newLimit) break
    session.push(i)
  }
  return session
}

/**
 * Macht aus einer Vokabel eine Aufgabe für den gemeinsamen Aufgaben-Baustein.
 * Bei Texteingabe werden Formen mit und ohne "to"/"the" akzeptiert.
 */
export function toExercise(item: VocabularyItem, mode: VocabMode, all: readonly VocabularyItem[]): Exercise {
  const base = {
    id: `vocab:${item.id}:${mode}`,
    competency: 'vocabulary' as const,
    topic: item.topic,
    unit: item.unit,
    difficulty: item.difficulty,
    explanation: `${item.en} = ${item.de.join(', ')}`,
    status: 'confirmed' as const,
  }
  const german = (v: VocabularyItem) => v.de.join(', ')
  if (mode === 'de-en-text') {
    const accepted = acceptedEnglish(item).flatMap((a) => [a, a.replace(/^(to|the)\s+/i, '')])
    return { ...base, type: 'text', instruction: 'Wie heißt das auf Englisch?', prompt: german(item), answers: [...new Set(accepted)], caseSensitive: false }
  }
  const others = distractors(item, all)
  const options = seededShuffle([item, ...others], `${item.id}:${mode}`)
  if (mode === 'en-de-choice') {
    return { ...base, type: 'choice', instruction: 'Was bedeutet das Wort?', prompt: item.en, options: options.map(german), correctIndex: options.indexOf(item) }
  }
  return { ...base, type: 'choice', instruction: 'Wie heißt das auf Englisch?', prompt: german(item), options: options.map((o) => o.en), correctIndex: options.indexOf(item) }
}
