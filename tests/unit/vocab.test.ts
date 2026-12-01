import { describe, expect, it } from 'vitest'
import { library } from '@/content/library'
import type { VocabularyProgress } from '@/db/db'
import { buildSession, checkVocabEnglish, distractors, isDifficult, modeForBox, overlaps, review, statusOf, stripVocab } from '@/engine/vocab'

const DAY = 86400000
const now = new Date('2026-11-04T16:00:00').getTime()
const midnight = new Date('2026-11-04T00:00:00').getTime()
const item = (en: string) => library.vocabulary.find((v) => v.en === en)!

describe('Leitner', () => {
  it('neues Wort richtig → Box 2, morgen fällig', () => {
    const p = review('x', undefined, 'correct', now)
    expect(p.box).toBe(2)
    expect(p.dueAt).toBe(midnight + 1 * DAY)
  })
  it('steigt Box für Box mit wachsenden Abständen', () => {
    let p = review('x', undefined, 'correct', now)
    const gaps: number[] = []
    for (let i = 0; i < 4; i++) {
      const t = p.dueAt + 3600000
      p = review('x', p, 'correct', t)
      gaps.push(Math.round((p.dueAt - new Date(t).setHours(0, 0, 0, 0)) / DAY))
    }
    expect(gaps).toEqual([2, 4, 8, 16])
    expect(p.box).toBe(5)
    expect(statusOf(p)).toBe('mastered')
  })
  it('falsch → Box 1 und sofort wieder fällig', () => {
    const p = review('x', { itemId: 'x', box: 4, dueAt: now, correctCount: 5, wrongCount: 0, lastSeenAt: now }, 'wrong', now)
    expect(p.box).toBe(1)
    expect(p.dueAt).toBe(now)
  })
  it('Tippfehler → Box bleibt, morgen wieder', () => {
    const p = review('x', { itemId: 'x', box: 3, dueAt: now, correctCount: 2, wrongCount: 0, lastSeenAt: now }, 'almost', now)
    expect(p.box).toBe(3)
    expect(p.dueAt).toBe(midnight + DAY)
    expect(p.wrongCount).toBe(1)
  })
  it('schwierige Wörter kommen doppelt so oft', () => {
    const hard: VocabularyProgress = { itemId: 'x', box: 3, dueAt: now, correctCount: 2, wrongCount: 2, lastSeenAt: now }
    expect(isDifficult(hard)).toBe(true)
    const p = review('x', hard, 'correct', now)
    expect(p.dueAt).toBe(midnight + 2 * DAY) // statt 4 Tage
  })
  it('Abfrageart wächst mit der Box', () => {
    expect([undefined, 1, 2, 3, 5].map(modeForBox)).toEqual(['en-de-choice', 'en-de-choice', 'de-en-choice', 'de-en-text', 'de-en-text'])
  })
})

describe('Antwortprüfung Vokabeln', () => {
  it('ignoriert "to" und Artikel', () => {
    expect(checkVocabEnglish('borrow', item('to borrow')).verdict).toBe('correct')
    expect(checkVocabEnglish('to borrow', item('to borrow')).verdict).toBe('correct')
    expect(checkVocabEnglish('underground', item('the Underground')).verdict).toBe('correct')
    expect(checkVocabEnglish('the tube', item('the Underground')).verdict).toBe('correct')
  })
  it('akzeptiert Alternativen (britisch/amerikanisch)', () => {
    expect(checkVocabEnglish('eraser', item('rubber')).verdict).toBe('correct')
    expect(checkVocabEnglish('neighbor', item('neighbour')).verdict).toBe('correct')
  })
  it('Tippfehler → fast', () => {
    const r = checkVocabEnglish('neighbur', item('neighbour'))
    expect(r.verdict).toBe('almost')
  })
  it('Klammern werden ignoriert', () => {
    expect(stripVocab('Geschichte (Schulfach)')).toBe('geschichte')
  })
})

describe('Ablenker', () => {
  it('liefert 3 Optionen, nie bedeutungsgleich', () => {
    for (const v of library.vocabulary) {
      const d = distractors(v, library.vocabulary)
      expect(d, v.id).toHaveLength(3)
      for (const o of d) expect(overlaps(v, o), `${v.id} ↔ ${o.id}`).toBe(false)
    }
  })
  it('erkennt Überschneidungen', () => {
    expect(overlaps(item('game'), item('match'))).toBe(true)
    expect(overlaps(item('friendly'), item('kind'))).toBe(true)
    expect(overlaps(item('message'), item('news'))).toBe(true)
  })
})

describe('Lerneinheit', () => {
  it('ohne Fortschritt: nur neue Wörter bis zur aktuellen Unit, höchstens 5', () => {
    const s = buildSession(library.vocabulary, new Map(), { now, currentUnit: 1 })
    expect(s).toHaveLength(5)
    expect(s.every((v) => (v.unit ?? 0) <= 1)).toBe(true)
  })
  it('fällige Wörter zuerst, schwierige ganz vorne', () => {
    const [a, b, c] = library.vocabulary
    const progress = new Map<string, VocabularyProgress>([
      [a!.id, { itemId: a!.id, box: 3, dueAt: now - DAY, correctCount: 3, wrongCount: 0, lastSeenAt: 0 }],
      [b!.id, { itemId: b!.id, box: 3, dueAt: now - DAY, correctCount: 1, wrongCount: 3, lastSeenAt: 0 }],
      [c!.id, { itemId: c!.id, box: 2, dueAt: now + DAY, correctCount: 1, wrongCount: 0, lastSeenAt: 0 }],
    ])
    const s = buildSession(library.vocabulary, progress, { now, currentUnit: 6 })
    expect(s[0]!.id).toBe(b!.id)
    expect(s[1]!.id).toBe(a!.id)
    expect(s.some((v) => v.id === c!.id)).toBe(false) // noch nicht fällig
    expect(s).toHaveLength(7) // 2 fällige + 5 neue
  })
  it('Themenwahl erlaubt auch spätere Units', () => {
    const s = buildSession(library.vocabulary, new Map(), { now, currentUnit: 1, topic: 'vocab.media-communication' })
    expect(s.length).toBeGreaterThan(0)
    expect(s.every((v) => v.topic === 'vocab.media-communication')).toBe(true)
  })
  it('Unit-Wahl (Klassenarbeit): nur diese Units, auch über der aktuellen, bis zu 10 neue', () => {
    const s = buildSession(library.vocabulary, new Map(), { now, currentUnit: 0, units: [1, 2] })
    expect(s).toHaveLength(10)
    expect(s.every((v) => v.unit === 1 || v.unit === 2)).toBe(true)
  })
  it('Unit-Wahl ignoriert das Tageslimit für neue Wörter', () => {
    const seen = library.vocabulary.filter((v) => (v.unit ?? 0) > 2).slice(0, 20)
    const progress = new Map<string, VocabularyProgress>(seen.map((v) => [v.id, { itemId: v.id, box: 2, dueAt: now + DAY, correctCount: 1, wrongCount: 0, lastSeenAt: now, introducedAt: now }]))
    expect(buildSession(library.vocabulary, progress, { now, currentUnit: 6, units: [2] }).length).toBe(10)
  })
})

describe('Vokabel als Aufgabe', () => {
  it('jede Vokabel ergibt in jeder Abfrageart eine lösbare Aufgabe', async () => {
    const { toExercise } = await import('@/engine/vocab')
    const { checkText } = await import('@/engine/answer')
    for (const v of library.vocabulary) {
      for (const mode of ['en-de-choice', 'de-en-choice', 'de-en-text'] as const) {
        const e = toExercise(v, mode, library.vocabulary)
        if (e.type === 'choice') {
          expect(e.options, v.id).toHaveLength(4)
          expect(new Set(e.options).size, `${v.id}: doppelte Optionen`).toBe(4)
          expect(e.correctIndex).toBeGreaterThanOrEqual(0)
        }
        if (e.type === 'text') {
          expect(checkText(v.en, e.answers).verdict, v.id).toBe('correct')
          expect(checkText(v.en.replace(/^(to|the) /i, ''), e.answers).verdict, v.id).toBe('correct')
        }
      }
    }
  }, 30_000) // alle Vokabeln mal alle Abfragearten, in CI langsamer als 5 s
})

describe('Tagesgrenze neue Wörter', () => {
  it('nach 15 neuen Wörtern heute kommen keine neuen mehr, bei Themenwahl schon', () => {
    const progress = new Map<string, VocabularyProgress>()
    for (const v of library.vocabulary.slice(0, 15)) progress.set(v.id, { itemId: v.id, box: 2, dueAt: now + DAY, correctCount: 1, wrongCount: 0, lastSeenAt: now, introducedAt: now })
    expect(buildSession(library.vocabulary, progress, { now, currentUnit: 6 })).toHaveLength(0)
    expect(buildSession(library.vocabulary, progress, { now, currentUnit: 6, topic: 'vocab.school' }).length).toBeGreaterThan(0)
  })
  it('am nächsten Tag geht es weiter', () => {
    const progress = new Map<string, VocabularyProgress>()
    for (const v of library.vocabulary.slice(0, 15)) progress.set(v.id, { itemId: v.id, box: 2, dueAt: now + 10 * DAY, correctCount: 1, wrongCount: 0, lastSeenAt: now, introducedAt: now })
    expect(buildSession(library.vocabulary, progress, { now: now + DAY, currentUnit: 6 })).toHaveLength(5)
  })
})
