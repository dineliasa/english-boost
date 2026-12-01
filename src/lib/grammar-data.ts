import { useLiveQuery } from 'dexie-react-hooks'
import { library } from '@/content/library'
import { db } from '@/db/db'
import { moduleProgress, sortModules, type ModuleProgress } from '@/engine/grammar'

export const grammarModules = sortModules(library.grammar)
export const getModule = (id: string) => grammarModules.find((m) => m.id === id)

const moduleIds = [...new Set(grammarModules.flatMap((m) => [...m.practice, ...m.check]))]

/** Lernstand aller Grammatikmodule, live aus den gespeicherten Versuchen berechnet */
export function useGrammarProgress() {
  return useLiveQuery(async () => {
    const attempts = moduleIds.length ? await db.attempts.where('exerciseId').anyOf(moduleIds).toArray() : []
    return new Map<string, ModuleProgress>(grammarModules.map((m) => [m.id, moduleProgress(m, attempts)]))
  }, [])
}

export const GRADE_LABEL = (grade: number) => `Klasse ${grade}`
