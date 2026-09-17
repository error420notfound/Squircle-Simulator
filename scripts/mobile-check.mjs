import { chromium } from 'playwright'
import { createServer } from 'vite'

const viewports = [
  { name: '320x568', width: 320, height: 568 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: 'landscape', width: 844, height: 390 },
]

const server = await createServer({ server: { host: '127.0.0.1', port: 4173 } })
await server.listen()
const browser = await chromium.launch()

try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, isMobile: true, hasTouch: true })
    await page.goto('http://127.0.0.1:4173/Squircle-Simulator/', { waitUntil: 'networkidle' })
    const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    if (hasHorizontalOverflow) throw new Error(`${viewport.name}: page has horizontal overflow`)
    const undersized = await page.locator('button, select').evaluateAll(elements => elements.filter(element => { const box = element.getBoundingClientRect(); return box.width < 44 || box.height < 44 }).map(element => element.textContent?.trim() || element.getAttribute('aria-label')))
    if (undersized.length) throw new Error(`${viewport.name}: undersized controls: ${undersized.join(', ')}`)
    await page.close()
  }

  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await page.goto('http://127.0.0.1:4173/Squircle-Simulator/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Shape options' }).click()
  await page.getByRole('button', { name: 'Rounded rectangle' }).click()
  await page.getByRole('button', { name: 'Shape options' }).click()
  await page.getByRole('button', { name: 'Shape options' }).click()
  if ((await page.getByRole('button', { name: 'Rounded rectangle' }).getAttribute('aria-pressed')) !== 'true') throw new Error('Shape state was not preserved after collapsing')
  const before = await page.locator('.lap-chip').innerText()
  const shape = page.locator('.shape-svg')
  const box = await shape.boundingBox()
  if (!box) throw new Error('Shape plot is not visible')
  await shape.click({ position: { x: box.width * .8, y: box.height * .5 } })
  await page.waitForTimeout(20)
  const after = await page.locator('.lap-chip').innerText()
  if (before === after) throw new Error('Shape tap did not update the shared position')
  await page.close()
} finally {
  await browser.close()
  await server.close()
}

console.log(`Mobile checks passed: ${viewports.map(viewport => viewport.name).join(', ')}`)
