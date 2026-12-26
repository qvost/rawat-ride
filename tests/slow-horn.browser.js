// Start at the title screen in a fresh session with sound on, web or offline.
// Optionally set window.hornCase to 'fail', 'mute' or 'restart' before running
// agent-browser eval --stdin < tests/slow-horn.browser.js. Choose 60s test ride, start the ride,
// then read the result with agent-browser eval 'window.hornCheck'.
void (window.hornCheck = (async () => {
  const scenario = window.hornCase ?? 'play'
  const button = id => document.getElementById(id)
  const horn = button('horn')
  const fetchClip = window.fetch
  const connect = AudioNode.prototype.connect
  const start = AudioBufferSourceNode.prototype.start
  const targets = new WeakMap()
  const voices = []
  let music, master, release, opening
  const delayed = new Promise(resolve => { release = resolve })
  let requests = 0
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const until = async predicate => {
    const deadline = performance.now() + 8000
    while (!predicate()) {
      if (performance.now() > deadline) throw Error('Timed out waiting for ' + predicate)
      await new Promise(requestAnimationFrame)
    }
  }
  const measure = () => ({music: music.value, master: master.value, lit: horn.classList.contains('on'), starts: voices.length})
  const checkRestored = count => {
    const state = measure()
    if (state.music < .79 || state.master < .65 || state.lit || state.starts !== count) throw Error(JSON.stringify(state))
    return state
  }
  try {
    AudioNode.prototype.connect = function (target, ...args) {
      targets.set(this, target)
      if (target instanceof AudioDestinationNode) master = this.gain
      return connect.call(this, target, ...args)
    }
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args)
      if (this.loop && this.buffer.duration > 1) music = targets.get(this).gain
      if (!this.loop && this.buffer.duration > .9) voices.push(this.buffer)
      return result
    }
    window.fetch = async (...args) => {
      const response = await fetchClip(...args)
      const url = String(args[0])
      if (!url.endsWith('.mp3') && !url.startsWith('data:audio/')) return response
      opening ??= url
      if (url !== opening && ++requests === 1) {
        await delayed
        if (scenario === 'fail') return new Response(null, {status: 503})
      }
      return response
    }
    await new Promise(resolve => button('startTrial').addEventListener('click', resolve, {once: true}))
    const steering = button('steering')
    steering.value = '0.94' // Pass the first vehicle without starting a crash line.
    steering.dispatchEvent(new Event('input'))
    await until(() => voices.length && music && master.value > .65)
    horn.click()
    await until(() => requests > 0)
    await wait(850)
    const checks = {pending: checkRestored(1)}
    if (scenario === 'mute') {
      button('sound').click()
      await until(() => master.value < .001)
      release()
      await wait(350)
      checks.muted = measure()
      if (master.value > .001 || voices.length !== 1) throw Error('Horn started while muted')
      button('sound').click()
      await until(() => master.value > .65)
      checks.unmuted = checkRestored(1)
    }
    if (scenario === 'restart' || scenario === 'mute') {
      button('pause').click()
      button('restart').click()
      checks.reset = [button('points').textContent, button('cargo').textContent, document.querySelector('.health').ariaLabel]
      release()
      await until(() => voices.length >= 2 && music.value < .18)
      // The second ride opens with the 1.444s 'start' clip, never the delayed 2.012s horn.
      if (Math.abs(voices[1].duration - 1.444) > .03) throw Error('Unexpected voice after restart')
    } else {
      release()
      if (scenario === 'fail') {
        await wait(350)
        checks.failed = checkRestored(1)
        horn.click()
        await until(() => requests === 2)
      }
      await until(() => horn.classList.contains('on') && music.value < .18)
    }
    const playing = measure()
    await until(() => !horn.classList.contains('on') && music.value > .795)
    return {scenario, ...checks, playing, restored: checkRestored(2), durations: voices.map(v => v.duration), requests}
  } finally {
    release()
    window.fetch = fetchClip
    AudioNode.prototype.connect = connect
    AudioBufferSourceNode.prototype.start = start
    button('pause').click()
  }
})())
