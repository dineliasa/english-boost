import type { Exercise, VocabularyItem } from '@/content/schema'
import type { Verdict } from '@/engine/answer'
import { review, type VocabMode } from '@/engine/vocab'
import { buildProfile, type PlacementAnswer } from '@/engine/placement'
import { ENGINE_VERSION } from '@/engine/version'
import { db, newId, type ExerciseAttempt, type PlacementResult, type SessionKind, type StudentProfile } from './db'

/** Alle Schreibzugriffe auf die Datenbank laufen über diese Funktionen. */

export async function getProfile(): Promise<StudentProfile | undefined> {
  return db.profile.get('me')
}

export async function saveProfile(data: Omit<StudentProfile, 'id' | 'createdAt'>): Promise<void> {
  const existing = await getProfile()
  const displayName = data.displayName.trim().slice(0, 24)
  if (!displayName) throw new Error('Name fehlt')
  await db.profile.put({ ...data, displayName, id: 'me', createdAt: existing?.createdAt ?? Date.now() })
}

export async function startSession(kind: SessionKind, refId?: string): Promise<string> {
  const id = newId()
  await db.sessions.add({ id, kind, refId, startedAt: Date.now() })
  return id
}

export async function finishSession(id: string): Promise<void> {
  await db.sessions.update(id, { endedAt: Date.now() })
}

export interface AttemptInput {
  sessionId: string
  exercise: Exercise
  answer: string
  correct: boolean
  nearMiss: boolean
  durationMs: number
}

export async function recordAttempt(input: AttemptInput): Promise<ExerciseAttempt> {
  const { exercise: e } = input
  const attempt: ExerciseAttempt = {
    id: newId(),
    sessionId: input.sessionId,
    exerciseId: e.id,
    competency: e.competency,
    topic: e.topic,
    exerciseType: e.type,
    difficulty: e.difficulty,
    answer: input.answer.slice(0, 500),
    correct: input.correct,
    nearMiss: input.nearMiss,
    errorTag: input.correct ? undefined : e.errorTag,
    durationMs: Math.max(0, Math.round(input.durationMs)),
    engineVersion: ENGINE_VERSION,
    createdAt: Date.now(),
  }
  await db.attempts.add(attempt)
  return attempt
}

export async function activePlacementSession() {
  const open = await db.sessions.where('kind').equals('placement').filter((s) => !s.endedAt).toArray()
  return open.sort((a, b) => b.startedAt - a.startedAt)[0]
}

export async function sessionAttempts(sessionId: string): Promise<ExerciseAttempt[]> {
  const list = await db.attempts.where('sessionId').equals(sessionId).toArray()
  return list.sort((a, b) => a.createdAt - b.createdAt)
}

export const toPlacementAnswer = (a: ExerciseAttempt): PlacementAnswer => ({
  exerciseId: a.exerciseId,
  competency: a.competency,
  topic: a.topic,
  difficulty: a.difficulty,
  correct: a.correct,
  errorTag: a.errorTag,
})

/** Schließt den Test ab und speichert das Ergebnis. Berechnung allein aus den gespeicherten Versuchen. */
export async function completePlacement(sessionId: string): Promise<PlacementResult> {
  const attempts = await sessionAttempts(sessionId)
  const profile = buildProfile(attempts.map(toPlacementAnswer))
  const result: PlacementResult = {
    id: newId(),
    sessionId,
    areas: profile.areas,
    engineVersion: ENGINE_VERSION,
    createdAt: Date.now(),
  }
  await db.transaction('rw', db.placements, db.sessions, async () => {
    await db.placements.add(result)
    await db.sessions.update(sessionId, { endedAt: Date.now() })
  })
  return result
}

export async function abandonSession(sessionId: string): Promise<void> {
  await db.transaction('rw', db.sessions, db.attempts, async () => {
    await db.attempts.where('sessionId').equals(sessionId).delete()
    await db.sessions.delete(sessionId)
  })
}

export async function latestPlacement(): Promise<PlacementResult | undefined> {
  return db.placements.orderBy('createdAt').last()
}

export interface VocabAttemptInput {
  sessionId: string
  item: VocabularyItem
  mode: VocabMode
  answer: string
  verdict: Verdict
  durationMs: number
  /** Nur die erste Antwort pro Wort und Lerneinheit verändert die Leitner-Box */
  updateBox: boolean
}

/** Speichert eine Vokabel-Antwort und aktualisiert den Lernstand in einem Schritt. */
export async function recordVocabAttempt(input: VocabAttemptInput): Promise<void> {
  const { item, verdict } = input
  const now = Date.now()
  await db.transaction('rw', db.attempts, db.vocabProgress, async () => {
    await db.attempts.add({
      id: newId(),
      sessionId: input.sessionId,
      exerciseId: `vocab:${item.id}:${input.mode}`,
      competency: 'vocabulary',
      topic: item.topic,
      exerciseType: input.mode === 'de-en-text' ? 'vocab-text' : 'vocab-choice',
      difficulty: item.difficulty,
      answer: input.answer.slice(0, 200),
      correct: verdict === 'correct',
      nearMiss: verdict === 'almost',
      durationMs: Math.max(0, Math.round(input.durationMs)),
      engineVersion: ENGINE_VERSION,
      createdAt: now,
    })
    if (input.updateBox) {
      const prev = await db.vocabProgress.get(item.id)
      await db.vocabProgress.put(review(item.id, prev, verdict, now))
    }
  })
}
