import type { Exercise, GrammarModule } from '@/content/schema'
import { isLater } from './placement'

/**
 * Grammatik-Engine. Reine Funktionen ohne Datenbank.
 * Der Lernstand eines Moduls wird immer aus den gespeicherten Versuchen berechnet, nie gespeichert.
 * Pro Sitzung zählt bei jeder Aufgabe nur die erste Antwort, Wiederholungen am Ende zählen nicht.
 */

export const PRACTICE_SIZE = 12
export const CHECK_SIZE = 8
/** Ab diesem Anteil richtiger Antworten gilt die Lernkontrolle als geschafft */
export const PASS_RATE = 0.8

export interface GrammarAttempt {
  sessionId: string
  exerciseId: string
  correct: boolean
  createdAt: number
}

export type ModuleState = 'new' | 'started' | 'practised' | 'check-failed' | 'passed'

export interface CheckRun {
  sessionId: string
  correct: number
  total: number
  rate: number
  passed: boolean
  finishedAt: number
}

export interface ModuleProgress {
  state: ModuleState
  /** Übungsaufgaben, die mindestens einmal beantwortet wurden */
  practised: number
  /** Übungsaufgaben, die beim letzten ersten Versuch richtig waren */
  practisedCorrect: number
  checks: CheckRun[]
  best?: CheckRun
}

/** Nur die erste Antwort je Aufgabe und Sitzung, chronologisch */
export function firstAnswers<T extends GrammarAttempt>(attempts: readonly T[]): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  for (const a of [...attempts].sort((x, y) => x.createdAt - y.createdAt)) {
    const key = `${a.sessionId}|${a.exerciseId}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(a)
  }
  return out
}

/** Abgeschlossene Lernkontrollen: Sitzungen, in denen alle Kontrollfragen beantwortet wurden */
export function checkRuns(module: GrammarModule, attempts: readonly GrammarAttempt[]): CheckRun[] {
  const ids = new Set(module.check)
  const bySession = new Map<string, GrammarAttempt[]>()
  for (const a of firstAnswers(attempts)) {
    if (!ids.has(a.exerciseId)) continue
    bySession.set(a.sessionId, [...(bySession.get(a.sessionId) ?? []), a])
  }
  const runs: CheckRun[] = []
  for (const [sessionId, list] of bySession) {
    if (list.length < ids.size) continue
    const correct = list.filter((a) => a.correct).length
    const rate = correct / list.length
    runs.push({ sessionId, correct, total: list.length, rate, passed: rate >= PASS_RATE, finishedAt: Math.max(...list.map((a) => a.createdAt)) })
  }
  return runs.sort((a, b) => a.finishedAt - b.finishedAt)
}

export function moduleProgress(module: GrammarModule, attempts: readonly GrammarAttempt[]): ModuleProgress {
  const practiceIds = new Set(module.practice)
  const last = new Map<string, boolean>()
  for (const a of firstAnswers(attempts)) if (practiceIds.has(a.exerciseId)) last.set(a.exerciseId, a.correct)
  const practised = last.size
  const practisedCorrect = [...last.values()].filter(Boolean).length
  const checks = checkRuns(module, attempts)
  const best = checks.reduce<CheckRun | undefined>((b, r) => (!b || r.rate > b.rate ? r : b), undefined)

  let state: ModuleState = 'new'
  if (best?.passed) state = 'passed'
  else if (checks.length > 0) state = 'check-failed'
  else if (practised >= practiceIds.size) state = 'practised'
  else if (practised > 0 || attempts.some((a) => module.check.includes(a.exerciseId))) state = 'started'
  return { state, practised, practisedCorrect, checks, best }
}

/** Kommt das Modul laut Profil erst später im Unterricht dran? (ADR 009) */
export function isModuleLater(module: GrammarModule, now: { grade: number; currentUnit: number }): boolean {
  return isLater({ grade: module.grade, unit: module.unit }, { grade: now.grade, unit: now.currentUnit })
}

/** Module in Lernreihenfolge: nach Klasse, dann order */
export function sortModules(modules: readonly GrammarModule[]): GrammarModule[] {
  return [...modules].sort((a, b) => a.grade - b.grade || a.order - b.order)
}

/**
 * Nächstes empfohlenes Modul: das erste bereits unterrichtete, das noch nicht geschafft ist.
 * Angefangene Module haben Vorrang vor neuen.
 */
export function nextModule(
  modules: readonly GrammarModule[],
  progress: ReadonlyMap<string, ModuleProgress>,
  now: { grade: number; currentUnit: number },
): GrammarModule | undefined {
  const open = sortModules(modules).filter((m) => !isModuleLater(m, now) && progress.get(m.id)?.state !== 'passed')
  return open.find((m) => progress.get(m.id)?.state !== 'new' && progress.has(m.id)) ?? open[0]
}

export interface TagResult {
  tag: string
  label: string
  total: number
  wrong: number
}

export interface CheckEvaluation {
  correct: number
  total: number
  rate: number
  passed: boolean
  /** Fehlerarten, die meisten Fehler zuerst */
  byTag: TagResult[]
}

/** Auswertung einer Lernkontrolle pro Fehlerart. answers: Aufgaben-ID → richtig? (erste Antwort) */
export function evaluateCheck(module: GrammarModule, exercises: ReadonlyMap<string, Exercise>, answers: ReadonlyMap<string, boolean>): CheckEvaluation {
  const tags = new Map<string, TagResult>()
  let correct = 0
  for (const id of module.check) {
    const ok = answers.get(id) === true
    if (ok) correct++
    const tag = exercises.get(id)?.errorTag ?? 'other'
    const t = tags.get(tag) ?? { tag, label: module.errorTags[tag] ?? 'Sonstiges', total: 0, wrong: 0 }
    t.total++
    if (!ok) t.wrong++
    tags.set(tag, t)
  }
  const total = module.check.length
  const rate = total ? correct / total : 0
  return {
    correct,
    total,
    rate,
    passed: rate >= PASS_RATE,
    byTag: [...tags.values()].sort((a, b) => b.wrong - a.wrong || a.label.localeCompare(b.label)),
  }
}

/** Musterlösung als Text, für die Auflösung nach der Lernkontrolle */
export function solutionOf(e: Exercise): string {
  if (e.type === 'choice') return e.options[e.correctIndex]!
  if (e.type === 'text') return e.bookForm ?? e.answers[0]!
  return e.tokens.join(' ')
}

/** Kleinste Zahl richtiger Antworten, die zum Bestehen reicht */
export const passMark = (total: number): number => Math.ceil(total * PASS_RATE - 1e-9)
