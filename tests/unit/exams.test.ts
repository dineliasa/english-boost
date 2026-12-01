import { describe, expect, it } from 'vitest'
import { activeExam, dayStart, daysBetween, EXAMS, getExam, todayIndex } from '@/content/exams'
import { library } from '@/content/library'
import { getModule } from '@/lib/grammar-data'
import { probeExercises } from '@/lib/exam-data'
import { countWords, usesStructure } from '@/engine/writing'

const at = (s: string) => new Date(s).getTime()
const exam = getExam('ka-2026-12-04')!

describe('Klassenarbeit: Zeitraum', () => {
  it('14 Tage vorher noch nicht, 14 Tage vorher sichtbar', () => {
    expect(activeExam(at('2026-11-19T12:00:00'))).toBeNull()
    expect(activeExam(at('2026-11-20T08:00:00'))?.daysLeft).toBe(14)
  })
  it('Countdown nach Kalendertagen, nicht nach Stunden', () => {
    expect(activeExam(at('2026-12-01T23:30:00'))).toMatchObject({ phase: 'before', daysLeft: 3 })
    expect(activeExam(at('2026-12-03T00:10:00'))).toMatchObject({ phase: 'before', daysLeft: 1 })
  })
  it('am Prüfungstag „today“, danach 7 Tage „after“, dann vorbei', () => {
    expect(activeExam(at('2026-12-04T07:00:00'))?.phase).toBe('today')
    expect(activeExam(at('2026-12-05T10:00:00'))).toMatchObject({ phase: 'after', daysLeft: -1 })
    expect(activeExam(at('2026-12-11T20:00:00'))?.phase).toBe('after')
    expect(activeExam(at('2026-12-12T08:00:00'))).toBeNull()
  })
  it('daysBetween ist sommerzeitfest', () => {
    expect(daysBetween(dayStart('2026-03-28'), dayStart('2026-03-30'))).toBe(2)
    expect(daysBetween(dayStart('2026-10-24'), dayStart('2026-10-26'))).toBe(2)
  })
  it('Tagesplan springt auf den heutigen oder nächsten Tag', () => {
    expect(exam.plan[todayIndex(exam, at('2026-11-25T10:00:00'))]!.date).toBe('2026-12-01')
    expect(exam.plan[todayIndex(exam, at('2026-12-02T18:00:00'))]!.date).toBe('2026-12-02')
    expect(exam.plan[todayIndex(exam, at('2026-12-06T10:00:00'))]!.date).toBe('2026-12-04')
  })
})

describe('Klassenarbeit: Lernpaket', () => {
  it('alle Grammatikmodule und Plan-Module existieren', () => {
    for (const id of exam.grammar) expect(getModule(id), id).toBeDefined()
    for (const step of exam.plan.flatMap((d) => d.steps)) if (step.module) expect(getModule(step.module), step.module).toBeDefined()
  })
  it('Plan-Tage liegen bis einschließlich Prüfungstag, aufsteigend', () => {
    const dates = exam.plan.map((d) => d.date)
    expect([...dates].sort()).toEqual(dates)
    expect(dates.at(-1)).toBe(exam.date)
  })
  it('Probearbeit: 30 Aufgaben, jede gehört zu genau einem Bereich', () => {
    const ex = probeExercises(exam)
    expect(ex).toHaveLength(30)
    for (const e of ex) expect(exam.sections.filter((s) => s.match(e)).map((s) => s.id), e.id).toHaveLength(1)
  })
  it('Probearbeit nutzt nur bestätigte Vokabeln der Units', () => {
    for (const e of probeExercises(exam).filter((x) => x.competency === 'vocabulary')) {
      const words = library.vocabulary.filter((v) => v.topic === e.topic)
      expect(words.length, e.id).toBeGreaterThan(0)
      expect(exam.units).toContain(e.unit)
    }
  })
  it('Schreibaufgabe existiert, Musterlösung passt zur Wortzahl und enthält alle Pflicht-Strukturen', () => {
    const task = library.writing.find((w) => w.id === exam.writingTaskId)!
    expect(task).toBeDefined()
    const n = countWords(task.modelAnswer)
    expect(n).toBeGreaterThanOrEqual(task.minWords)
    expect(n).toBeLessThanOrEqual(task.maxWords)
    for (const m of task.mustUse) expect(usesStructure(task.modelAnswer, m), m).toBe(true)
  })
  it('nur eine Arbeit pro Datum', () => {
    expect(new Set(EXAMS.map((e) => e.date)).size).toBe(EXAMS.length)
  })
})

describe('Schreibaufgabe: Prüfung', () => {
  it('zählt Wörter, keine Satzzeichen', () => {
    expect(countWords('  It was fun !  We went  home. ')).toBe(6)
    expect(countWords('')).toBe(0)
  })
  it('Strukturen nur als ganzes Wort', () => {
    expect(usesStructure('She is taller than me.', 'than')).toBe(true)
    expect(usesStructure('Thanks a lot.', 'than')).toBe(false)
    expect(usesStructure('The boy who won', 'who / which / that')).toBe(true)
    expect(usesStructure('While we were walking', 'when / while')).toBe(true)
  })
})
