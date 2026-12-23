// With Vite running, use node tests/pause-gesture.mjs <dev URL> and agent-browser.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'

const url = process.argv[2]
if (!url) throw Error('Pass the Vite dev URL')

for (const interruption of ['keyboard pause', 'WebGL recovery']) {
  test(interruption + ' cancels a held press and accepts fresh gestures', t => {
    const session = 'rawat-gesture-' + process.pid
    const browser = (...args) => execFileSync('agent-browser', ['--session', session, ...args], {encoding: 'utf8'})
    const inputs = () => JSON.parse(browser('eval', 'window.rideInputs'))
    t.after(() => browser('close'))
    browser('open', url)
    browser('set', 'viewport', '390', '844')
    browser('wait', '--fn', 'document.querySelector("#loading").hidden')
    // Count calls before lane limits or jump cooldowns can hide a duplicate input.
    browser('eval', `(async () => {
      const {Ride} = await import('/src/ride.ts')
      window.rideInputs = []
      for (const action of ['jump', 'turn']) {
        const original = Ride.prototype[action]
        Ride.prototype[action] = function (...args) {
          window.rideInputs.push([action, ...args])
          return original.apply(this, args)
        }
      }
      const track = document.querySelector('#track')
      track.addEventListener('pointerdown', e => { window.held = e.pointerId }, {once: true})
    })()`)
    browser('click', '#trial')
    browser('mouse', 'move', '195', '422')
    browser('mouse', 'down')
    const captured = 'document.querySelector("#track").hasPointerCapture(window.held)'
    assert.equal(browser('eval', captured).trim(), 'true')
    if (interruption === 'keyboard pause') {
      browser('press', 'p')
      browser('wait', '--fn', 'document.querySelector("#break").open')
      browser('press', 'p')
    } else {
      browser('eval', `window.loss = document.querySelector('#track').getContext('webgl2').getExtension('WEBGL_lose_context')
        window.loss.loseContext()`)
      browser('wait', '--fn', 'document.querySelector("#resume").disabled')
      browser('eval', 'window.loss.restoreContext()')
      browser('wait', '--fn', 'document.querySelector("#break").open && !document.querySelector("#resume").disabled')
      browser('eval', 'document.querySelector("#resume").click()')
      browser('mouse', 'move', '260', '422')
    }
    browser('wait', '--fn', 'document.body.dataset.mode === "play"')
    const stillCaptured = browser('eval', captured).trim()
    browser('mouse', 'up')
    assert.deepEqual(inputs(), [])
    assert.equal(stillCaptured, 'false')

    browser('mouse', 'down')
    browser('mouse', 'up')
    assert.deepEqual(inputs(), [['jump']])
    browser('mouse', 'down')
    browser('mouse', 'move', '120', '422')
    browser('mouse', 'up')
    assert.deepEqual(inputs(), [['jump'], ['turn', -1]])
  })
}
