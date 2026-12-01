import type { Competency } from '@/content/schema'
import type { SessionKind } from '@/db/db'

/** Wohin eine Empfehlung für einen Kompetenzbereich führt */
export const AREA_ROUTE: Record<Competency, string> = {
  vocabulary: '/vokabeln',
  grammar: '/grammatik',
  sentence: '/grammatik',
  reading: '/ueben/lesen',
  listening: '/ueben/lesen',
  writing: '/ueben/schreiben',
  translation: '/grammatik',
}

export const SESSION_LABEL: Record<SessionKind, string> = {
  placement: 'Einstufungstest',
  exam: 'Probearbeit',
  daily: 'Tageseinheit',
  vocabulary: 'Vokabeln',
  grammar: 'Grammatik',
  reading: 'Lesen',
  listening: 'Hören',
  writing: 'Schreiben',
}
