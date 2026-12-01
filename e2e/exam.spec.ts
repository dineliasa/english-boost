import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { answerCurrent, createProfile, expectNoA11yViolations, fillCurrent, loadExercises } from './helpers'
import type { VocabularyItem } from '../src/content/schema'

const lib = loadExercises()
const vocab = new Map((JSON.parse(readFileSync('src/content/data/vocabulary.green-line-2.json', 'utf8')) as VocabularyItem[]).map((v) => [v.id, v]))
const WED = new Date('2026-12-02T10:00:00+01:00')

async function probeStep(page: Page, i: number, total: number, correct: boolean) {
  const form = page.locator('form[data-exercise-id]')
  const id = await form.getAttribute('data-exercise-id')
  await fillCurrent(page, lib, correct)
  await page.getByRole('button', { name: i === total ? 'Abgeben' : 'Weiter' }).click()
  if (i < total) await expect(form).not.toHaveAttribute('data-exercise-id', id!)
}

test('Klassenarbeit: Startseite, Lernplan, Vokabeln nach Unit', async ({ page }) => {
  await page.clock.setFixedTime(WED)
  await createProfile(page)
  await expect(page.getByRole('heading', { name: 'Noch 2 Tage' })).toBeVisible()
  await expect(page.getByText('Heute dran: Vokabeln Unit 2, etwa 10 Minuten.')).toBeVisible()
  await expectNoA11yViolations(page)

  await page.getByRole('link', { name: 'Ganzen Lernplan ansehen' }).click()
  await expect(page).toHaveURL(/#\/arbeit$/)
  await expect(page.getByRole('heading', { name: 'Dein Plan' })).toBeVisible()
  const today = page.locator('[aria-current="date"]')
  await expect(today.getByText('Probearbeit', { exact: true })).toBeVisible()
  await expect(today.getByText('Heute')).toBeVisible()
  await expectNoA11yViolations(page)

  await today.getByRole('link', { name: /Vokabeln Unit 2/ }).click()
  await expect(page.getByText('Vokabeln Unit 2')).toBeVisible()
  // Neue Wörter kommen nur aus Unit 2; eine Karte beantworten (die Einheit beginnt mit der ersten Antwort)
  const form = page.locator('form[data-exercise-id]')
  const [, id, mode] = (await form.getAttribute('data-exercise-id'))!.split(':')
  const v = vocab.get(id!)!
  expect(v.unit).toBe(2)
  if (mode === 'en-de-choice') await form.getByRole('radio', { name: v.de.join(', '), exact: true }).click()
  else if (mode === 'de-en-choice') await form.getByRole('radio', { name: v.en, exact: true }).click()
  else await form.getByLabel('Deine Antwort').fill(v.en)
  await page.getByRole('button', { name: 'Antwort prüfen' }).click()
  await expect(page.getByText('Richtig!')).toBeVisible()
  await page.getByRole('link', { name: 'Beenden' }).click()
  await expect(page).toHaveURL(/#\/arbeit$/)
  await expect(page.locator('[aria-current="date"]').getByRole('link', { name: /Vokabeln Unit 2.*Erledigt/ })).toBeVisible()
})

test('Klassenarbeit: Probearbeit mit Auswertung nach Bereich', async ({ page }) => {
  await page.clock.setFixedTime(WED)
  await createProfile(page)
  await page.goto('/#/arbeit/probe')
  await expect(page.getByText('1 von 30')).toBeVisible()
  await expect(page.getByText('Wortschatz', { exact: true })).toBeVisible()
  await expectNoA11yViolations(page)
  // Vier Vokabelfehler, sonst alles richtig
  for (let i = 1; i <= 30; i++) {
    await probeStep(page, i, 30, i > 4)
    await expect(page.getByText('Richtig!')).toHaveCount(0)
  }
  await expect(page.getByRole('heading', { name: 'Abgegeben!' })).toBeVisible()
  await expect(page.getByText('26 von 30 richtig. Üb noch einmal: Wortschatz.')).toBeVisible()
  const sections = page.getByRole('region', { name: 'Nach Bereich' }).or(page.locator('[aria-labelledby="by-section"]'))
  await expect(sections.getByText('6 von 10')).toBeVisible()
  await expect(sections.getByRole('link', { name: 'Üben' })).toHaveCount(1)
  await expectNoA11yViolations(page)

  await page.getByRole('link', { name: 'Zurück zum Plan' }).click()
  await expect(page.getByRole('link', { name: /Probearbeit schreiben.*Erledigt/ })).toBeVisible()
  await expect(page.getByText('26 von 30', { exact: true })).toBeVisible()
})

test('Klassenarbeit: Schreibaufgabe mit Entwurf, Strukturcheck und Beispieltext', async ({ page }) => {
  await page.clock.setFixedTime(WED)
  await createProfile(page)
  await page.goto('/#/arbeit/schreiben')
  await expect(page.getByRole('heading', { name: 'My adventure weekend' })).toBeVisible()
  await expectNoA11yViolations(page)
  const text = page.getByLabel(/Dein Text/)
  await text.fill('Last weekend we went to the sea. The water was colder than I thought. My friend, who is very brave, swam anyway.')
  await expect(page.getByText('22 Wörter')).toBeVisible()
  await expect(page.getByText('than', { exact: true }).locator('..').getByText('kommt vor')).toHaveCount(1)
  await page.getByLabel(/Jeder Satz fängt groß an/).check()

  // Entwurf bleibt nach Neuladen erhalten
  await page.reload()
  await expect(page.getByLabel(/Dein Text/)).toHaveValue(/colder than I thought/)
  await expect(page.getByLabel(/Jeder Satz fängt groß an/)).toBeChecked()

  await page.getByRole('button', { name: 'Fertig, Beispiel zeigen' }).click()
  await expect(page.getByRole('heading', { name: 'Ein Beispieltext' })).toBeVisible()
  await expectNoA11yViolations(page)
  await page.getByRole('link', { name: 'Zurück zum Plan' }).click()
  await expect(page.getByRole('link', { name: /Schreibaufgabe.*Erledigt/ })).toBeVisible()
})

test('Klassenarbeit: danach nur „Was war schwer?“, eine Woche später vorbei', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-06T10:00:00+01:00'))
  await createProfile(page)
  await expect(page.getByRole('heading', { name: 'Die Arbeit ist geschrieben' })).toBeVisible()
  await page.getByRole('link', { name: /Was war schwer/ }).click()
  await page.getByRole('button', { name: 'Relativsätze' }).click()
  await expect(page.getByRole('button', { name: 'Relativsätze' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect(page.getByText('Gespeichert. Danke!')).toBeVisible()
  await expectNoA11yViolations(page)

  await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+01:00'))
  await page.goto('/#/')
  await expect(page.getByRole('heading', { name: 'Die Arbeit ist geschrieben' })).toHaveCount(0)
  await page.goto('/#/arbeit')
  await expect(page.getByRole('heading', { name: 'Gerade keine Arbeit' })).toBeVisible()
})

test('Klassenarbeit: Üben zeigt Probearbeit, Schreibaufgabe und Vokabeln', async ({ page }) => {
  await page.clock.setFixedTime(WED)
  await createProfile(page)
  await page.goto('/#/ueben')
  const card = page.getByRole('region', { name: 'Für die Arbeit üben' })
  await expect(card.getByRole('link', { name: /Probearbeit.*30 Aufgaben/ })).toBeVisible()
  await expect(card.getByRole('link', { name: /Schreibaufgabe: My adventure weekend/ })).toBeVisible()
  await expect(card.getByRole('link', { name: /Vokabeln Unit 1 und 2/ })).toBeVisible()
  await expect(card.getByRole('link', { name: /Lesen: A new girl in our class/ })).toBeVisible()
  await expect(page.getByText('Hören kommt noch.')).toBeVisible()
  await expectNoA11yViolations(page)
  await card.getByRole('link', { name: /Probearbeit/ }).click()
  await expect(page).toHaveURL(/#\/arbeit\/probe$/)

  // Ohne Arbeit nur der ehrliche Hinweis
  await page.clock.setFixedTime(new Date('2026-10-01T10:00:00+02:00'))
  await page.goto('/#/ueben')
  await page.reload()
  await expect(page.getByText('Lesen und Hören kommen noch.')).toBeVisible()
  await expect(page.getByText('Für die Arbeit üben')).toHaveCount(0)
})

test('Klassenarbeit: Lesetext mit Fragen, danach Haken im Plan', async ({ page }) => {
  await page.clock.setFixedTime(WED)
  await createProfile(page)
  await page.goto('/#/arbeit/lesen/ka1lesen.t1')
  await expect(page.getByRole('heading', { name: 'A new girl in our class' })).toBeVisible()
  await expectNoA11yViolations(page)
  for (let i = 0; i < 8; i++) {
    await answerCurrent(page, lib, i !== 2)
    await page.getByRole('button', { name: /Nächste Frage|Fertig/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.getByText('7 von 8 richtig.', { exact: false })).toBeVisible()
  await expectNoA11yViolations(page)
  await page.getByRole('link', { name: /Fertig/ }).click()
  await expect(page).toHaveURL(/#\/arbeit$/)
  await expect(page.getByRole('link', { name: /Lesen: A new girl in our class/ })).toContainText('Erledigt')
})
