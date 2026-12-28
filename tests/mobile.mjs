import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { simulate } from '../src/model.ts'

// Run against a local build. No sign-in or live database is used.
const browser = await chromium.launch({ channel: 'chrome' })
const app = await preview({ preview: { host: '127.0.0.1', port: 4381, strictPort: true } })
try {
  const page = await browser.newPage({
    locale: 'pt-PT',
    colorScheme: 'dark',
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(6000)
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
  let board = simulate(
    {
      me: 'a',
      people: [
        { id: 'a', name: 'Ana' },
        { id: 'b', name: 'Rita' },
      ],
      items: [],
    },
    { op: 'add', name: 'Gelo', category: 'Bebidas', wants: true, brings: false, quantity: '' },
  )
  // Simulate a network that permits HTTPS but blocks WebSocket connections.
  await page.routeWebSocket(/realtime/, (socket) => socket.close())
  await page.route(/^https:/, (route) => {
    const req = route.request()
    if (!req.url().endsWith('/functions/v1/festa')) return route.abort()
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 200 })
    return route.fulfill({ headers, json: board })
  })
  await page.addInitScript(() => sessionStorage.setItem('meia-noite:2026', 'isolated-test'))
  await page.goto('http://127.0.0.1:4381/pda2026/')
  const row = page.locator('article').first()
  await row.waitFor()
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 })
    assert((await row.boundingBox()).y < 60)
    assert(await page.locator('.category-heading').first().isHidden())
    assert(await row.getByRole('img', { name: 'Bebidas' }).isVisible())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  }
  const offer = (value) => {
    const action = { op: 'brings', id: board.items[0].id, value }
    board = { ...simulate({ ...board, me: 'b' }, action), me: 'a' }
  }
  offer(true)
  await row.locator('.summary').getByText('Rita').waitFor()
  await page.getByRole('button', { name: 'Adicionar artigo' }).tap()
  await page.getByLabel('Nome do artigo').fill('Rascunho')
  offer(false)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await row.locator('.summary').getByText('A comprar').waitFor()
  assert.equal(await page.getByLabel('Nome do artigo').inputValue(), 'Rascunho')
  assert.deepEqual(errors, [])
  console.log('Mobile layout, fallback refresh, and draft preservation passed.')
} finally {
  await browser.close()
  await app.close()
}
