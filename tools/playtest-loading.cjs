// Run against the local game server with the same Playwright setup as playtest-flight.cjs.
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright')
const url = 'http://127.0.0.1:' + (process.argv[2] || 8080) + '/?mode=free&quality=balanced'

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const value = () => page.locator('#load-progress').evaluate(bar => bar.value)
  const text = id => page.locator('#load-' + id).textContent()
  const retry = page.getByRole('button', { name: 'Retry' })
  const ready = async () => {
    await page.locator('#hud').waitFor({ state: 'visible' })
    assert.equal(await page.locator('#load').isVisible(), false)
    assert.equal(await value(), 100)
    assert.ok(Number(await page.locator('#alt').textContent()) > 0)
  }

  // Hold the last model through the slow-load warning, then let it finish
  // without reloading. Sample the actual visible stages before each paint.
  await page.addInitScript(() => {
    window.samples = []
    addEventListener('DOMContentLoaded', () => {
      function sample() {
        if (document.getElementById('load').hidden) return
        samples.push([document.getElementById('load-progress').value, document.getElementById('load-stage').textContent])
        requestAnimationFrame(sample)
      }
      sample()
    })
  })
  let resume
  const gate = new Promise(resolve => { resume = resolve })
  await page.route('**/sunbird.glb', async route => {
    await gate
    await route.continue()
  }, { times: 1 })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.getByText('Loading Pip', { exact: true }).waitFor()
  const pending = await value()
  assert.ok(pending > 0 && pending < 100)
  assert.match(await text('eta'), /About .* left/)
  const elapsed = await text('elapsed')
  await retry.waitFor()
  assert.notEqual(await text('elapsed'), elapsed)
  assert.equal(await value(), pending)
  assert.equal(await page.locator('#hud').isVisible(), false)
  assert.match(await text('message'), /keep waiting/)
  resume()
  await ready()
  const samples = await page.evaluate(() => window.samples)
  assert.ok(samples.every(([n], i) => n < 100 && (!i || n >= samples[i-1][0])))
  assert.ok(samples.some(([, label]) => label === 'Drawing the first view'))
  console.log('Delayed model, elapsed time, estimate, stall warning and recovery passed')

  await page.setViewportSize({ width: 844, height: 390 })
  await page.route('**/gardens/banks.webp', route => route.abort(), { times: 1 })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await retry.waitFor()
  assert.match(await text('message'), /riverbanks/)
  assert.ok(await value() < 100)
  await retry.click()
  await ready()
  assert.equal(page.url(), url)
  console.log('Missing texture and retry passed')

  await page.route('**/loop.mjs*', route => route.abort(), { times: 1 })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await retry.waitFor()
  assert.match(await text('message'), /game files/)
  assert.equal(await value(), 0)
  console.log('Missing game module passed')

  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return type === 'webgl2' ? null : get.call(this, type, options)
    }
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await retry.waitFor()
  assert.match(await text('message'), /WebGL 2/)
  assert.equal(await page.locator('#hud').isVisible(), false)
  assert.deepEqual(errors, [])
  console.log('WebGL unavailable passed')
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM,
    args: process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : [] })
  try { await run(browser) } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
