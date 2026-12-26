import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import test from 'node:test'
import {boards, clips, Dialogue, pickLine, reactions, type Reaction, type VoiceId} from '../src/lines.ts'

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

test('Surprise me skips the selected pad', () => {
  assert.equal(pickLine(['brake', 'hit'], 'brake'), 'hit')
  assert.equal(pickLine(['brake', 'hit'], 'hit'), 'brake')
})

test('every clip has a ride trigger and each event rotates its whole selection', () => {
  const heard = new Set<VoiceId>()
  for (const cue of Object.keys(reactions) as Reaction[]) {
    const dialogue = new Dialogue()
    const cycle = reactions[cue].map(() => {
      const id = dialogue.pick(cue)
      dialogue.heard(id, cue)
      heard.add(id)
      return id
    })
    assert.deepEqual(cycle.sort(), [...reactions[cue]].sort(), cue)
  }
  assert.deepEqual([...heard].sort(), Object.keys(clips).sort())
})

test('Kakro rotates across restarts, shares recent history with the horn and ignores cancelled clips', () => {
  const dialogue = new Dialogue()
  assert.equal(dialogue.pick('kakra'), 'kakra-original')
  assert.equal(dialogue.pick('kakra'), 'kakra-original', 'a request alone leaves the first clip available')
  const pickups = new Set<VoiceId>()
  const openings: VoiceId[] = []
  for (const _ of reactions.kakra) {
    const opening = dialogue.pick('start')
    dialogue.heard(opening, 'start')
    openings.push(opening)
    const pickup = dialogue.pick('kakra')
    dialogue.heard(pickup, 'kakra')
    pickups.add(pickup)
  }
  assert.equal(pickups.size, reactions.kakra.length)
  assert.deepEqual(openings.slice(0, 3), ['test-ride', 'start', 'test-ride'])
  dialogue.heard('pickup')
  assert.notEqual(dialogue.pick('boost'), 'pickup')
  dialogue.heard('neutral', 'neutral')
  assert.notEqual(dialogue.pick('timeout'), 'neutral')
})
