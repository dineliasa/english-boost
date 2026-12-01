import Dexie, { type EntityTable } from 'dexie'
import type { Competency, ExerciseType } from '@/content/schema'

/**
 * Lokale Datenbank (IndexedDB über Dexie). Alle Daten bleiben auf dem Gerät.
 * Lerninhalte liegen NICHT hier, sondern als statische Bibliothek in src/content.
 * Hier steht nur, was der Schüler getan hat. Abgeleitete Werte (Fortschritt, Empfehlung,
 * Wochenübersicht) werden aus diesen Rohdaten berechnet und nicht gespeichert.
 */

export interface StudentProfile {
  id: 'me'
  /** Nur Vor- oder Spitzname, keine weiteren personenbezogenen Daten */
  displayName: string
  grade: 5 | 6 | 7 | 8
  /** Aktuelle Unit im Schulbuch, steuert welche Themen freigegeben sind */
  currentUnit: number
  dailyGoalMinutes: number
  goals: string[]
  createdAt: number
}

export interface ParentSettings {
  id: 'parent'
  /** PBKDF2-Hash der Eltern-PIN (Web Crypto). Klartext wird nie gespeichert. */
  pinHash: string
  pinSalt: string
  createdAt: number
}

export type SessionKind = 'placement' | 'exam' | 'daily' | 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'writing'

export interface LearningSession {
  id: string
  kind: SessionKind
  /** z. B. Grammatikmodul-ID oder Text-ID */
  refId?: string
  startedAt: number
  endedAt?: number
}

export interface ExerciseAttempt {
  id: string
  sessionId: string
  /** Aufgaben-ID oder "vocab:<itemId>:<richtung>" */
  exerciseId: string
  competency: Competency
  topic: string
  exerciseType: ExerciseType | 'vocab-choice' | 'vocab-text'
  difficulty: number
  answer: string
  correct: boolean
  /** Ein Tippfehler daneben: zählt als falsch, bekommt aber freundlicheres Feedback */
  nearMiss: boolean
  errorTag?: string
  durationMs: number
  /** Version der Bewertungslogik, damit Ergebnisse reproduzierbar bleiben */
  engineVersion: number
  createdAt: number
}

export interface VocabularyProgress {
  itemId: string
  /** Leitner-Box 1–5 */
  box: number
  dueAt: number
  correctCount: number
  wrongCount: number
  lastSeenAt: number
  /** Wann das Wort zum ersten Mal gelernt wurde (für die Tagesgrenze neuer Wörter) */
  introducedAt?: number
}

export interface WritingSubmission {
  id: string
  taskId: string
  /** Originaltext, wird nie verändert */
  originalText: string
  /** Ergebnis des Regelchecks zum Zeitpunkt der Abgabe */
  findings: { ruleId: string; start: number; end: number; messageDe: string }[]
  checklistDone: string[]
  createdAt: number
}

export interface PlacementResult {
  id: string
  sessionId: string
  /** Pro Bereich: erreichte Stufe (0–5) und Begründung */
  areas: Record<string, { level: number; correct: number; total: number; reasonDe: string }>
  engineVersion: number
  createdAt: number
}

export interface IssueReport {
  id: string
  exerciseId: string
  note: string
  createdAt: number
  resolved: boolean
}

export class EnglishBoostDB extends Dexie {
  profile!: EntityTable<StudentProfile, 'id'>
  parent!: EntityTable<ParentSettings, 'id'>
  sessions!: EntityTable<LearningSession, 'id'>
  attempts!: EntityTable<ExerciseAttempt, 'id'>
  vocabProgress!: EntityTable<VocabularyProgress, 'itemId'>
  writing!: EntityTable<WritingSubmission, 'id'>
  placements!: EntityTable<PlacementResult, 'id'>
  reports!: EntityTable<IssueReport, 'id'>

  constructor(name = 'english-boost') {
    super(name)
    this.version(1).stores({
      profile: 'id',
      parent: 'id',
      sessions: 'id, kind, startedAt',
      attempts: 'id, sessionId, exerciseId, competency, topic, createdAt, [competency+createdAt], [topic+createdAt]',
      vocabProgress: 'itemId, dueAt, box',
      writing: 'id, taskId, createdAt',
      placements: 'id, createdAt',
      reports: 'id, exerciseId, resolved, createdAt',
    })
  }
}

export const db = new EnglishBoostDB()

export const newId = (): string => crypto.randomUUID()
