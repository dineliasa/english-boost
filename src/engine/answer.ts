/**
 * Antwortprüfung. Deterministisch, ohne KI.
 *
 * Regeln:
 * 1. Normalisieren: Leerzeichen, typografische Apostrophe/Anführungszeichen, Satzzeichen am Ende,
 *    Groß-/Kleinschreibung (wenn nicht ausdrücklich verlangt).
 * 2. Kurz- und Langformen sind gleichwertig: "don't" = "do not", "I'm" = "I am".
 *    Nur eindeutige Formen. "'s" und "'d" werden NICHT aufgelöst (is/has, had/would).
 * 3. Kommas werden ignoriert ("If it rains, we …" = "If it rains we …").
 * 4. Ein einzelner Tippfehler (Levenshtein-Distanz 1) bei Antworten ab 4 Buchstaben
 *    ist "fast richtig": zählt als falsch, Feedback ist aber freundlicher.
 */

export type Verdict = 'correct' | 'almost' | 'wrong'

export interface CheckResult {
  verdict: Verdict
  /** Die akzeptierte Antwort, die am nächsten liegt (für Feedback) */
  closest: string
}

const CONTRACTIONS: [RegExp, string][] = [
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bain't\b/g, 'am not'],
  [/\b(\w+)n't\b/g, '$1 not'],
  [/\bi'm\b/g, 'i am'],
  [/\b(\w+)'re\b/g, '$1 are'],
  [/\b(\w+)'ve\b/g, '$1 have'],
  [/\b(\w+)'ll\b/g, '$1 will'],
  [/\blet's\b/g, 'let us'],
]

export function normalize(input: string, caseSensitive = false): string {
  let s = input
    .normalize('NFC')
    .replace(/[‘’‛`´]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?…]+$/u, '')
    .replace(/,/g, ' ')
    .replace(/\s+([;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  if (!caseSensitive) s = s.toLowerCase()
  return s
}

/** Vergleichsform: normalisiert und Kurzformen aufgelöst */
export function canonical(input: string, caseSensitive = false): string {
  let s = normalize(input, caseSensitive)
  // Kurzformen-Ersetzung arbeitet auf Kleinbuchstaben, Groß-/Kleinschreibung bleibt sonst erhalten
  for (const [re, rep] of CONTRACTIONS) {
    const flags = re.flags.includes('i') ? re.flags : re.flags + 'i'
    s = s.replace(new RegExp(re.source, flags), rep)
  }
  return s.replace(/\s+/g, ' ').trim()
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost)
    }
    prev = cur
  }
  return prev[b.length]!
}

export function checkText(
  given: string,
  accepted: readonly string[],
  opts: { caseSensitive?: boolean; allowAlmost?: boolean } = {},
): CheckResult {
  const { caseSensitive = false, allowAlmost = true } = opts
  if (accepted.length === 0) throw new Error('checkText: keine akzeptierten Antworten')
  const g = canonical(given, caseSensitive)
  let closest = accepted[0]!
  let best = Infinity
  for (const a of accepted) {
    const c = canonical(a, caseSensitive)
    if (c === g) return { verdict: 'correct', closest: a }
    const d = levenshtein(c, g)
    if (d < best) {
      best = d
      closest = a
    }
  }
  if (g.length === 0) return { verdict: 'wrong', closest }
  if (allowAlmost && best === 1 && canonical(closest, caseSensitive).length >= 4) {
    return { verdict: 'almost', closest }
  }
  return { verdict: 'wrong', closest }
}

export function checkChoice(selectedIndex: number, correctIndex: number): Verdict {
  return selectedIndex === correctIndex ? 'correct' : 'wrong'
}

/**
 * Satzbau-Aufgabe: gelegte Reihenfolge gegen Lösung und Alternativen.
 * Groß-/Kleinschreibung zählt nicht, weil Bausteine ihre Schreibung behalten
 * ("My" bleibt groß, auch wenn es nicht am Satzanfang steht).
 */
export function checkOrder(given: readonly string[], solution: readonly string[], alternatives: readonly string[] = []): Verdict {
  const sentence = given.join(' ')
  const ok = [solution.join(' '), ...alternatives].some((s) => canonical(s) === canonical(sentence))
  return ok ? 'correct' : 'wrong'
}
