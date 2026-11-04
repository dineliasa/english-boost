import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Prüft die Farbpaare des Designsystems gegen WCAG 2.1:
 * Text mindestens 4.5:1 (1.4.3), Bedienelemente/Fokus mindestens 3:1 (1.4.11).
 */
const css = ['src/styles/primitives.css', 'src/styles/semantic.css'].map((f) => readFileSync(f, 'utf8')).join('\n')
const vars = new Map<string, string>()
for (const m of css.matchAll(/(--[\w-]+):\s*([^;]+);/g)) if (!vars.has(m[1]!)) vars.set(m[1]!, m[2]!.trim())

function resolve(name: string): string {
  const v = vars.get(name)
  if (!v) throw new Error(`Token fehlt: ${name}`)
  const ref = v.match(/^var\((--[\w-]+)\)$/)
  return ref ? resolve(ref[1]!) : v
}
function lum(hex: string): number {
  const n = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
export function ratio(a: string, b: string): number {
  const [l1, l2] = [lum(resolve(a)), lum(resolve(b))].sort((x, y) => y - x)
  return (l1! + 0.05) / (l2! + 0.05)
}

const TEXT_PAIRS: [string, string][] = [
  ['--color-text-default', '--color-surface-page'],
  ['--color-text-default', '--color-surface-card'],
  ['--color-text-default', '--color-surface-muted'],
  ['--color-text-muted', '--color-surface-page'],
  ['--color-text-muted', '--color-surface-card'],
  ['--color-text-on-inverse', '--color-surface-inverse'],
  ['--color-text-on-inverse-muted', '--color-surface-inverse'],
  ['--color-text-on-accent', '--color-surface-accent'],
  ['--color-text-on-accent', '--color-action-accent-hover'],
  ['--color-text-accent-strong', '--color-surface-card'],
  ['--color-text-accent-strong', '--color-surface-accent-subtle'],
  ['--color-text-on-inverse', '--color-action-primary-hover'],
  ['--color-feedback-correct', '--color-feedback-correct-surface'],
  ['--color-feedback-wrong', '--color-feedback-wrong-surface'],
  ['--color-feedback-almost', '--color-feedback-almost-surface'],
  ['--color-text-default', '--color-surface-brand-subtle'],
]
const UI_PAIRS: [string, string][] = [
  ['--color-focus-ring', '--color-surface-page'],
  ['--color-focus-ring', '--color-surface-accent'],
  ['--color-focus-ring-inner', '--color-surface-inverse'],
  ['--color-border-brand', '--color-surface-card'],
  ['--color-line-track', '--color-surface-page'],
]

describe('Kontraste (WCAG AA)', () => {
  it.each(TEXT_PAIRS)('Text %s auf %s ≥ 4.5', (fg, bg) => expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5))
  it.each(UI_PAIRS)('UI %s auf %s ≥ 3', (fg, bg) => expect(ratio(fg, bg)).toBeGreaterThanOrEqual(3))
})
