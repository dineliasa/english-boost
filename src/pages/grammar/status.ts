import type { ModuleProgress, ModuleState } from '@/engine/grammar'
import { CHECK_SIZE, PRACTICE_SIZE } from '@/engine/grammar'

export const STATE_BADGE: Record<ModuleState, { label: string; tone: 'neutral' | 'brand' | 'almost' | 'correct' }> = {
  new: { label: 'neu', tone: 'neutral' },
  started: { label: 'angefangen', tone: 'almost' },
  practised: { label: 'bereit für die Kontrolle', tone: 'brand' },
  'check-failed': { label: 'fast geschafft', tone: 'almost' },
  passed: { label: 'geschafft', tone: 'correct' },
}

/** Kurzer Stand in einer Zeile, z. B. für Listen */
export function progressLine(p: ModuleProgress, practiceTotal = PRACTICE_SIZE): string {
  if (p.best) return `Lernkontrolle: ${p.best.correct} von ${p.best.total} richtig`
  if (p.practised > 0) return `${p.practised} von ${practiceTotal} Übungen gemacht`
  return `${practiceTotal} Übungen, ${CHECK_SIZE} Fragen in der Lernkontrolle`
}
