// Renders the logo mark (same SVG as components/ui/Logo.tsx) to PWA icons with the pre-installed Chromium.
// Usage: npm run icons
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
// Uses the project's playwright if installed, else a global one.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
import { mkdir } from 'node:fs/promises'

const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<path d="M7 24c8-1.6 16-.6 23.6 3.2V54C23 50.6 15 49.8 7 51z" fill="#0F7A4A"/>
<path d="M57 24c-8-1.6-16-.6-23.6 3.2V54C41 50.6 49 49.8 57 51z" fill="#0F7A4A"/>
<path d="M32 7.5c3.2-2.6 7.6-1 8.2 2.8 3.2 1.2 3.4 5.6.6 7.6.4 3.6-3 6.2-6.4 5-1.3 1.1-3.5 1.1-4.8 0-3.4 1.2-6.8-1.4-6.4-5-2.8-2-2.6-6.4.6-7.6.6-3.8 5-5.4 8.2-2.8z" fill="#E8A0B4"/>
<path d="M29.2 15.2c0-2.3 2-3.9 4.1-3.4 1.9.5 2.7 2.8 1.5 4.3-1 1.3-3 1.2-3.7-.2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></svg>`

const jobs = [
  ['icon-192.png', 192, 0.72, 40],
  ['icon-512.png', 512, 0.72, 108],
  ['maskable-512.png', 512, 0.56, 0], // full-bleed square; mark inside the maskable safe zone
  ['apple-touch-icon.png', 180, 0.72, 0],
  ['favicon-32.png', 32, 0.9, 6],
]
await mkdir('public/icons', { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
for (const [file, size, markScale, radius] of jobs) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px;background:#E6F4EC;border-radius:${radius}px;display:grid;place-items:center">
      <div style="width:${size * markScale}px;height:${size * markScale}px">${MARK.replace('<svg ', '<svg width="100%" height="100%" ')}</div>
    </div></body></html>`)
  await page.screenshot({ path: `public/icons/${file}`, omitBackground: true })
}
await browser.close()
console.log('icons written to public/icons')
