// Erzeugt die PNG-App-Icons aus SVG (einmalig/bei Änderung): node scripts/make-icons.mjs
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const svg = (pad, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="100%" height="100%">
<rect width="48" height="48" rx="${rounded ? 12 : 0}" fill="#0E1A3A"/>
<g transform="translate(${pad} ${pad}) scale(${(48 - 2 * pad) / 48})">
<path d="M8 34h12l10-20h10" fill="none" stroke="#C6F432" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="30" cy="14" r="5.5" fill="#fff" stroke="#0E1A3A" stroke-width="3.5"/></g></svg>`
const out = [
  ['icon-192.png', 192, 0, true],
  ['icon-512.png', 512, 0, true],
  ['icon-maskable-512.png', 512, 6, false],
  ['apple-touch-icon.png', 180, 3, false],
]
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, size, pad, rounded] of out) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(pad, rounded)}</body></html>`)
  await page.screenshot({ path: `public/icons/${name}`, omitBackground: true })
}
await browser.close()
console.log('Icons erzeugt')
