/**
 * Schreibt Lösungsmuster aus: "{TV|television} at {8|eight}" → 4 Sätze.
 * Verschachtelung erlaubt. Eine leere Option macht etwas optional: "I {really |}like it".
 * So fehlen keine korrekten Varianten, und die Bibliothek bleibt lesbar.
 */
export function expand(pattern: string): string[] {
  const start = pattern.indexOf('{')
  if (start === -1) return [pattern.replace(/\s+/g, ' ').trim()]
  let depth = 0
  let end = -1
  for (let i = start; i < pattern.length; i++) {
    if (pattern[i] === '{') depth++
    else if (pattern[i] === '}' && --depth === 0) {
      end = i
      break
    }
  }
  if (end === -1) throw new Error(`Muster ohne schließende Klammer: ${pattern}`)
  const inner = pattern.slice(start + 1, end)
  const options: string[] = []
  depth = 0
  let last = 0
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '{') depth++
    else if (inner[i] === '}') depth--
    else if (inner[i] === '|' && depth === 0) {
      options.push(inner.slice(last, i))
      last = i + 1
    }
  }
  options.push(inner.slice(last))
  const head = pattern.slice(0, start)
  const tail = pattern.slice(end + 1)
  const out = new Set<string>()
  for (const opt of options) for (const s of expand(head + opt + tail)) out.add(s)
  return [...out]
}

export const expandAll = (patterns: readonly string[]): string[] => [...new Set(patterns.flatMap(expand))]
