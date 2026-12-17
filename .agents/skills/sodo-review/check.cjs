// Run from the repository root with Playwright and Chromium installed.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const origin = 'https://sodo.test'
async function check(browser, lang, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(4000)
  const errors = [], requests = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/api/lead') {
      requests.push(req.postDataJSON())
      return route.fulfill({ status: requests.length === 1 ? 503 : 200, json: {} })
    }
    const file = url.pathname.slice(1).replace(/(^|\/)$/, '$1index.html')
    if (/^((en\/|pl\/)?index\.html|css\/[\w.-]+\.css|js\/main\.js|assets\/fonts\/[\w.-]+\.(css|woff2))$/.test(file)) {
      if (fs.existsSync(file)) return route.fulfill({ path: file })
      errors.push('Missing ' + file)
    }
    return route.abort()
  })
  await page.goto(origin + (lang === 'uk' ? '/' : '/' + lang + '/'))
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('html').getAttribute('lang'), lang)
  const layout = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'horizontal overflow')
  await layout()
  const menu = page.locator('#menuBtn')
  if (await menu.isVisible()) {
    await menu.click()
    await page.locator('#menuBtn[aria-expanded=true]').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#menuBtn[aria-expanded=false]').waitFor()
  }
  assert.equal(await page.locator('.sw__tab').count(), 6)
  for (let i = 0; i < 6; i++) {
    const tab = page.locator('#tab' + i)
    await tab.locator('.sw__go').waitFor()
    assert.ok(!await tab.locator('.sw__cue').isVisible())
    assert.ok(await tab.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'card overflow')
    await tab.click()
    await page.locator('#svc' + i + '.is-on').waitFor()
    assert.equal(await tab.getAttribute('aria-selected'), 'true')
    assert.equal(await page.locator('.svc.is-on').count(), 1)
    await layout()
  }
  const submit = page.locator('#fm button[type=submit]')
  await submit.click()
  assert.equal(requests.length, 0)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'f_name')
  await page.fill('#f_name', 'Test User')
  await page.fill('#f_tg', '@test_sodo')
  await submit.click()
  await page.locator('#fm button[type=submit][aria-busy=false]').waitFor()
  assert.equal(requests.length, 1)
  assert.ok(await page.locator('#fm').isVisible())
  await submit.click()
  await page.locator('#fmOk').waitFor()
  assert.deepEqual(requests.map(r => r.lang), [lang, lang])
  assert.deepEqual(errors, [])
  await page.close()
  console.log('PASS', lang, width)
}
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    for (const width of [360, 390, 1280]) {
      await Promise.all(['uk', 'en', 'pl'].map(lang => check(browser, lang, width)))
    }
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
