// Keep this module independent of the game so the clock and retry button
// work even while the browser is fetching the rest of the module graph.
import {deviceGraphics,graphicsControl} from './graphics.mjs'

const $ = id => document.getElementById(id)
const bar = $('load-progress')
const pending = new Set()
const slowAfter = 10000

// Approximate shares of a cold start, including the two expensive WebGL
// passes. Only completed work advances the bar, never the clock.
const stages = {
  graphics: [5, 'Starting graphics'],
  assets: [10, 'Loading the gardens'],
  terrain: [25, 'Building the landscape'],
  trees: [28, 'Growing the groves'],
  meadow: [38, 'Planting the meadows'],
  lighting: [43, 'Preparing the lighting'],
  shadows: [51, 'Drawing the shadows'],
  arrival: [65, 'Preparing the flight'],
  effects: [74, 'Preparing visual effects'],
  view: [87, 'Drawing the first view'],
}
let current = 'files', total = 0, lastChange = 0, estimate = 0, stalled = 0

function duration(seconds) {
  return seconds < 60 ? seconds + 's' : Math.floor(seconds / 60) + 'm ' + seconds % 60 + 's'
}

function tick() {
  const now = performance.now()
  const idle = now - lastChange
  const remaining = Math.ceil((estimate - now) / 1000)
  $('load-elapsed').textContent = duration(Math.floor(now / 1000)) + ' elapsed'
  $('load-eta').textContent = idle >= slowAfter ? duration(Math.floor(idle / 1000)) + ' on this step' :
    !estimate ? 'Estimating…' : remaining > 0 ? 'About ' + duration(remaining) + ' left' : 'Still loading…'
  if (idle >= slowAfter && $('load-retry').hidden) {
    $('load-message').textContent = 'This is taking longer than usual. You can keep waiting or retry.'
    $('load-retry').hidden = false
  }
}

function report(percent, label) {
  const now = performance.now()
  // A stalled request should not inflate the estimate for later steps.
  if (now - lastChange >= slowAfter) stalled += now - lastChange
  lastChange = now
  if (percent >= 15) estimate = now + (now - stalled) * (100 - percent) / percent
  bar.value = percent
  $('load-percent').textContent = percent + '%'
  if (label) $('load-stage').textContent = label
  $('load-message').textContent = ''
  $('load-retry').hidden = true
  tick()
}

async function stage(key, label) {
  current = key
  const [percent, title] = stages[key]
  report(percent, label || title)
  // Resume after paint, even on a fast cache hit. Background tabs can
  // suspend animation frames, so don't depend on one to finish loading.
  await new Promise(resolve => {
    const fallback = setTimeout(resolve, 50)
    requestAnimationFrame(() => {
      clearTimeout(fallback)
      setTimeout(resolve, 0)
    })
  })
}

// All initial requests start together. Count each group after decoding,
// and name the last outstanding group on a slow connection.
async function asset(name, promise) {
  total++
  pending.add(name)
  let result
  try {
    result = await promise
  } catch (cause) {
    throw new Error('Could not load ' + name + '.', { cause })
  }
  pending.delete(name)
  if (current === 'assets' && pending.size) {
    const [start] = stages.assets
    const fraction = (total - pending.size) / total
    report(start + Math.floor((stages.terrain[0] - start) * fraction),
      pending.size === 1 ? 'Loading ' + [...pending][0] : null)
  }
  return result
}

const clock = setInterval(tick, 250)
try {
  const graphics=deviceGraphics()
  graphicsControl($('load-graphics'),graphics)
  const resetGraphics=graphicsControl($('pause-graphics'),graphics)
  const { start } = location.pathname.endsWith('/campaign.html')
    ? await import('./campaign.js') : await import('./main.js')
  await start({ stage, asset, graphics, resetGraphics })
  report(100, 'Ready')
  $('load-eta').textContent = ''
  $('load').hidden = true
  $('hud').hidden = false
} catch (error) {
  console.error(error)
  tick()
  const messages = {
    files: 'Could not load game files. Check that the local server is running.',
    graphics: 'Could not start WebGL 2. Check that hardware acceleration is enabled in your browser.',
    assets: error.message,
    view: 'The browser could not draw the first view. Check that WebGL 2 is available and retry.',
  }
  $('load-eta').textContent = 'Could not open'
  $('load-message').textContent = messages[current] || 'Could not finish this step. Please retry.'
  $('load-retry').hidden = false
} finally {
  current = 'done'
  clearInterval(clock)
}
