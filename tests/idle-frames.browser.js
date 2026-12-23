// In a fresh disposable Vite session, set reduced motion and wait for the menu.
// Use agent-browser press ArrowRight to allow audio without starting the ride,
// then agent-browser eval --stdin < tests/idle-frames.browser.js.
(async () => {
  const {Ride} = await import('/src/ride.ts')
  const el = id => document.getElementById(id)
  const gl = el('track').getContext('webgl2')
  const loss = gl.getExtension('WEBGL_lose_context')
  const mode = () => document.body.dataset.mode
  if (mode() !== 'menu' || !matchMedia('(prefers-reduced-motion: reduce)').matches || !loss) {
    throw Error('Requires the reduced-motion menu and WEBGL_lose_context')
  }
  if (!navigator.userActivation.hasBeenActive) throw Error('Press a key to enable audio first')
  const raf = window.requestAnimationFrame
  const next = () => new Promise(resolve => raf.call(window, resolve))
  const key = code => window.dispatchEvent(new KeyboardEvent('keydown', {code}))
  const fetchClip = window.fetch
  const advance = Ride.prototype.advance
  const draw = gl.drawElements
  const checks = []
  let frames = 0, draws = 0, steps = 0, delta = 0
  let release

  async function idle(label) {
    const before = frames
    await next()
    await next()
    if (frames !== before) throw Error(label + ' kept scheduling frames')
  }
  async function redraw(label, expected, action) {
    frames = draws = steps = 0
    const start = performance.now()
    await action()
    const now = await next()
    const playing = expected === 'play'
    if (mode() !== expected || frames !== 1 || !draws || steps !== Number(playing)) {
      throw Error(JSON.stringify({label, mode: mode(), frames, draws, steps}))
    }
    if (playing) {
      if (delta * 1000 > Math.max(0, now - start) + 1) throw Error(label + ' advanced through idle time')
      for (let i = 2; i <= 5; i++) {
        await next()
        if (frames !== i || steps !== i) throw Error(label + ' lost or duplicated the ride loop')
      }
    } else await idle(label)
    checks.push(label)
  }
  try {
    window.requestAnimationFrame = callback => raf.call(window, now => {
      frames++
      callback(now)
    })
    gl.drawElements = function (...args) {
      draws++
      return draw.apply(this, args)
    }
    Ride.prototype.advance = function (dt) {
      steps++
      delta = dt
      return advance.call(this, dt)
    }
    await idle('menu')

    // Hold the waveform request until the first click has had time to redraw.
    window.fetch = (...args) => {
      if (String(args[0]).endsWith('/oi.mp3')) {
        return new Promise(resolve => { release = () => resolve(fetchClip(...args)) })
      }
      return fetchClip(...args)
    }
    await redraw('soundboard', 'soundboard', () => el('board').click())
    if (!release) throw Error('Expected a cold Oi clip')
    for (const id of ['oi', 'para']) {
      const pad = document.querySelector('[data-clip=' + id + ']')
      pad.click()
      if (id === 'oi') {
        await next()
        await next()
        if (pad.classList.contains('on')) throw Error('Highlighted a pending recording')
        release()
      }
      const deadline = performance.now() + 8000
      for (const playing of [true, false]) {
        while (pad.classList.contains('on') !== playing) {
          if (performance.now() > deadline) throw Error(id + ' highlight stuck')
          await next()
        }
      }
      await idle(id)
      checks.push(id)
    }
    await redraw('close board', 'menu', () => el('voices').querySelector('.close').click())

    await redraw('garage', 'garage', () => el('garage').click())
    await redraw('rotate', 'garage', () => key('ArrowRight'))
    await redraw('coalesced input', 'garage', () => {
      el('zoom').click()
      el('spin').click()
      el('arcade').click()
    })
    await redraw('back', 'menu', () => key('Escape'))
    await redraw('start', 'play', () => key('Enter'))
    await redraw('pause', 'pause', () => key('KeyP'))
    await redraw('resize', 'pause', () => window.dispatchEvent(new Event('resize')))
    await new Promise(resolve => setTimeout(resolve, 250))
    await redraw('resume', 'play', () => key('KeyP'))

    const event = type => new Promise(resolve => el('track').addEventListener(type, resolve, {once:true}))
    const lost = event('webglcontextlost')
    loss.loseContext()
    await lost
    await next() // Drain the frame queued before loss.
    await idle('graphics loss')
    await redraw('graphics recovery', 'pause', () => {
      const restored = event('webglcontextrestored')
      loss.restoreContext()
      return restored
    })
    await redraw('resume after recovery', 'play', () => el('resume').click())
    await redraw('pause again', 'pause', () => key('KeyP'))
    return checks
  } finally {
    window.fetch = fetchClip
    window.requestAnimationFrame = raf
    Ride.prototype.advance = advance
    gl.drawElements = draw
  }
})()
