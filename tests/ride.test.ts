import assert from 'node:assert/strict'
import test from 'node:test'
import { Ride, bikes, boostSeconds, glideSeconds, expressSeconds, jumpSeconds, maxCharge, onRoute, powers, type EventName, type Item } from '../src/ride.ts'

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

test('bag charge caps once, then rush spends it and smashes traffic without recharging', () => {
  const { ride, events } = course(...Array.from({ length: maxCharge + 1 }, (_, i) => item('bag', i * 3)))
  ride.rush()
  assert.equal(ride.boost, 0)
  ride.advance(2.5)
  assert.equal(ride.charge, maxCharge)
  assert.equal(events.filter(e => e === 'ready').length, 1)
  ride.rush()
  assert.equal(ride.boost, boostSeconds)
  ride.items.push(item('bag', 3, -1), item('bus', 10))
  ride.advance(.6)
  assert.deepEqual(events.slice(-3), ['boost', 'bag', 'smash'])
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
  const offered: EventName[]=[]
  const ride = new Ride(event => {
    if(powers.some(power=>power===event))offered.push(event)
    if (event === 'hit' || event === 'miss') assert.fail(event + ' at ' + Math.floor(ride.meters) + ' m')
  }, random)
  const overtaken = new Set<Item>()
  for (let frame = 0; frame < 220 * 60 && ride.meters < 5500; frame++) {
    const mark = ride.items.find(o => !o.passed && -o.z <= .35 * ride.speed &&
      onRoute(o.kind))
    if (mark) ride.turn(Math.sign(mark.lane - ride.lane))
    ride.advance(1 / 60)
    for (const o of ride.items) if (o.velocity > 0 && o.passed) overtaken.add(o)
  }
  assert.ok(ride.meters >= 5500)
  assert.ok(overtaken.size > 40)
  assert.ok(ride.deliveries >= 20 && ride.bags > 350 && ride.fullOrders>=20)
  assert.ok(offered.length >= 40)
  for(let i=0;i+4<=offered.length;i+=4) {
    assert.deepEqual(new Set(offered.slice(i,i+4)),new Set(powers))
    if(i)assert.notEqual(offered[i-1],offered[i])
  }
})


test('gold needs a jump or magnet, counts for five and pays a full order only once', () => {
  const empty = course(item('gold', 3))
  empty.ride.advance(.5)
  assert.equal(empty.ride.coins, 0)
  const {ride, events} = course(item('bag', 1), item('bag', 2), item('bag', 3), item('gold', 6), item('barrier', 6), item('clinic', 11, -1), item('clinic', 17))
  ride.jump()
  ride.advance(.94)
  assert.equal(ride.coins, 8)
  assert.equal(ride.cargo, 8)
  assert.equal(ride.hearts, 3)
  assert.equal(events.at(-1), 'miss')
  ride.advance(.5)
  assert.equal(ride.fullOrders, 1)
  assert.equal(ride.coins, 16)
  assert.equal(ride.cargo, 0)
  assert.equal(ride.target, 14)
  assert.equal(ride.bonus, 80+50+250+200)
  assert.equal(events.filter(e=>e==='packed').length, 1)
})

test('Maya absorbs one crash without losing the delivery streak', () => {
  const {ride, events} = course(item('maya', 1), item('bus', 8), item('barrier', 33))
  ride.streak = 3
  ride.advance(.7)
  assert.deepEqual(events, ['maya','save'])
  assert.equal(ride.shield, false)
  assert.equal(ride.multiplier, 4)
  assert.equal(ride.hearts, 3)
  ride.advance(1.5)
  assert.equal(ride.hearts, 2)
  assert.equal(ride.multiplier, 1)
})

test('Bhanja magnet doubles coins, not cargo or clinic reach, then expires', () => {
  const {ride} = course(item('express', 1), item('gold', 5, 1), item('bag', 6, -1), item('clinic', 9, -1))
  ride.advance(1)
  assert.equal(ride.bags, 6)
  assert.equal(ride.coins, 12)
  assert.equal(ride.deliveries, 0)
  ride.charge = maxCharge
  ride.rush()
  ride.items.push(item('bag', 4, 1))
  ride.advance(.4)
  assert.equal(ride.coins, 14)
  ride.advance(expressSeconds)
  assert.equal(ride.magnet, false)
})

test('neutral descends into a steered gate, clears the next bus and lands without an extra jump', () => {
  const {ride, events} = course(item('neutral', 1), item('clinic', 44, -1), item('bus', 91, -1))
  ride.advance(1)
  assert.ok(ride.lift>3.32)
  ride.turn(-1)
  ride.jump()
  while(!ride.deliveries && ride.time < 4)ride.advance(1/24)
  assert.equal(ride.deliveries, 1)
  assert.equal(ride.y, 0)
  ride.advance(glideSeconds-ride.time+.1)
  assert.deepEqual(events,['neutral','delivery','clear'])
  assert.equal(ride.y, 0)
  assert.equal(ride.hearts, 3)
  ride.jump()
  assert.equal(events.at(-1),'jump')
})

test('endless speed rises with distance, retains boost headroom and recovers from a hit', () => {
  const ride = new Ride()
  let last = 0
  for (const distance of [0,500,1000,2000,5000,10000]) {
    ride.meters = distance
    ride.items = []
    for (let i=0;i<48;i++) {
      ride.items = []
      ride.advance(1/24)
    }
    assert.ok(ride.speed > last && ride.speed < 39)
    last = ride.speed
  }
  assert.ok(ride.speed>36)
  ride.items = [item('bus',1)]
  ride.advance(.05)
  assert.ok(ride.speed<10)
  ride.items=[]
  ride.advance(1.7)
  assert.ok(ride.speed>35)
  ride.charge=maxCharge
  ride.rush()
  ride.advance(1.5)
  assert.ok(ride.speed>last+9)
})

test('Galli Dirt pays per cleared hazard and Ring Road GT pays per smash', () => {
  for(const bike of bikes){
    const ride = new Ride(undefined,undefined,'endless',0,bike)
    ride.items=[item('barrier',6),item('taxi',25)]
    ride.jump()
    ride.advance(.95)
    assert.equal(ride.coins, bike===bikes[1]?3:0)
    ride.charge = maxCharge
    ride.rush()
    ride.advance(.8)
    assert.equal(ride.smashes,1)
    assert.equal(ride.coins, bike===bikes[2]?2:bike===bikes[1]?3:0)
  }
})
