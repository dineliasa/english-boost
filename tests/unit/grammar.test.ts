import { describe, expect, it } from 'vitest'
import type { Exercise, GrammarModule } from '@/content/schema'
import {
  checkRuns,
  evaluateCheck,
  firstAnswers,
  isModuleLater,
  moduleProgress,
  nextModule,
  passMark,
  solutionOf,
  type GrammarAttempt,
  type ModuleProgress,
} from '@/engine/grammar'

const mod = (id: string, grade: number, order: number, unit?: number): GrammarModule => ({
  id,
  title: id,
  titleDe: id,
  order,
  grade,
  unit,
  topic: 'grammar.to-be',
  errorTags: { 'to-be.form': 'Form von to be', 'to-be.short': 'Kurzformen' },
  status: 'confirmed',
  summary: '',
  explanation: [{ kind: 'text', de: 'x' }],
  practice: ['p1', 'p2', 'p3'],
  check: ['c1', 'c2', 'c3', 'c4', 'c5'],
})

let t = 0
const at = (sessionId: string, exerciseId: string, correct: boolean): GrammarAttempt => ({ sessionId, exerciseId, correct, createdAt: ++t })

describe('firstAnswers', () => {
  it('zählt pro Sitzung nur die erste Antwort', () => {
    const list = [at('s1', 'p1', false), at('s1', 'p1', true), at('s2', 'p1', true)]
    expect(firstAnswers(list).map((a) => [a.sessionId, a.correct])).toEqual([
      ['s1', false],
      ['s2', true],
    ])
  })
})

describe('Lernkontrolle', () => {
  const m = mod('m', 5, 1)
  it('passMark: 80 Prozent, aufgerundet', () => {
    expect(passMark(8)).toBe(7)
    expect(passMark(5)).toBe(4)
    expect(passMark(10)).toBe(8)
  })
  it('wertet nur vollständige Durchgänge', () => {
    const runs = checkRuns(m, [at('k1', 'c1', true), at('k1', 'c2', true)])
    expect(runs).toHaveLength(0)
  })
  it('ab 80 Prozent geschafft, darunter nicht', () => {
    const pass = ['c1', 'c2', 'c3', 'c4'].map((c) => at('k1', c, true)).concat(at('k1', 'c5', false))
    const fail = ['c1', 'c2', 'c3'].map((c) => at('k2', c, true)).concat(at('k2', 'c4', false), at('k2', 'c5', false))
    const runs = checkRuns(m, [...pass, ...fail])
    expect(runs.map((r) => [r.correct, r.passed])).toEqual([
      [4, true],
      [3, false],
    ])
  })
  it('evaluateCheck sortiert Fehlerarten nach Fehlern', () => {
    const ex = new Map<string, Exercise>(
      ['c1', 'c2', 'c3', 'c4', 'c5'].map((id, i) => [
        id,
        { id, type: 'text', competency: 'grammar', topic: 'grammar.to-be', difficulty: 1, instruction: 'x', prompt: 'x', explanation: 'x', answers: ['a'], caseSensitive: false, status: 'confirmed', errorTag: i < 2 ? 'to-be.form' : 'to-be.short' } as Exercise,
      ]),
    )
    const answers = new Map([
      ['c1', true],
      ['c2', true],
      ['c3', false],
      ['c4', false],
      ['c5', true],
    ])
    const ev = evaluateCheck(m, ex, answers)
    expect(ev.correct).toBe(3)
    expect(ev.passed).toBe(false)
    expect(ev.byTag[0]).toMatchObject({ tag: 'to-be.short', label: 'Kurzformen', wrong: 2, total: 3 })
    expect(ev.byTag[1]).toMatchObject({ tag: 'to-be.form', wrong: 0, total: 2 })
  })
})

describe('moduleProgress', () => {
  const m = mod('m', 5, 1)
  it('neu ohne Versuche', () => expect(moduleProgress(m, []).state).toBe('new'))
  it('angefangen, dann geübt', () => {
    expect(moduleProgress(m, [at('s', 'p1', true)]).state).toBe('started')
    const all = moduleProgress(m, [at('s', 'p1', true), at('s', 'p2', false), at('s', 'p3', true), at('s', 'p2', true)])
    expect(all.state).toBe('practised')
    expect(all.practisedCorrect).toBe(2)
  })
  it('Kontrolle nicht bestanden, dann bestanden', () => {
    const fail = ['c1', 'c2', 'c3', 'c4', 'c5'].map((c, i) => at('k1', c, i < 3))
    expect(moduleProgress(m, fail).state).toBe('check-failed')
    const pass = ['c1', 'c2', 'c3', 'c4', 'c5'].map((c) => at('k2', c, true))
    const p = moduleProgress(m, [...fail, ...pass])
    expect(p.state).toBe('passed')
    expect(p.best?.correct).toBe(5)
  })
})

describe('Freigabe nach Klasse und Unit (ADR 009)', () => {
  it('frühere Klasse ist immer dran gewesen, spätere nie', () => {
    expect(isModuleLater(mod('a', 5, 1), { grade: 6, currentUnit: 1 })).toBe(false)
    expect(isModuleLater(mod('a', 7, 1), { grade: 6, currentUnit: 6 })).toBe(true)
  })
  it('gleiche Klasse: nach Unit, ohne Unit ganzes Schuljahr', () => {
    expect(isModuleLater(mod('a', 6, 1, 4), { grade: 6, currentUnit: 2 })).toBe(true)
    expect(isModuleLater(mod('a', 6, 1, 2), { grade: 6, currentUnit: 2 })).toBe(false)
    expect(isModuleLater(mod('a', 6, 1), { grade: 6, currentUnit: 1 })).toBe(false)
  })
  it('nextModule: Angefangenes vor Neuem, Späteres nie', () => {
    const mods = [mod('a', 5, 1), mod('b', 5, 2), mod('c', 7, 1)]
    const prog = new Map<string, ModuleProgress>([
      ['a', { state: 'new', practised: 0, practisedCorrect: 0, checks: [] }],
      ['b', { state: 'started', practised: 1, practisedCorrect: 1, checks: [] }],
    ])
    expect(nextModule(mods, prog, { grade: 6, currentUnit: 1 })?.id).toBe('b')
    prog.set('b', { ...prog.get('b')!, state: 'passed' })
    expect(nextModule(mods, prog, { grade: 6, currentUnit: 1 })?.id).toBe('a')
    prog.set('a', { ...prog.get('a')!, state: 'passed' })
    expect(nextModule(mods, prog, { grade: 6, currentUnit: 1 })).toBeUndefined()
  })
})

describe('solutionOf', () => {
  it('nimmt bookForm vor der ersten Antwort', () => {
    const e = { type: 'text', answers: ["isn't", 'is not'], bookForm: 'is not' } as Exercise
    expect(solutionOf(e)).toBe('is not')
  })
})
