import { z } from 'zod'

/**
 * Inhaltsmodell der Aufgabenbibliothek.
 * Alle Lerninhalte sind statische, versionierte JSON-Dateien in src/content/data.
 * Sie werden beim Build und in tests/content gegen diese Schemas geprüft.
 */

export const COMPETENCIES = [
  'vocabulary',
  'grammar',
  'sentence',
  'reading',
  'listening',
  'writing',
  'translation',
] as const
export const Competency = z.enum(COMPETENCIES)
export type Competency = z.infer<typeof Competency>

export const COMPETENCY_LABEL: Record<Competency, string> = {
  vocabulary: 'Wortschatz',
  grammar: 'Grammatik',
  sentence: 'Satzbau',
  reading: 'Leseverstehen',
  listening: 'Hörverstehen',
  writing: 'Schreiben',
  translation: 'Übersetzen',
}

/** Placement-Bereiche laut Brief */
export const PLACEMENT_AREAS = ['vocabulary', 'grammar', 'sentence', 'reading', 'translation'] as const

/** confirmed = durch Schulmaterial bestätigt, provisional = Thema vermutet (z. B. Unit 4/5) */
export const ContentStatus = z.enum(['confirmed', 'provisional'])

export const Difficulty = z.number().int().min(1).max(5)
export const Unit = z.number().int().min(0).max(6) // 0 = Wiederholung Klasse 5

const id = z.string().regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/, 'IDs: kleingeschrieben, Punkt oder Bindestrich')

const ExerciseBase = z.object({
  id,
  competency: Competency,
  topic: z.string().min(1),
  unit: Unit.optional(),
  difficulty: Difficulty,
  /** Arbeitsanweisung auf Deutsch */
  instruction: z.string().min(1),
  /** Der eigentliche Aufgabeninhalt (meist Englisch). "___" markiert eine Lücke. */
  prompt: z.string().min(1),
  /** Optionaler Lesetext, der über der Aufgabe steht (Absätze durch Leerzeile getrennt) */
  context: z.string().optional(),
  /** Erklärung auf Deutsch, wird nach der Antwort gezeigt */
  explanation: z.string().min(1),
  /** Fehlerkategorie für die Lernlogik, z. B. "past.did-plus-infinitive" */
  errorTag: z.string().optional(),
  status: ContentStatus.default('confirmed'),
})

export const ChoiceExercise = ExerciseBase.extend({
  type: z.literal('choice'),
  options: z.array(z.string().min(1)).min(2).max(5),
  /** Index der richtigen Option */
  correctIndex: z.number().int().min(0),
})

export const TextExercise = ExerciseBase.extend({
  type: z.literal('text'),
  /**
   * Alle als richtig akzeptierten Antworten. Die erste (ausgeschrieben) ist die Musterlösung.
   * Muster wie "{TV|television}" werden beim Laden ausgeschrieben (src/content/expand.ts).
   */
  answers: z.array(z.string().min(1)).min(1),
  /** Form, die so im Schulbuch steht, falls mehrere Formen korrekt sind */
  bookForm: z.string().optional(),
  caseSensitive: z.boolean().default(false),
})

export const OrderExercise = ExerciseBase.extend({
  type: z.literal('order'),
  /** Wörter/Satzteile in richtiger Reihenfolge; die App mischt sie */
  tokens: z.array(z.string().min(1)).min(2),
  /** Weitere korrekte Reihenfolgen als ganze Sätze (Muster erlaubt) */
  alternatives: z.array(z.string()).default([]),
})

export const Exercise = z.discriminatedUnion('type', [ChoiceExercise, TextExercise, OrderExercise])
export type Exercise = z.infer<typeof Exercise>
export type ExerciseType = Exercise['type']

export const VocabularyItem = z.object({
  id,
  en: z.string().min(1),
  /** Deutsche Bedeutungen; jede wird bei der Abfrage DE→EN… bzw. EN→DE akzeptiert */
  de: z.array(z.string().min(1)).min(1),
  /** Weitere akzeptierte englische Formen, z. B. "mum" / "mom" */
  enAlternatives: z.array(z.string()).default([]),
  example: z.string().min(1),
  exampleDe: z.string().optional(),
  topic: z.string().min(1),
  unit: Unit.optional(),
  difficulty: Difficulty,
  partOfSpeech: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase', 'other']),
  ipa: z.string().optional(),
  /** provisional = vom unscharfen Foto der Word bank gelesen, im Buch gegenprüfen */
  status: ContentStatus.default('confirmed'),
})
export type VocabularyItem = z.infer<typeof VocabularyItem>

export const ExplanationBlock = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), de: z.string() }),
  z.object({ kind: z.literal('rule'), de: z.string() }),
  z.object({ kind: z.literal('example'), en: z.string(), de: z.string().optional() }),
  z.object({ kind: z.literal('table'), head: z.array(z.string()), rows: z.array(z.array(z.string())) }),
  z.object({ kind: z.literal('warning'), de: z.string() }),
])

/** Klassenstufe 5 bis 8 */
export const Grade = z.number().int().min(5).max(8)
export type Grade = z.infer<typeof Grade>

export const GrammarModule = z.object({
  id,
  /** Englischer Fachbegriff, z. B. "Simple Present" */
  title: z.string(),
  /** Deutscher Titel für die Oberfläche */
  titleDe: z.string(),
  /** Reihenfolge innerhalb der Klassenstufe */
  order: z.number().int(),
  /** Klasse, in der das Thema im Unterricht drankommt */
  grade: Grade,
  /** Unit im Schulbuch dieser Klasse, falls bekannt. Ohne Unit gilt: ganzes Schuljahr. */
  unit: Unit.optional(),
  /** Thema aus TOPICS, dem alle Aufgaben des Moduls zugeordnet sind */
  topic: z.string().min(1),
  /** Deutsche Namen der Fehlerarten (errorTag der Aufgaben), für die Auswertung der Lernkontrolle */
  errorTags: z.record(z.string(), z.string().min(1)),
  status: ContentStatus,
  summary: z.string(),
  explanation: z.array(ExplanationBlock).min(1),
  /** Übungen im Modul (IDs aus exercises) */
  practice: z.array(id).min(1),
  /** Lernkontrolle: separate Aufgaben */
  check: z.array(id).min(1),
})
export type GrammarModule = z.infer<typeof GrammarModule>

export const ReadingText = z.object({
  id,
  title: z.string(),
  level: Difficulty,
  topic: z.string(),
  unit: Unit.optional(),
  /** Absätze */
  body: z.array(z.string().min(1)).min(1),
  glossary: z.array(z.object({ en: z.string(), de: z.string() })).default([]),
  questions: z.array(id).min(1),
  /** Hörtext über Browser-Sprachausgabe (TTS). Echte Audiodateien optional später. */
  audio: z.enum(['tts', 'none']).default('tts'),
})
export type ReadingText = z.infer<typeof ReadingText>

export const WritingTask = z.object({
  id,
  title: z.string(),
  unit: Unit.optional(),
  difficulty: Difficulty,
  instructionDe: z.string(),
  /** Pflichtwörter/-strukturen, die im Text vorkommen sollen */
  mustUse: z.array(z.string()).default([]),
  minWords: z.number().int().min(1),
  maxWords: z.number().int().min(1),
  /** Musterlösung (geprüft), wird erst nach dem Schreiben gezeigt */
  modelAnswer: z.string(),
  /** Checkliste zur Selbstkontrolle */
  checklistDe: z.array(z.string()).min(1),
})
export type WritingTask = z.infer<typeof WritingTask>
