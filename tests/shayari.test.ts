import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import test from 'node:test'
import {Shayari} from '../src/shayari.ts'

const verses = readdirSync(new URL('../src/shayari/', import.meta.url)).filter(file => file.endsWith('.mp3'))

test('each roadside verse has a recording credit and plays once per rotation', async () => {
  const credits = readFileSync(new URL('../src/voices/sources.txt', import.meta.url), 'utf8')
  const files = [...credits.matchAll(/^shayari\/(.*?\.mp3)\s/gm)].map(match => match[1])
  assert.deepEqual(files.sort(), verses.sort())
  assert.ok(verses.length > 1)
  const player = new Shayari(verses, async url => url)
  let previous
  for (let round = 0; round < 3; round++) {
    const heard = []
    for (const _ of verses) {
      assert.equal(player.advance(59, true), undefined)
      await Promise.resolve()
      assert.equal(player.advance(0, true), undefined)
      player.advance(61, false)
      await Promise.resolve()
      const verse = player.advance(0, true)
      assert.notEqual(verse, previous)
      heard.push(verse)
      previous = verse
    }
    assert.deepEqual(heard.sort(), verses)
  }
})

test('one late download waits for a free voice channel, then starts a fresh interval', async () => {
  let resolve!: (clip: string) => void
  const clip = new Promise<string>(done => { resolve = done })
  let requests = 0
  const player = new Shayari(verses, () => { requests++; return clip }, () => .5)
  player.advance(84, true)
  assert.equal(requests, 0)
  player.advance(1, false)
  assert.equal(requests, 1)
  assert.equal(player.advance(8, true), undefined)
  resolve('ready')
  await clip
  assert.equal(player.advance(15, false), undefined)
  assert.equal(player.advance(0, true), 'ready')
  assert.equal(requests, 1)
  player.advance(85, true)
  await Promise.resolve()
  assert.equal(player.advance(4.9, true), undefined)
  assert.equal(player.advance(.11, true), 'ready')
})

test('a missing verse backs off and moves to another recording', async () => {
  const requests: string[] = []
  const player = new Shayari(['missing', 'working'], async url => {
    requests.push(url)
    if (url === 'missing') throw Error('offline')
    return url
  }, () => 0)
  player.advance(55, true)
  await Promise.resolve()
  player.advance(4, true)
  assert.deepEqual(requests, ['missing'])
  player.advance(1, true)
  await Promise.resolve()
  assert.equal(player.advance(5, true), 'working')
  assert.deepEqual(requests, ['missing', 'working'])
})
