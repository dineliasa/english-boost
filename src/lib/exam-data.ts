import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'
import { dayStart, type Exam, type ExamStep } from '@/content/exams'
import { library } from '@/content/library'
import type { Exercise } from '@/content/schema'
import { db, type LearningSession, type WritingSubmission } from '@/db/db'
import { firstAnswers } from '@/engine/grammar'
import { useGrammarProgress } from './grammar-data'

export const probeExercises = (exam: Exam): Exercise[] => library.exercises.filter((e) => e.id.startsWith(exam.probePrefix))

export const vocabRef = (units: readonly number[]) => `unit:${units.join(',')}`

export interface SectionResult {
  id: string
  label: string
  practiceTo: string
  correct: number
  total: number
}

export interface ProbeResult {
  session: LearningSession
  correct: number
  total: number
  sections: SectionResult[]
}

export interface ExamState {
  probe?: ProbeResult
  submissions: WritingSubmission[]
  vocabSessions: LearningSession[]
  /** Beendete Lese-Einheiten (refId = Lesetext-ID) */
  readingSessions: LearningSession[]
}

/** Probearbeit-Ergebnis (letzte beendete Runde), Schreib-Abgaben und Vokabel-Einheiten zur Arbeit. Alles live aus der Datenbank. */
export function useExamState(exam: Exam): ExamState | undefined {
  return useLiveQuery(async () => {
    const sessions = await db.sessions.toArray()
    const probeSession = sessions
      .filter((s) => s.kind === 'exam' && s.refId === exam.id && s.endedAt)
      .sort((a, b) => b.endedAt! - a.endedAt!)[0]
    let probe: ProbeResult | undefined
    if (probeSession) {
      const attempts = firstAnswers(await db.attempts.where('sessionId').equals(probeSession.id).toArray())
      const byId = new Map(probeExercises(exam).map((e) => [e.id, e]))
      const sections = exam.sections.map((sec) => {
        const mine = attempts.filter((a) => {
          const e = byId.get(a.exerciseId)
          return e && sec.match(e)
        })
        return { id: sec.id, label: sec.label, practiceTo: sec.practiceTo, correct: mine.filter((a) => a.correct).length, total: mine.length }
      })
      probe = { session: probeSession, correct: attempts.filter((a) => a.correct).length, total: attempts.length, sections: sections.filter((s) => s.total > 0) }
    }
    const submissions = (await db.writing.where('taskId').equals(exam.writingTaskId).toArray()).sort((a, b) => b.createdAt - a.createdAt)
    const vocabSessions = sessions.filter((s) => s.kind === 'vocabulary' && s.refId?.startsWith('unit:') && s.endedAt)
    const readingSessions = sessions.filter((s) => s.kind === 'reading' && s.endedAt)
    return { probe, submissions, vocabSessions, readingSessions }
  }, [exam.id])
}

/** Ist ein Schritt im Tagesplan erledigt? Abgeleitet aus echten Daten, nichts wird abgehakt. */
export function useStepDone(exam: Exam) {
  const grammar = useGrammarProgress()
  const state = useExamState(exam)
  const ready = !!grammar && !!state
  const isDone = useCallback(
    (step: ExamStep, date: string): boolean => {
      if (!grammar || !state) return false
      switch (step.kind) {
        case 'grammar':
          return !!step.module && grammar.get(step.module)?.state === 'passed'
        case 'probe':
          return !!state.probe
        case 'writing':
          return state.submissions.length > 0
        case 'reading':
          return state.readingSessions.some((s) => s.refId === step.text)
        case 'vocab': {
          // Vokabel-Einheit zu genau diesen Units, beendet an diesem Plan-Tag oder später
          const ref = vocabRef(step.units ?? [])
          return state.vocabSessions.some((s) => s.refId === ref && s.endedAt! >= dayStart(date))
        }
      }
    },
    [grammar, state],
  )
  return { ready, isDone, state }
}

/** Kleiner Wert im localStorage (Entwurf, „Was war schwer?“). Bewusst nicht in Dexie, siehe ADR 023. */
export function useLocalValue<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (v: T) => {
      setValue(v)
      try {
        localStorage.setItem(key, JSON.stringify(v))
      } catch {
        // Speicher voll oder gesperrt: Wert bleibt nur für diese Sitzung
      }
    },
    [key],
  )
  return [value, set]
}

export const draftKey = (exam: Exam) => `eb.exam.${exam.id}.draft`
export const feedbackKey = (exam: Exam) => `eb.exam.${exam.id}.feedback`
