import { describe, expect, it } from 'vitest'
import { library } from '@/content/library'
import { buildProfile, nextInArea, nextStep, poolFor, scoreArea, TOTAL_QUESTIONS, type PlacementAnswer } from '@/engine/placement'
import type { Exercise } from '@/content/schema'

const toAnswer = (e: Exercise, correct: boolean): PlacementAnswer => ({
  exerciseId: e.id,
  competency: e.competency,
  topic: e.topic,
  difficulty: e.difficulty,
  correct,
})

/** Spielt einen ganzen Test durch; decide bestimmt, ob eine Aufgabe richtig beantwortet wird */
function run(decide: (e: Exercise, i: number) => boolean) {
  const answers: PlacementAnswer[] = []
  for (let step = nextStep(library.exercises, answers); step; step = nextStep(library.exercises, answers)) {
    answers.push(toAnswer(step.exercise, decide(step.exercise, answers.length)))
  }
  return answers
}

describe('Einstufungstest: Ablauf', () => {
  it('stellt genau 30 Fragen, 6 pro Bereich, keine doppelt', () => {
    const answers = run(() => true)
    expect(answers).toHaveLength(TOTAL_QUESTIONS)
    expect(new Set(answers.map((a) => a.exerciseId)).size).toBe(TOTAL_QUESTIONS)
  })

  it('startet auf Stufe 2 und steigt bei richtigen Antworten', () => {
    const pool = poolFor(library.exercises, 'grammar')
    const first = nextInArea(pool, [])!
    expect(first.difficulty).toBe(2)
    const second = nextInArea(pool, [toAnswer(first, true)])!
    expect(second.difficulty).toBe(3)
    const lower = nextInArea(pool, [toAnswer(first, false)])!
    expect(lower.difficulty).toBe(1)
  })

  it('ist deterministisch: gleiche Antworten ergeben gleiche Fragen', () => {
    const decide = (_: Exercise, i: number) => i % 3 !== 0
    expect(run(decide).map((a) => a.exerciseId)).toEqual(run(decide).map((a) => a.exerciseId))
  })
})

describe('Einstufungstest: Bewertung', () => {
  const a = (difficulty: number, correct: boolean): PlacementAnswer => ({ exerciseId: `x${Math.random()}`, competency: 'grammar', topic: 'grammar.simple-past', difficulty, correct })

  it.each([
    ['alles richtig', [a(2, true), a(3, true), a(4, true), a(5, true), a(5, true), a(5, true)], 5],
    ['pendelt zwischen 3 und 4', [a(2, true), a(3, true), a(4, false), a(3, true), a(4, false), a(3, true)], 3],
    ['zweimal Stufe 4 richtig', [a(2, true), a(3, true), a(4, true), a(5, false), a(4, true), a(5, false)], 4],
    ['nur Stufe 1 richtig', [a(2, false), a(1, true), a(2, false), a(1, true), a(2, false), a(1, false)], 1],
    ['nichts richtig', [a(2, false), a(1, false), a(1, false), a(1, false), a(1, false), a(1, false)], 0],
  ])('%s → Stufe %s', (_, answers, level) => {
    expect(scoreArea(answers as PlacementAnswer[]).level).toBe(level)
  })

  it('alles richtig ergibt überall Stufe 5 ohne Schwächen', () => {
    const p = buildProfile(run(() => true))
    for (const r of Object.values(p.areas)) expect(r.level).toBe(5)
    expect(p.weaknesses).toEqual([])
    expect(p.weakTopics).toEqual([])
  })

  it('Fehler nur in Grammatik ergeben Grammatik als Schwäche mit konkretem Thema', () => {
    const p = buildProfile(run((e) => e.competency !== 'grammar'))
    expect(p.weaknesses).toEqual(['grammar'])
    expect(p.strengths).toContain('vocabulary')
    expect(p.recommendations[0]).toMatch(/^Grammatik üben, zuerst „/)
  })

  it('jedes Ergebnis hat eine Begründung', () => {
    const p = buildProfile(run((_, i) => i % 2 === 0))
    for (const r of Object.values(p.areas)) expect(r.reasonDe.length).toBeGreaterThan(10)
  })
})

describe('Empfehlungen und aktuelle Unit', () => {
  const wrongGrammar = (e: Exercise) => e.competency !== 'grammar'
  // Grammatik bis Stufe 4 richtig, Stufe 5 (Unit 4/5-Themen) falsch
  const wrongHardGrammar = (e: Exercise) => e.competency !== 'grammar' || e.difficulty < 5
  it('empfiehlt keine Themen aus späteren Units', () => {
    const p = buildProfile(run(wrongHardGrammar), 1)
    const main = p.recommendations.filter((r) => !r.startsWith('Noch nicht im Unterricht'))
    expect(main.join(' ')).not.toMatch(/Present Perfect|if-Sätze|Modalverben|Past Progressive/)
    expect(p.recommendations.at(-1)).toMatch(/^Noch nicht im Unterricht: /)
  })
  it('in Unit 6 ist alles Unterrichtsstoff', () => {
    const p = buildProfile(run(wrongGrammar), 6)
    expect(p.recommendations.some((r) => r.startsWith('Noch nicht im Unterricht'))).toBe(false)
  })
})
