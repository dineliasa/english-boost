import { readFileSync, readdirSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expandAll } from '../src/content/expand'
import type { Exercise } from '../src/content/schema'

/** Bibliothek direkt aus den JSON-Dateien lesen (für die Teststeuerung, nicht für die App) */
export function loadExercises(): Map<string, Exercise> {
  const dir = 'src/content/data'
  const map = new Map<string, Exercise>()
  for (const f of readdirSync(dir).filter((f) => f.startsWith('exercises.'))) {
    for (const e of JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Exercise[]) {
      if (e.type === 'text') e.answers = expandAll(e.answers)
      map.set(e.id, e)
    }
  }
  return map
}

export async function createProfile(page: Page, name = 'Testkind') {
  await page.goto('/')
  await expect(page).toHaveURL(/#\/willkommen/)
  await page.getByLabel('Wie sollen wir dich nennen?').fill(name)
  await page.getByText('Unit', { exact: false }).first().isVisible()
  await page.getByRole('radio', { name: '2', exact: true }).check({ force: true })
  await page.getByRole('button', { name: /Los geht’s/ }).click()
  await expect(page.getByRole('heading', { name: `Hallo, ${name}!` })).toBeVisible()
}

/** Trägt eine richtige oder bewusst falsche Antwort ein, ohne abzuschicken */
export async function fillCurrent(page: Page, lib: Map<string, Exercise>, correct: boolean) {
  const form = page.locator('form[data-exercise-id]')
  const id = await form.getAttribute('data-exercise-id')
  const e = lib.get(id!)!
  if (e.type === 'choice') {
    const idx = correct ? e.correctIndex : (e.correctIndex + 1) % e.options.length
    await form.getByRole('radio', { name: e.options[idx], exact: true }).click()
  } else if (e.type === 'text') {
    await form.getByLabel('Deine Antwort').fill(correct ? e.answers[0]! : 'xyz qqq')
  } else {
    const words = form.getByLabel('Wörter', { exact: true })
    const order = correct ? e.tokens : [...e.tokens].reverse()
    // .first(): gleiche Wörter (z. B. zweimal "in") sind austauschbar
    for (const t of order) await words.getByRole('button', { name: t, exact: true }).first().click()
  }
  return e
}

/** Beantwortet die angezeigte Aufgabe richtig oder bewusst falsch */
export async function answerCurrent(page: Page, lib: Map<string, Exercise>, correct: boolean) {
  const e = await fillCurrent(page, lib, correct)
  await page.getByRole('button', { name: 'Antwort prüfen' }).click()
  await expect(page.getByText(correct ? 'Richtig!' : 'Noch nicht ganz.')).toBeVisible()
  return e
}

export async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}× ${v.help} ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`)).toEqual([])
}
