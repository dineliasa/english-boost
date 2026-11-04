import { useLiveQuery } from 'dexie-react-hooks'
import { library } from '@/content/library'
import { db, type VocabularyProgress } from '@/db/db'
import { isDifficult, isDue, statusOf } from '@/engine/vocab'

export function useVocabProgress() {
  return useLiveQuery(async () => new Map((await db.vocabProgress.toArray()).map((p) => [p.itemId, p] as const)), [])
}

export interface VocabCounts {
  total: number
  new: number
  learning: number
  mastered: number
  due: number
  difficult: number
}

export function countVocab(progress: ReadonlyMap<string, VocabularyProgress>, topic?: string, now = Date.now()): VocabCounts {
  const items = topic ? library.vocabulary.filter((v) => v.topic === topic) : library.vocabulary
  const c: VocabCounts = { total: items.length, new: 0, learning: 0, mastered: 0, due: 0, difficult: 0 }
  for (const v of items) {
    const p = progress.get(v.id)
    c[statusOf(p)]++
    if (p && isDue(p, now)) c.due++
    if (isDifficult(p)) c.difficult++
  }
  return c
}

/** Themen in Buchreihenfolge */
export function vocabTopics(): { topic: string; unit: number }[] {
  const seen = new Map<string, number>()
  for (const v of library.vocabulary) if (!seen.has(v.topic)) seen.set(v.topic, v.unit ?? 0)
  return [...seen.entries()].map(([topic, unit]) => ({ topic, unit })).sort((a, b) => a.unit - b.unit)
}
