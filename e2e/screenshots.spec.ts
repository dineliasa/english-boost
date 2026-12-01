import { expect, test } from '@playwright/test'
import { answerCurrent, createProfile, fillCurrent, loadExercises } from './helpers'

/** Erzeugt Screenshots für die Doku. Nur bei SCREENSHOTS=1. */
const dir = process.env.SCREENSHOT_DIR ?? 'docs/screenshots'
test.skip(!process.env.SCREENSHOTS, 'nur bei SCREENSHOTS=1')
const lib = loadExercises()

test('Screenshots', async ({ page }, info) => {
  test.setTimeout(120_000)
  const p = info.project.name
  // Außerhalb der Klassenarbeit, sonst ersetzt die Prüfungskarte den Einstufungshinweis
  await page.clock.setFixedTime(new Date('2026-10-01T10:00:00+02:00'))
  await page.goto('/')
  await page.screenshot({ path: `${dir}/${p}-01-willkommen.png`, fullPage: true })
  await createProfile(page)
  await page.screenshot({ path: `${dir}/${p}-02-start-leer.png`, fullPage: true })
  await page.getByRole('link', { name: 'Zum Einstufungstest' }).click()
  await page.getByRole('button', { name: /Test starten/ }).click()
  const seen = new Set<string>()
  for (let n = 1; n <= 30; n++) {
    const form = page.locator('form[data-exercise-id]')
    const e = lib.get((await form.getAttribute('data-exercise-id'))!)!
    const kind = e.context ? 'lesen' : e.type
    if (!seen.has(kind)) {
      await page.screenshot({ path: `${dir}/${p}-10-frage-${kind}.png` })
    }
    await answerCurrent(page, lib, n % 4 !== 0)
    if (!seen.has(kind)) {
      seen.add(kind)
      await page.screenshot({ path: `${dir}/${p}-11-feedback-${kind}.png`, fullPage: true })
    }
    await page.getByRole('button', { name: n === 30 ? 'Ergebnis ansehen' : 'Nächste Frage' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Dein Kompetenzprofil' })).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-20-ergebnis.png`, fullPage: true })
  await page.getByRole('link', { name: 'Zum Start' }).click()
  await page.screenshot({ path: `${dir}/${p}-21-start-mit-daten.png`, fullPage: true })

  await page.getByRole('link', { name: 'Vokabeln', exact: true }).first().click()
  await page.screenshot({ path: `${dir}/${p}-30-vokabeln.png`, fullPage: true })
  await page.getByRole('link', { name: /Lernen starten/ }).click()
  await page.screenshot({ path: `${dir}/${p}-31-vokabel-frage.png` })
  await page.locator('form[data-exercise-id]').getByRole('radio').first().click()
  await page.getByRole('button', { name: 'Antwort prüfen' }).click()
  await page.screenshot({ path: `${dir}/${p}-32-vokabel-feedback.png` })
  await page.goto('/#/vokabeln/thema/vocab.school')
  await page.screenshot({ path: `${dir}/${p}-33-vokabel-thema.png` })

  await page.goto('/#/grammatik')
  await page.screenshot({ path: `${dir}/${p}-40-grammatik.png`, fullPage: true })
  await page.goto('/#/grammatik/g5.simple-present')
  await page.screenshot({ path: `${dir}/${p}-41-grammatik-modul.png`, fullPage: true })
  await page.goto('/#/grammatik/g5.simple-present/ueben')
  await page.screenshot({ path: `${dir}/${p}-42-grammatik-frage.png` })
  await answerCurrent(page, lib, false)
  await page.screenshot({ path: `${dir}/${p}-43-grammatik-feedback.png` })
  await page.goto('/#/grammatik/g5.word-order/kontrolle')
  for (let i = 1; i <= 8; i++) {
    const form = page.locator('form[data-exercise-id]')
    const id = await form.getAttribute('data-exercise-id')
    await fillCurrent(page, lib, i % 3 !== 0)
    if (i === 4) await page.screenshot({ path: `${dir}/${p}-44-grammatik-kontrolle.png` })
    await page.getByRole('button', { name: i === 8 ? 'Abgeben' : 'Weiter' }).click()
    if (i < 8) await expect(form).not.toHaveAttribute('data-exercise-id', id!)
  }
  await expect(page.getByRole('heading', { name: 'Noch nicht ganz' })).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-45-grammatik-ergebnis.png`, fullPage: true })
})

test('Screenshots Klassenarbeit', async ({ page }, info) => {
  test.setTimeout(120_000)
  const p = info.project.name
  await page.clock.setFixedTime(new Date('2026-12-02T10:00:00+01:00'))
  await createProfile(page)
  await expect(page.getByRole('heading', { name: 'Noch 2 Tage' })).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-50-start-klassenarbeit.png`, fullPage: true })
  await page.goto('/#/arbeit')
  await expect(page.getByRole('heading', { name: 'Dein Plan' })).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-51-arbeit-plan.png`, fullPage: true })
  await page.goto('/#/arbeit/lesen/ka1lesen.t2')
  await expect(page.getByRole('heading', { name: 'A wet weekend in Wales' })).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-57-lesen.png`, fullPage: true })
  await page.goto('/#/ueben')
  await expect(page.getByText('Für die Arbeit üben')).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-56-ueben.png`, fullPage: true })

  await page.goto('/#/arbeit/probe')
  await expect(page.getByText('1 von 30')).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-52-probe-frage.png` })
  for (let i = 1; i <= 30; i++) {
    const form = page.locator('form[data-exercise-id]')
    const id = await form.getAttribute('data-exercise-id')
    await fillCurrent(page, lib, i % 5 !== 0)
    await page.getByRole('button', { name: i === 30 ? 'Abgeben' : 'Weiter' }).click()
    if (i < 30) await expect(form).not.toHaveAttribute('data-exercise-id', id!)
  }
  await expect(page.getByRole('heading', { name: 'Abgegeben!' })).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-53-probe-ergebnis.png`, fullPage: true })

  await page.goto('/#/arbeit/schreiben')
  await expect(page.getByRole('heading', { name: 'My adventure weekend' })).toBeVisible()
  await page.getByLabel(/Dein Text/).fill('Last weekend we went to the sea. The water was colder than I thought. My friend, who is very brave, swam anyway.')
  await page.screenshot({ path: `${dir}/${p}-54-schreiben.png`, fullPage: true })
  await page.getByRole('button', { name: 'Fertig, Beispiel zeigen' }).click()
  await expect(page.getByRole('heading', { name: 'Ein Beispieltext' })).toBeVisible()
  await page.screenshot({ path: `${dir}/${p}-55-schreiben-beispiel.png`, fullPage: true })
})
