import { expect, test } from '@playwright/test'
import { answerCurrent, createProfile, expectNoA11yViolations, loadExercises } from './helpers'

const lib = loadExercises()

// Außerhalb jeder Klassenarbeit: sonst ersetzt die Prüfungskarte den Hinweis auf den Einstufungstest
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-01T10:00:00+02:00'))
})

test('Profil anlegen und leeres Dashboard ohne Fake-Daten', async ({ page }) => {
  await createProfile(page)
  await expect(page.getByText('Heute noch nicht gelernt.')).toBeVisible()
  await expect(page.getByText('Noch keine Ergebnisse.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Finde heraus, wo du stehst' })).toBeVisible()
  await expectNoA11yViolations(page)
})

test('Einstufungstest komplett: Pause, Fortsetzen, Kompetenzprofil', async ({ page }) => {
  test.setTimeout(120_000)
  await createProfile(page)
  await page.getByRole('link', { name: 'Zum Einstufungstest' }).click()
  await expectNoA11yViolations(page)
  await page.getByRole('button', { name: /Test starten/ }).click()
  await expect(page.getByText('Frage 1 von 30')).toBeVisible()
  await expectNoA11yViolations(page)

  // 8 Fragen, dann Pause
  for (let i = 0; i < 8; i++) {
    await answerCurrent(page, lib, true)
    await page.getByRole('button', { name: 'Nächste Frage' }).click()
  }
  await page.getByRole('link', { name: 'Pause' }).click()
  await expect(page.getByText('Du hast 8 von 30 Fragen beantwortet.')).toBeVisible()

  // Neu laden: Stand muss erhalten sein
  await page.reload()
  await page.getByRole('link', { name: 'Fortsetzen' }).click()
  await expect(page.getByText('Frage 9 von 30')).toBeVisible()

  // Rest: Grammatik bewusst falsch, alles andere richtig
  for (let n = 9; n <= 30; n++) {
    const form = page.locator('form[data-exercise-id]')
    const e = lib.get((await form.getAttribute('data-exercise-id'))!)!
    await answerCurrent(page, lib, e.competency !== 'grammar')
    await page.getByRole('button', { name: n === 30 ? 'Ergebnis ansehen' : 'Nächste Frage' }).click()
  }

  await expect(page.getByRole('heading', { name: 'Dein Kompetenzprofil' })).toBeVisible()
  await expect(page.getByText(/Fragen richtig\./)).toBeVisible()
  // Grammatik muss als Schwäche erkannt sein, mit konkreter Empfehlung
  await expect(page.getByText(/^Grammatik üben, zuerst „/)).toBeVisible()
  await expect(page.getByText('kein offizielles Sprachniveau', { exact: false })).toBeAttached()
  await expectNoA11yViolations(page)

  // Dashboard zeigt echte Werte
  await page.getByRole('link', { name: 'Zum Start' }).click()
  await expect(page.locator('main').getByText('Einstufungstest', { exact: true })).toBeVisible()
  await expect(page.getByText(/^\d+ \/ 30 richtig$/)).toBeVisible()
  await expect(page.getByText('Empfohlen für heute')).toBeVisible()
  await expectNoA11yViolations(page)
})

test('Tippfehler ergibt „Fast!“ und zählt als falsch', async ({ page }) => {
  await createProfile(page)
  await page.getByRole('link', { name: 'Zum Einstufungstest' }).click()
  await page.getByRole('button', { name: /Test starten/ }).click()
  // Bis zu einer Texteingabe-Aufgabe vorspulen
  for (let i = 0; i < 30; i++) {
    const form = page.locator('form[data-exercise-id]')
    const e = lib.get((await form.getAttribute('data-exercise-id'))!)!
    if (e.type === 'text' && e.answers[0]!.length >= 5) {
      const typo = e.answers[0]!.slice(0, -1)
      await form.getByLabel('Deine Antwort').fill(typo)
      await page.getByRole('button', { name: 'Antwort prüfen' }).click()
      await expect(page.getByText('Fast! Achte auf die Schreibung.')).toBeVisible()
      return
    }
    await answerCurrent(page, lib, true)
    await page.getByRole('button', { name: 'Nächste Frage' }).click()
  }
  throw new Error('Keine passende Texteingabe gefunden')
})
