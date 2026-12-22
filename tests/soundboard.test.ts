import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import test from 'node:test'
import {boards, clips, pickLine} from '../src/lines.ts'

test('each recording has one soundboard pad, a label and a source', () => {
  const folder = new URL('../src/voices/', import.meta.url)
  const files = readdirSync(folder).filter(name => name.endsWith('.mp3')).sort()
  const notes = readFileSync(new URL('sources.txt', folder), 'utf8')
  const credits = notes.match(/^[\w-]+\.mp3\b/gm) ?? []
  const pads = boards.flatMap(board => board.ids)
  assert.deepEqual(pads.map(id => id + '.mp3').sort(), files)
  assert.deepEqual(credits.sort(), files)
  assert.deepEqual(pads.sort(), Object.keys(clips).sort())
})

test('a reaction changes when there is a choice and still plays for a unique event', () => {
  assert.equal(pickLine(['brake', 'hit'], 'brake'), 'hit')
  assert.equal(pickLine(['brake', 'hit'], 'hit'), 'brake')
  assert.equal(pickLine(['kakra-original'], 'kakra-original'), 'kakra-original')
})
