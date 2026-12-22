import assert from 'node:assert/strict'
import test from 'node:test'
import {Ride, trialSeconds, trialDrops, boostSeconds, maxCharge} from '../src/ride.ts'
import {Progress, trialPaint} from '../src/progress.ts'

function runTrial(fps:number) {
  const ride = new Ride(undefined,undefined,'trial')
  while(!ride.finished) {
    const mark=ride.items.find(i=>!i.passed && -i.z<ride.speed*.43 &&
      (i.kind==='coin' || i.kind==='kakra' || i.kind==='clinic'))
    if(mark)ride.turn(Math.sign(mark.lane-ride.lane))
    if(ride.ready)ride.rush()
    ride.advance(1/fps)
  }
  return ride
}

test('five drops on the test route are reachable at 24 and 60 fps and the clock freezes on delivery',()=>{
  const slow=runTrial(24), fast=runTrial(60)
  assert.ok(Math.abs(slow.time-fast.time)<.25)
  for(const ride of [slow,fast]) {
    assert.ok(ride.won)
    assert.ok(ride.time<trialSeconds)
    assert.equal(ride.deliveries,trialDrops)
    const time=ride.time
    ride.advance(2)
    assert.equal(ride.time,time)
  }
})

test('the deadline ends a surviving run just once, including on a slow frame',()=>{
  let ends=0
  const ride=new Ride(e=>{if(e==='finish')ends++},undefined,'trial')
  ride.time=trialSeconds-.04
  ride.advance(.21)
  ride.advance(1)
  assert.equal(ride.won,false)
  assert.equal(ride.finished,true)
  assert.equal(ends,1)
  assert.equal(ride.time,trialSeconds)
})

test('only a win earns the special paint and a time, separate from the endless best',()=>{
  const save=new Progress()
  save.coins=1000
  save.equip(trialPaint)
  assert.equal(save.paint,0)
  const trial=runTrial(60)
  save.collect(trial)
  const best=save.bestTimeMs
  assert.equal(best,Math.round(trial.time*1000))
  assert.equal(save.splitsMs.length,trialDrops)
  assert.equal(save.splitsMs.at(-1),best)
  assert.ok(save.splitsMs.every((ms,i)=>i===0||ms>save.splitsMs[i-1]))
  save.equip(trialPaint)
  assert.equal(save.paint,trialPaint)
  assert.equal(save.coins,1000+trial.coins)
  assert.equal(save.best,0)
  const expired=new Ride(undefined,undefined,'trial')
  expired.advance(100)
  save.collect(expired)
  assert.equal(save.bestTimeMs,best)
  assert.deepEqual(save.splitsMs,trial.splitsMs)
})

test('boost magnet catches coins across lanes but a kakro needs steering',()=>{
  const ride=new Ride()
  const item={lane:1,z:-2,velocity:0,closest:Infinity,passed:false}
  ride.items=[{...item,kind:'kakra'},{...item,kind:'coin'}]
  ride.charge=maxCharge
  ride.rush()
  ride.advance(.35)
  assert.equal(ride.coins,1)
  assert.equal(ride.kakros,0)
  ride.items=[{...item,kind:'kakra',lane:0}]
  ride.advance(.1)
  assert.equal(ride.kakroPower,true)
  ride.advance(boostSeconds)
  assert.equal(ride.kakroPower,false)
})
