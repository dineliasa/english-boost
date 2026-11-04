import type { ExerciseAttempt, LearningSession } from '@/db/db'

/**
 * Lernzeit wird aus den Antwortzeiten berechnet, nicht aus offenen Fenstern.
 * Eine einzelne Antwort zählt höchstens 2 Minuten, damit liegengelassene Fragen
 * die Lernzeit nicht aufblähen.
 */
export const MAX_COUNTED_MS_PER_ATTEMPT = 2 * 60 * 1000

export function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function learningMs(attempts: readonly Pick<ExerciseAttempt, 'durationMs'>[]): number {
  return attempts.reduce((sum, a) => sum + Math.min(Math.max(a.durationMs, 0), MAX_COUNTED_MS_PER_ATTEMPT), 0)
}

export function minutesToday(attempts: readonly ExerciseAttempt[], now = Date.now()): number {
  const from = startOfDay(now)
  return Math.floor(learningMs(attempts.filter((a) => a.createdAt >= from)) / 60000)
}

export interface SessionSummary {
  session: LearningSession
  correct: number
  total: number
}

export function summarizeSessions(sessions: readonly LearningSession[], attempts: readonly ExerciseAttempt[], limit = 5): SessionSummary[] {
  const bySession = new Map<string, ExerciseAttempt[]>()
  for (const a of attempts) {
    const list = bySession.get(a.sessionId) ?? []
    list.push(a)
    bySession.set(a.sessionId, list)
  }
  return [...sessions]
    .filter((s) => (bySession.get(s.id)?.length ?? 0) > 0)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, limit)
    .map((session) => {
      const list = bySession.get(session.id)!
      return { session, correct: list.filter((a) => a.correct).length, total: list.length }
    })
}
