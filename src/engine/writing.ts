/** Regelbasierte Hilfen für Schreibaufgaben. Deterministisch, ohne KI. */

export const countWords = (text: string) => text.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length

/** „who / which / that“ ist erfüllt, wenn eines der Wörter als ganzes Wort vorkommt. */
export function usesStructure(text: string, item: string): boolean {
  return item
    .split(' / ')
    .map((w) => w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .some((w) => new RegExp(`\\b${w}\\b`, 'i').test(text))
}
