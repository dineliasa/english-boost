import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { createProfile, expectNoA11yViolations } from './helpers'
import type { VocabularyItem } from '../src/content/schema'

const vocab = JSON.parse(readFileSync('src/content/data/vocabulary.green-line-2.json', 'utf8')) as VocabularyItem[]
const byId = new Map(vocab.map((v) => [v.id, v]))

/** Beantwortet die aktuelle Vokabelkarte richtig oder falsch */
async function answerVocab(page: Page, correct: boolean) {
  const form = page.locator('form[data-exercise-id]')
  const [, id, mode] = (await form.getAttribute('data-exercise-id'))!.split(':')
  const v = byId.get(id!)!
  if (mode === 'en-de-choice') {
    const right = v.de.join(', ')
    const radios = form.getByRole('radio')
    if (correct) await form.getByRole('radio', { name: right, exact: true }).click()
    else for (const r of await radios.all()) if ((await r.innerText()).trim() !== right) { await r.click(); break }
  } else if (mode === 'de-en-choice') {
    if (correct) await form.getByRole('radio', { name: v.en, exact: true }).click()
    else for (const r of await form.getByRole('radio').all()) if ((await r.innerText()).trim() !== v.en) { await r.click(); break }
  } else {
    await form.getByLabel('Deine Antwort').fill(correct ? v.en : 'qqqq')
  }
  await page.getByRole('button', { name: 'Antwort prüfen' }).click()
  await expect(page.getByText(correct ? 'Richtig!' : 'Noch nicht ganz.')).toBeVisible()
  return v
}

test('Vokabeln: erste Einheit, falsches Wort kommt wieder, Lernstand wird gespeichert', async ({ page }) => {
  await createProfile(page)
  await expect(page.getByText('5 neue Wörter')).toBeVisible()
  await page.getByRole('link', { name: 'Vokabeln', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: '5 Wörter' })).toBeVisible()
  // Navigation markiert den richtigen Bereich
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' }).filter({ visible: true })
  await expect(nav.getByRole('link', { name: 'Vokabeln' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'Start' })).not.toHaveAttribute('aria-current', 'page')
  await expectNoA11yViolations(page)
  await page.getByRole('link', { name: /Lernen starten/ }).click()

  // 5 neue Wörter: das erste falsch, Rest richtig → 6 Karten (eins wiederholt)
  await expect(page.getByText('1 von 5')).toBeVisible()
  const first = await answerVocab(page, false)
  await expectNoA11yViolations(page)
  await page.getByRole('button', { name: 'Nächstes Wort' }).click()
  await expect(page.getByText('2 von 6')).toBeVisible()
  for (let i = 2; i <= 6; i++) {
    const v = await answerVocab(page, true)
    if (i === 6) expect(v.id).toBe(first.id)
    await page.getByRole('button', { name: i === 6 ? 'Fertig' : 'Nächstes Wort' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Geschafft!' })).toBeVisible()
  await expect(page.getByText('4 von 5 Wörtern beim ersten Versuch richtig.')).toBeVisible()
  await expect(page.getByText(first.en, { exact: true })).toBeVisible()

  // Übersicht: 5 Wörter in Arbeit. Das falsche Wort (Box 1) ist sofort wieder fällig.
  await page.getByRole('button', { name: 'Zurück zu den Vokabeln' }).click()
  await expect(page.locator('dl div').filter({ hasText: 'In Arbeit' })).toContainText('5')
  await expect(page.getByText('1 zum Wiederholen, 5 neu')).toBeVisible()

  // Themenliste mit Status
  await page.getByRole('link', { name: /Alltag/ }).click()
  await expect(page.getByText('in Arbeit').first()).toBeVisible()
  await expectNoA11yViolations(page)
})

test('Vokabeln: Texteingabe akzeptiert Form ohne „to“', async ({ page }) => {
  await createProfile(page)
  // Lernstand direkt setzen: "to borrow" in Box 3 und fällig → Texteingabe
  await page.evaluate(async () => {
    const req = indexedDB.open('english-boost')
    await new Promise((r) => (req.onsuccess = r))
    const tx = req.result.transaction('vocabProgress', 'readwrite')
    tx.objectStore('vocabProgress').put({ itemId: 'v.borrow', box: 3, dueAt: 0, correctCount: 2, wrongCount: 0, lastSeenAt: 0 })
    await new Promise((r) => (tx.oncomplete = r))
  })
  await page.goto('/#/vokabeln/lernen')
  await expect(page.locator('form[data-exercise-id="vocab:v.borrow:de-en-text"]')).toBeVisible()
  await page.getByLabel('Deine Antwort').fill('borrow')
  await page.getByRole('button', { name: 'Antwort prüfen' }).click()
  await expect(page.getByText('Richtig!')).toBeVisible()
  await expect(page.getByText('Can I borrow your pen?')).toBeVisible()
})
