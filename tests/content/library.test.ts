import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { Exercise, GrammarModule, ReadingText, VocabularyItem, WritingTask } from '@/content/schema'
import { checkOrder, checkText } from '@/engine/answer'

/**
 * Qualitätsprüfung der Aufgabenbibliothek. Läuft vor jedem Build.
 */
const files = import.meta.glob<{ default: unknown }>('/src/content/data/*.json', { eager: true })
const SCHEMAS = { exercises: Exercise, vocabulary: VocabularyItem, grammar: GrammarModule, reading: ReadingText, writing: WritingTask } as const

const parsed: Record<keyof typeof SCHEMAS, unknown[]> = { exercises: [], vocabulary: [], grammar: [], reading: [], writing: [] }

for (const [path, mod] of Object.entries(files)) {
  const kind = path.split('/').pop()!.split('.')[0] as keyof typeof SCHEMAS
  describe(`Datei ${path}`, () => {
    it('hat einen bekannten Typ', () => expect(Object.keys(SCHEMAS)).toContain(kind))
    it('entspricht dem Schema', () => {
      const res = z.array(SCHEMAS[kind] as z.ZodType).safeParse(mod.default)
      if (!res.success) throw new Error(z.prettifyError(res.error))
      parsed[kind].push(...res.data)
    })
  })
}

describe('Bibliothek gesamt', () => {
  it('IDs sind eindeutig', () => {
    for (const list of Object.values(parsed)) {
      const ids = (list as { id: string }[]).map((x) => x.id)
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    }
  })

  it('jede Musterlösung besteht die eigene Prüfung', () => {
    for (const e of parsed.exercises as Exercise[]) {
      if (e.type === 'text') for (const a of e.answers) expect(checkText(a, e.answers, { caseSensitive: e.caseSensitive }).verdict, e.id).toBe('correct')
      if (e.type === 'order') expect(checkOrder(e.tokens, e.tokens, e.alternatives), e.id).toBe('correct')
      if (e.type === 'choice') {
        expect(e.correctIndex, e.id).toBeLessThan(e.options.length)
        expect(new Set(e.options.map((o) => o.trim().toLowerCase())).size, `${e.id}: doppelte Optionen`).toBe(e.options.length)
      }
    }
  })

  it('Querverweise zeigen auf vorhandene Aufgaben', () => {
    const ids = new Set((parsed.exercises as Exercise[]).map((e) => e.id))
    for (const m of parsed.grammar as GrammarModule[]) for (const id of [...m.practice, ...m.check]) expect(ids.has(id), `${m.id} → ${id}`).toBe(true)
    for (const t of parsed.reading as ReadingText[]) for (const id of t.questions) expect(ids.has(id), `${t.id} → ${id}`).toBe(true)
  })

  it('Lücken-Aufgaben enthalten eine Lücke', () => {
    for (const e of parsed.exercises as Exercise[]) {
      if (e.type === 'text' && e.instruction.toLowerCase().includes('lücke')) expect(e.prompt, e.id).toContain('___')
    }
  })
})
