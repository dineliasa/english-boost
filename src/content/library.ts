import { z } from 'zod'
import { expandAll } from './expand'
import { Exercise, GrammarModule, ReadingText, VocabularyItem, WritingTask } from './schema'

/**
 * Lädt und prüft die Aufgabenbibliothek (alle JSON-Dateien in ./data).
 * Ungültige Inhalte werfen sofort einen Fehler. Der Content-Test fängt das vor dem Build ab.
 */
const files = import.meta.glob<{ default: unknown }>('./data/*.json', { eager: true })

const SCHEMAS = {
  exercises: Exercise,
  vocabulary: VocabularyItem,
  grammar: GrammarModule,
  reading: ReadingText,
  writing: WritingTask,
} as const
type Kind = keyof typeof SCHEMAS

export interface Library {
  exercises: Exercise[]
  vocabulary: VocabularyItem[]
  grammar: GrammarModule[]
  reading: ReadingText[]
  writing: WritingTask[]
}

export function kindOf(path: string): Kind {
  const kind = path.split('/').pop()!.split('.')[0]
  if (!(kind! in SCHEMAS)) throw new Error(`Unbekannter Inhaltstyp: ${path}`)
  return kind as Kind
}

/** Muster ausschreiben, damit die Prüfung mit fertigen Sätzen arbeitet */
export function prepareExercise(e: Exercise): Exercise {
  if (e.type === 'text') return { ...e, answers: expandAll(e.answers) }
  if (e.type === 'order') return { ...e, alternatives: expandAll(e.alternatives) }
  return e
}

export function loadLibrary(source: Record<string, { default: unknown }> = files): Library {
  const lib: Library = { exercises: [], vocabulary: [], grammar: [], reading: [], writing: [] }
  for (const path of Object.keys(source).sort()) {
    const kind = kindOf(path)
    const res = z.array(SCHEMAS[kind] as z.ZodType).safeParse(source[path]!.default)
    if (!res.success) throw new Error(`${path}:\n${z.prettifyError(res.error)}`)
    ;(lib[kind] as unknown[]).push(...res.data)
  }
  lib.exercises = lib.exercises.map(prepareExercise)
  return lib
}

export const library = loadLibrary()

const exerciseIndex = new Map(library.exercises.map((e) => [e.id, e]))
export const getExercise = (id: string) => exerciseIndex.get(id)
