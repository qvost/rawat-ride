// After building the site, run node tests/startup.mjs <local preview URL> with agent-browser.
import {execFileSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

const url = process.argv[2]
if (!url) throw Error('Pass the URL serving dist/')
const assets = readdirSync('dist/assets')

for (const [cause, pattern] of [
  ['portrait', /^face-.*\.jpg$/],
  ['font', /^noto-sans-devanagari-.*\.woff2?$/],
  ['WebGL 2', null],
]) {
  test('startup identifies the failure of ' + cause, t => {
    const session = 'rawat-startup-' + process.pid
    const browser = (...args) => execFileSync('agent-browser', ['--session', session, ...args], {encoding:'utf8'})
    t.after(() => browser('close'))
    browser(...(pattern ? [] : ['--args', '--disable-webgl']), 'open', 'about:blank')
    browser('set', 'viewport', '390', '844')
    if (pattern) {
      const files = assets.filter(name => pattern.test(name))
      assert.ok(files.length, 'Expected built ' + cause + ' files')
      for (const file of files) browser('network', 'route', new URL('/assets/' + file, url).href, '--abort')
    }
    browser('open', url)
    browser('wait', '--fn', 'document.querySelector("#loading").hidden || document.querySelector("#loading span").textContent !== "Starting engine..."')
    assert.equal(browser('is', 'visible', '#loading span').trim(), 'true')
    assert.equal(browser('eval', '!!document.querySelector("#track").getContext("webgl2")').trim(), String(!!pattern))
    const message = browser('get', 'text', '#loading span')
    assert.match(message, new RegExp(cause, 'i'))
    assert.match(message, /reload/i)
    if (pattern) {
      assert.doesNotMatch(message, /WebGL/i)
      browser('network', 'unroute')
      browser('reload')
      browser('wait', '--fn', 'document.querySelector("#loading").hidden && document.body.dataset.mode === "menu"')
    }
  })
}
