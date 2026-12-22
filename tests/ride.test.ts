import assert from 'node:assert/strict'
import test from 'node:test'
import { Ride, boostSeconds, jumpSeconds, maxCharge, type EventName, type Item } from '../src/ride.ts'

function item(kind: Item['kind'], ahead: number, lane = 0): Item {
  return { kind, lane, z: -ahead, velocity: 0, passed: false, closest: Infinity }
}

function course(...items: Item[]) {
  const events: EventName[] = []
  const ride = new Ride(name => events.push(name), () => .5)
  ride.items = items
  return { ride, events }
}

test('an early second jump triples the clear bonus and counts one flip on landing', () => {
  const { ride, events } = course(item('barrier', 6))
  ride.jump()
  ride.advance(.12)
  ride.jump()
  ride.advance(.45)
  assert.ok(ride.flip > 0 && ride.flip < 1)
  assert.equal(ride.bonus, 150)
  assert.equal(ride.charge, 2)
  assert.equal(ride.stunts, 0)
  ride.advance(.4)
  assert.equal(ride.stunts, 1)
  assert.equal(ride.y, 0)
  assert.deepEqual(events, ['jump', 'clear', 'flip'])
})

test('a late jump input cannot turn a regular clear into a flip', () => {
  const { ride, events } = course(item('barrier', 8))
  ride.jump()
  ride.advance(jumpSeconds - .35)
  ride.jump()
  ride.advance(.5)
  assert.deepEqual(events, ['jump', 'clear'])
  assert.equal(ride.bonus, 50)
  assert.equal(ride.stunts, 0)
})

test('swerving past a taxi scores one near miss, a full lane of space earns nothing', () => {
  const { ride, events } = course(item('taxi', 3.2), item('taxi', 10))
  ride.turn(1)
  ride.advance(1)
  assert.deepEqual(events, ['near'])
  assert.equal(ride.bonus, 50)
  assert.equal(ride.charge, 2)
})

test('coin charge caps once, then rush spends it and smashes traffic without recharging', () => {
  const { ride, events } = course(...Array.from({ length: maxCharge + 1 }, (_, i) => item('coin', i * 3)))
  ride.rush()
  assert.equal(ride.boost, 0)
  ride.advance(2.5)
  assert.equal(ride.charge, maxCharge)
  assert.equal(events.filter(e => e === 'ready').length, 1)
  ride.rush()
  assert.equal(ride.boost, boostSeconds)
  ride.items.push(item('coin', 3, -1), item('bus', 10))
  ride.advance(.6)
  assert.deepEqual(events.slice(-3), ['boost', 'coin', 'smash'])
  assert.equal(ride.bonus, 10 * (maxCharge + 1) + 20 + 60)
  assert.equal(ride.charge, 0)
  assert.equal(ride.smashes, 1)
  assert.equal(ride.hearts, 3)
})

test('kakro gives a free boost and preserves a charged rush until it expires', () => {
  const { ride, events } = course(item('kakra', 1))
  ride.charge = maxCharge
  ride.advance(.1)
  assert.deepEqual(events, ['kakra'])
  assert.ok(ride.boost > 0 && !ride.ready)
  ride.rush()
  assert.equal(ride.charge, maxCharge)
  ride.advance(boostSeconds)
  assert.ok(ride.ready)
  ride.rush()
  assert.equal(ride.charge, 0)
  assert.equal(ride.boost, boostSeconds)
})

test('adjacent hits cost one heart, later hits end the run once and freeze the score', () => {
  const { ride, events } = course(item('bus', 0), item('taxi', 5), item('barrier', 32), item('van', 68))
  ride.advance(1)
  assert.equal(ride.hearts, 2)
  assert.ok(ride.safety > 0)
  ride.advance(5)
  assert.equal(ride.hearts, 0)
  const score = ride.score
  ride.jump()
  ride.advance(1)
  assert.equal(ride.score, score)
  assert.deepEqual(events, ['hit', 'hit', 'hit', 'finish'])
})

test('clinics heal up to three hearts, cap the multiplier at five and reset it on a miss', () => {
  const { ride, events } = course(...Array.from({ length: 6 }, (_, i) => item('clinic', i * 5)), item('clinic', 35, 1))
  ride.hearts = 2
  ride.advance(1.8)
  assert.equal(ride.hearts, 3)
  assert.equal(ride.multiplier, 5)
  assert.equal(ride.bonus, 250 * (1 + 2 + 3 + 4 + 5 + 5))
  ride.advance(.8)
  assert.equal(ride.deliveries, 6)
  assert.equal(ride.multiplier, 1)
  assert.equal(events.at(-1), 'miss')
})

test('following the marked trail for 5.5 km avoids moving traffic and reaches every clinic', () => {
  let seed = 2026
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const ride = new Ride(event => {
    if (event === 'hit' || event === 'miss') assert.fail(event + ' at ' + Math.floor(ride.meters) + ' m')
  }, random)
  const overtaken = new Set<Item>()
  for (let frame = 0; frame < 180 * 60 && ride.meters < 5500; frame++) {
    const mark = ride.items.find(o => !o.passed && -o.z <= .35 * ride.speed &&
      (o.kind === 'coin' || o.kind === 'clinic' || o.kind === 'kakra'))
    if (mark) ride.turn(Math.sign(mark.lane - ride.lane))
    ride.advance(1 / 60)
    for (const o of ride.items) if (o.velocity > 0 && o.passed) overtaken.add(o)
  }
  assert.ok(ride.meters >= 5500)
  assert.ok(overtaken.size > 40)
  assert.ok(ride.deliveries >= 20 && ride.coins > 350 && ride.kakros >= 20)
})
