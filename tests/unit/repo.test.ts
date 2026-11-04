import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { activePlacementSession, completePlacement, recordAttempt, saveProfile, sessionAttempts, startSession, toPlacementAnswer, getProfile } from '@/db/repo'
import { library } from '@/content/library'
import { nextStep } from '@/engine/placement'
import { minutesToday } from '@/engine/stats'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('Profil', () => {
  it('speichert nur den gekürzten Anzeigenamen', async () => {
    await saveProfile({ displayName: '  Testkind  ', grade: 6, currentUnit: 2, dailyGoalMinutes: 15, goals: [] })
    expect((await getProfile())?.displayName).toBe('Testkind')
  })
  it('lehnt leeren Namen ab', async () => {
    await expect(saveProfile({ displayName: '  ', grade: 6, currentUnit: 1, dailyGoalMinutes: 10, goals: [] })).rejects.toThrow()
  })
})

describe('Einstufungstest mit Datenbank', () => {
  it('lässt sich unterbrechen und exakt fortsetzen, Ergebnis wird gespeichert', async () => {
    const sessionId = await startSession('placement')
    // 10 Fragen beantworten
    for (let i = 0; i < 10; i++) {
      const answers = (await sessionAttempts(sessionId)).map(toPlacementAnswer)
      const step = nextStep(library.exercises, answers)!
      await recordAttempt({ sessionId, exercise: step.exercise, answer: 'x', correct: i % 2 === 0, nearMiss: false, durationMs: 30000 })
    }
    // "App neu geöffnet": aktive Sitzung wird gefunden, Stand ist da
    const active = await activePlacementSession()
    expect(active?.id).toBe(sessionId)
    expect(await sessionAttempts(sessionId)).toHaveLength(10)

    // Rest beantworten
    for (;;) {
      const answers = (await sessionAttempts(sessionId)).map(toPlacementAnswer)
      const step = nextStep(library.exercises, answers)
      if (!step) break
      await recordAttempt({ sessionId, exercise: step.exercise, answer: 'x', correct: true, nearMiss: false, durationMs: 30000 })
    }
    const result = await completePlacement(sessionId)
    expect(Object.keys(result.areas)).toHaveLength(5)
    expect(await activePlacementSession()).toBeUndefined()

    const attempts = await db.attempts.toArray()
    expect(attempts).toHaveLength(30)
    expect(attempts.every((a) => a.engineVersion === 1)).toBe(true)
    // 30 Antworten à 30 s = 15 Minuten Lernzeit
    expect(minutesToday(attempts)).toBe(15)
  })
})
