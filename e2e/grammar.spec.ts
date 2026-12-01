import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { answerCurrent, createProfile, expectNoA11yViolations, fillCurrent, loadExercises } from './helpers'

const lib = loadExercises()

/** Lernkontrolle: antworten, weiter, und warten, bis die nächste Aufgabe wirklich da ist */
async function checkStep(page: Page, i: number, correct: boolean) {
  const form = page.locator('form[data-exercise-id]')
  const id = await form.getAttribute('data-exercise-id')
  await fillCurrent(page, lib, correct)
  await page.getByRole('button', { name: i === 8 ? 'Abgeben' : 'Weiter' }).click()
  if (i < 8) await expect(form).not.toHaveAttribute('data-exercise-id', id!)
}

test('Grammatik: Übersicht, Regel, Üben mit Wiederholung', async ({ page }) => {
  await createProfile(page)
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' }).filter({ visible: true })
  await nav.getByRole('link', { name: 'Grammatik' }).click()
  await expect(page.getByRole('heading', { name: 'Grammatik', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Klasse 5' })).toBeVisible()
  await expect(page.getByText('0 von 16 Themen geschafft')).toBeVisible()
  await expect(page.locator('#grammar-next')).toHaveText('Pronomen')
  await expectNoA11yViolations(page)

  await page.getByRole('link', { name: 'Zum Thema' }).click()
  await expect(page.getByRole('heading', { name: 'Pronomen', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'So geht’s' })).toBeVisible()
  await expect(page.getByRole('table')).toBeVisible()
  await expectNoA11yViolations(page)

  await page.locator('#main').getByRole('link', { name: 'Üben', exact: true }).click()
  await expect(page.getByText('1 von 12')).toBeVisible()
  // Erste Aufgabe falsch: kommt am Ende als „Noch einmal“ wieder, zählt aber nicht
  await answerCurrent(page, lib, false)
  await expectNoA11yViolations(page)
  for (let i = 1; i <= 12; i++) {
    await page.getByRole('button', { name: /Nächste Aufgabe|Fertig/ }).click()
    if (i === 12) await expect(page.getByText('Noch einmal')).toBeVisible()
    await answerCurrent(page, lib, true)
  }
  await page.getByRole('button', { name: 'Fertig' }).click()
  await expect(page.getByRole('heading', { name: 'Gut geübt!' })).toBeVisible()
  await expect(page.getByText('11 von 12 Aufgaben beim ersten Versuch richtig.')).toBeVisible()

  await page.getByRole('link', { name: 'Zurück zum Thema' }).click()
  await expect(page.getByText('12 von 12 Übungen gemacht')).toBeVisible()
  await expect(page.getByText('bereit für die Kontrolle')).toBeVisible()
})

test('Grammatik: Lernkontrolle ohne Zwischenfeedback, Auswertung nach Fehlerart, Bestehen ab 7 von 8', async ({ page }) => {
  await createProfile(page)
  await page.goto('/#/grammatik/g5.to-be/kontrolle')
  await expect(page.getByText('Ab 7 richtigen ist das Thema geschafft.')).toBeVisible()

  // Erster Durchgang: zwei Fehler → 6 von 8, nicht bestanden
  for (let i = 1; i <= 8; i++) {
    await checkStep(page, i, i > 2)
    await expect(page.getByText('Richtig!')).toHaveCount(0)
  }
  await expect(page.getByRole('heading', { name: 'Noch nicht ganz' })).toBeVisible()
  await expect(page.getByText(/6 von 8 richtig\./)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nach Fehlerart' })).toBeVisible()
  await expect(page.getByText('Deine Antwort:')).toHaveCount(2)
  await expectNoA11yViolations(page)

  // Zweiter Durchgang: alles richtig → bestanden
  await page.getByRole('button', { name: 'Lernkontrolle wiederholen' }).click()
  for (let i = 1; i <= 8; i++) {
    await checkStep(page, i, true)
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.getByText(/8 von 8 richtig\./)).toBeVisible()

  await page.getByRole('link', { name: 'Zur Grammatik-Übersicht' }).click()
  await expect(page.getByText('1 von 16 Themen geschafft')).toBeVisible()
  await expect(page.getByRole('link', { name: /to be: am, is, are/ })).toContainText('geschafft')
})

test('Grammatik Klasse 6: Units bis zur aktuellen sichtbar, Rest „kommt noch“, Kontrolle bestehen', async ({ page }) => {
  // Profil: Klasse 6, Unit 2 → Kl. 6 Unit 1 und 2 (6 Module) sind dran, Unit 3 bis 6 (10 Module) kommen noch
  await createProfile(page)
  await page.goto('/#/grammatik')
  await expect(page.getByRole('heading', { name: 'Klasse 6' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Past Progressive und Simple Past/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /if-Sätze Typ 2/ })).toContainText('kommt noch')
  await expectNoA11yViolations(page)

  await page.goto('/#/grammatik/g6.simple-past-questions')
  await expect(page.getByRole('heading', { name: 'Simple Past: Fragen und Verneinung', level: 1 })).toBeVisible()
  await expect(page.getByRole('table')).toBeVisible()
  await expectNoA11yViolations(page)

  await page.goto('/#/grammatik/g6.simple-past-questions/kontrolle')
  for (let i = 1; i <= 8; i++) await checkStep(page, i, true)
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expectNoA11yViolations(page)
})

test('Grammatik Klasse 6: alle 16 Modulseiten laden ohne Barrierefehler', async ({ page }) => {
  await createProfile(page)
  const modules = JSON.parse(readFileSync('src/content/data/grammar.year6.json', 'utf8')) as { id: string; titleDe: string }[]
  expect(modules).toHaveLength(16)
  for (const m of modules) {
    await page.goto(`/#/grammatik/${m.id}`)
    await expect(page.getByRole('heading', { name: m.titleDe, level: 1 })).toBeVisible()
    await expectNoA11yViolations(page)
  }
})
