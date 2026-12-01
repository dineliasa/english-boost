/**
 * Themen der Lernbibliothek. Jede Aufgabe verweist auf genau ein Thema.
 * grade: Klasse, in der das Thema drankommt. Ohne Angabe gilt Klasse 6 (Green Line 2).
 * unit: Unit im Schulbuch dieser Klasse, 0 = Wiederholung am Schuljahresanfang.
 * confirmed: durch Schulmaterial der Familie bestätigt (Workbook, Grammatikkarte, Inhaltsverzeichnis).
 */
export interface TopicInfo {
  label: string
  grade?: 5 | 6 | 7 | 8
  unit?: number
  confirmed: boolean
}

/** Klasse, auf die sich Units ohne grade-Angabe beziehen */
export const DEFAULT_TOPIC_GRADE = 6

export const TOPICS = {
  // Wortschatz
  'vocab.everyday': { label: 'Alltag', unit: 0, confirmed: true },
  // Grundwortschatz, der nicht in der Word bank von Green Line 2 steht (früher Unit 1 und 2)
  'vocab.school': { label: 'Schule', unit: 0, confirmed: true },
  'vocab.family-friends': { label: 'Familie und Freunde', unit: 0, confirmed: true },
  'vocab.free-time': { label: 'Freizeit', unit: 0, confirmed: true },
  // Word bank Green Line 2, Unit 1 und 2 (Fotos vom 01.12.2026)
  'vocab.gl2-u1a': { label: 'My friends and I: Check-in und Station 1', unit: 1, confirmed: true },
  'vocab.gl2-u1b': { label: 'My friends and I: Station 2 und 3', unit: 1, confirmed: true },
  'vocab.gl2-u1c': { label: 'My friends and I: Story und Extras', unit: 1, confirmed: true },
  'vocab.gl2-u2a': { label: "Let's discover TTS!: Check-in und Station 1", unit: 2, confirmed: true },
  'vocab.gl2-u2b': { label: "Let's discover TTS!: Station 2 und Jobs", unit: 2, confirmed: true },
  'vocab.gl2-u2c': { label: "Let's discover TTS!: Story und Präsentation", unit: 2, confirmed: true },
  'vocab.london-city': { label: 'London und Stadt', unit: 3, confirmed: true },
  'vocab.sport-health': { label: 'Sport und Gesundheit', unit: 4, confirmed: true },
  'vocab.media-communication': { label: 'Medien und Kommunikation', unit: 5, confirmed: true },

  // Grammatik: Klasse 5
  'grammar.pronouns': { label: 'Personalpronomen', grade: 5, confirmed: true },
  'grammar.to-be': { label: 'to be (am, is, are)', grade: 5, confirmed: true },
  'grammar.have-got': { label: 'have got', grade: 5, confirmed: true },
  'grammar.articles-plural': { label: 'Artikel und Plural', grade: 5, confirmed: true },
  'grammar.simple-present': { label: 'Simple Present', grade: 5, confirmed: true },
  'grammar.present-progressive': { label: 'Present Progressive', grade: 5, confirmed: true },
  'grammar.present-vs-progressive': { label: 'Simple Present oder Present Progressive', grade: 5, confirmed: true },
  'grammar.questions': { label: 'Fragen', grade: 5, confirmed: true },
  'grammar.negations': { label: 'Verneinung', grade: 5, confirmed: true },
  'grammar.word-order': { label: 'Satzstellung', grade: 5, confirmed: true },
  // Grammatik: Klasse 6 (Green Line 2, Units laut Inhaltsverzeichnis)
  'grammar.simple-past': { label: 'Simple Past', grade: 6, unit: 1, confirmed: true },
  'grammar.simple-past-questions': { label: 'Simple Past: Fragen und Verneinung', grade: 6, unit: 1, confirmed: true },
  'grammar.comparison': { label: 'Steigerung und Vergleich', grade: 6, unit: 1, confirmed: true },
  'grammar.relative-clauses': { label: 'Relativsätze', grade: 6, unit: 2, confirmed: true },
  'grammar.contact-clauses': { label: 'Relativsätze ohne Relativpronomen', grade: 6, unit: 2, confirmed: true },
  'grammar.past-progressive': { label: 'Past Progressive', grade: 6, unit: 2, confirmed: true },
  'grammar.adverbs': { label: 'Adverbien der Art und Weise', grade: 6, unit: 3, confirmed: true },
  'grammar.some-any': { label: 'some, any, every, no', grade: 6, unit: 3, confirmed: true },
  'grammar.going-to': { label: 'Zukunft mit going to', grade: 6, unit: 3, confirmed: true },
  'grammar.present-perfect': { label: 'Present Perfect', grade: 6, unit: 4, confirmed: true },
  'grammar.present-perfect-vs-past': { label: 'Present Perfect oder Simple Past', grade: 6, unit: 4, confirmed: true },
  'grammar.question-tags': { label: 'Frageanhängsel (question tags)', grade: 6, unit: 5, confirmed: true },
  'grammar.modals': { label: 'Modalverben und Ersatzformen', grade: 6, unit: 5, confirmed: true },
  'grammar.will-future': { label: 'Zukunft mit will', grade: 6, unit: 6, confirmed: true },
  'grammar.conditional-1': { label: 'if-Sätze (Typ 1)', grade: 6, unit: 6, confirmed: true },
  'grammar.conditional-2': { label: 'if-Sätze (Typ 2)', grade: 6, unit: 6, confirmed: true },

  // Satzbau
  'sentence.statements': { label: 'Aussagesätze bauen', confirmed: true },
  'sentence.questions': { label: 'Fragen bauen', confirmed: true },
  'sentence.time-place': { label: 'Orts- und Zeitangaben', confirmed: true },
  'sentence.complex': { label: 'Längere Sätze', confirmed: true },

  // Leseverstehen
  'reading.detail': { label: 'Einzelheiten finden', confirmed: true },
  'reading.gist': { label: 'Worum geht es?', confirmed: true },
  'reading.inference': { label: 'Zwischen den Zeilen lesen', confirmed: true },
  'reading.words': { label: 'Wörter aus dem Text verstehen', confirmed: true },

  // Übersetzen
  'translation.de-en': { label: 'Deutsch → Englisch', confirmed: true },
} as const satisfies Record<string, TopicInfo>

export type TopicId = keyof typeof TOPICS

export const topicLabel = (id: string): string => (TOPICS as Record<string, TopicInfo>)[id]?.label ?? id
