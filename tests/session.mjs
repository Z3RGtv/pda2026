import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { simulate } from '../src/model.ts'

// All identity and API traffic stays inside the test browser.
const app = await preview({ preview: { host: '127.0.0.1', port: 4382, strictPort: true } })
const url = 'http://127.0.0.1:4382/pda2026/'
const browser = await chromium.launch({ channel: 'chrome' })
const key = 'meia-noite:2026'
const board = simulate(
  { me: 'a', people: [{ id: 'a', name: 'Ana' }], items: [] },
  { op: 'add', name: 'Gelo', category: 'Bebidas', wants: true, brings: false, quantity: '' },
)
const errors = []
let logins = 0,
  logouts = 0,
  valid = null
const button = (page, name) => page.getByRole('button', { name, exact: true })
async function profile(storageState) {
  const ctx = await browser.newContext({
    storageState,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  ctx.setDefaultTimeout(5000)
  ctx.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message)))
  await ctx.addInitScript(() => {
    let signIn
    window.google = {
      accounts: {
        id: {
          initialize: (options) => {
            signIn = options.callback
          },
          renderButton: (node) => {
            window.signInShown = true
            const button = document.createElement('button')
            button.innerText = 'Entrar no teste'
            button.onclick = () => signIn({ credential: 'test-credential' })
            node.replaceChildren(button)
          },
        },
      },
    }
  })
  await ctx.routeWebSocket(/realtime/, (s) => s.close())
  await ctx.route(/^https:/, async (route) => {
    const req = route.request()
    if (!req.url().endsWith('/functions/v1/festa')) return route.abort()
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    }
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 200 })
    const cmd = req.postDataJSON()
    if (cmd.op === 'login') {
      valid = 'test-session-' + ++logins
      return route.fulfill({ headers, json: { token: valid } })
    }
    if (!valid || req.headers().authorization !== 'Bearer ' + valid) {
      return route.fulfill({ headers, status: 401, json: { error: 'expired' } })
    }
    if (cmd.op === 'logout') {
      logouts++
      valid = null
      return route.fulfill({ headers, json: {} })
    }
    return route.fulfill({ headers, json: board })
  })
  return ctx
}
async function open(ctx) {
  const page = await ctx.newPage()
  await page.goto(url)
  return page
}
try {
  let ctx = await profile()
  const a = await open(ctx)
  await button(a, 'Entrar no teste').tap()
  await a.locator('article').waitFor()
  const saved = await ctx.storageState()
  assert(!JSON.stringify(saved).includes('test-credential'))
  await ctx.close()
  // Only persistent data survives into a new context, never sessionStorage.
  ctx = await profile(saved)
  const b = await open(ctx),
    c = await open(ctx)
  for (const p of [b, c]) {
    await p.locator('article').waitFor()
    assert(!(await p.evaluate(() => window.signInShown)))
  }
  assert.equal(logins, 1)
  await button(b, 'Menu').tap()
  await button(b, 'Terminar sessão').tap()
  await Promise.all([b, c].map((p) => button(p, 'Entrar no teste').waitFor()))
  await c.reload()
  await button(c, 'Entrar no teste').waitFor()
  assert.equal(logouts, 1)
  // Older tabs cannot revive a previous account after explicit logout.
  await c.evaluate((k) => sessionStorage.setItem(k, 'old-token'), key)
  await c.reload()
  await button(c, 'Entrar no teste').waitFor()
  assert.equal(await c.evaluate((k) => sessionStorage.getItem(k), key), null)
  await button(c, 'Entrar no teste').tap()
  await b.locator('article').waitFor()
  await b.setViewportSize({ width: 1100, height: 840 })
  await button(b, 'A minha conta').tap()
  await button(b, 'Sair').tap()
  await button(c, 'Entrar no teste').waitFor()
  await ctx.close()
  ctx = await profile()
  const legacy = await open(ctx)
  valid = 'old-session'
  await legacy.evaluate((k) => sessionStorage.setItem(k, 'old-session'), key)
  await legacy.reload()
  await legacy.locator('article').waitFor()
  await legacy.close()
  const moved = await open(ctx)
  await moved.locator('article').waitFor()
  valid = null
  await moved.reload()
  await button(moved, 'Entrar no teste').waitFor()
  assert(!(await moved.evaluate((k) => localStorage.getItem(k), key)))
  assert.equal(logins, 2)
  assert.equal(logouts, 2)
  assert.deepEqual(errors, [])
  console.log(
    'Passed sign-in, persistence, no login flash, multiple tabs, both logout actions, migration and expiry.',
  )
} finally {
  await browser.close()
  await app.close()
}
