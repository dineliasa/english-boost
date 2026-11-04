/**
 * Themen der Lernbibliothek. Jede Aufgabe verweist auf genau ein Thema.
 * unit: Green Line 2, 0 = Wiederholung Klasse 5.
 * confirmed: durch Schulmaterial der Familie bestätigt (Workbook, Grammatikkarte).
 */
export interface TopicInfo {
  label: string
  unit?: number
  confirmed: boolean
}

export const TOPICS = {
  // Wortschatz
  'vocab.everyday': { label: 'Alltag', unit: 0, confirmed: true },
  'vocab.school': { label: 'Schule', unit: 2, confirmed: true },
  'vocab.family-friends': { label: 'Familie und Freunde', unit: 1, confirmed: true },
  'vocab.free-time': { label: 'Freizeit', unit: 1, confirmed: true },
  'vocab.london-city': { label: 'London und Stadt', unit: 3, confirmed: true },
  'vocab.sport-health': { label: 'Sport und Gesundheit', unit: 4, confirmed: true },
  'vocab.media-communication': { label: 'Medien und Kommunikation', unit: 5, confirmed: true },

  // Grammatik: Wiederholung Klasse 5
  'grammar.to-be': { label: 'to be (am, is, are)', unit: 0, confirmed: true },
  'grammar.have-got': { label: 'have got', unit: 0, confirmed: true },
  'grammar.pronouns': { label: 'Personalpronomen', unit: 0, confirmed: true },
  'grammar.articles-plural': { label: 'Artikel und Plural', unit: 0, confirmed: true },
  'grammar.simple-present': { label: 'Simple Present', unit: 0, confirmed: true },
  'grammar.present-progressive': { label: 'Present Progressive', unit: 0, confirmed: true },
  'grammar.negations': { label: 'Verneinung', unit: 0, confirmed: true },
  'grammar.questions': { label: 'Fragen', unit: 0, confirmed: true },
  // Grammatik: Klasse 6
  'grammar.simple-past': { label: 'Simple Past', unit: 1, confirmed: true },
  'grammar.simple-past-questions': { label: 'Simple Past: Fragen und Verneinung', unit: 1, confirmed: true },
  'grammar.past-progressive': { label: 'Past Progressive', unit: 2, confirmed: true },
  'grammar.relative-clauses': { label: 'Relativsätze', unit: 2, confirmed: false },
  'grammar.going-to': { label: 'Zukunft mit going to', unit: 3, confirmed: false },
  'grammar.some-any': { label: 'some, any, every, no', unit: 3, confirmed: false },
  'grammar.comparison': { label: 'Steigerung und Vergleich', confirmed: true },
  'grammar.adverbs': { label: 'Adverbien der Art und Weise', confirmed: true },
  'grammar.present-perfect': { label: 'Present Perfect', unit: 4, confirmed: false },
  'grammar.modals': { label: 'Modalverben (must, can, have to)', unit: 4, confirmed: false },
  'grammar.conditional-1': { label: 'if-Sätze (Typ 1)', unit: 5, confirmed: false },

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
