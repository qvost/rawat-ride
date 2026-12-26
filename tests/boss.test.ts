import test from 'node:test'
import assert from 'node:assert/strict'
import {BossFight, entryTime} from '../src/boss.ts'
import {Ride,maxCharge,type EventName} from '../src/ride.ts'
import {steeringLimit} from '../src/road.ts'

function approach() {
  const events:EventName[]=[]
  const ride=new Ride(name=>events.push(name))
  ride.bonus=99_999
  ride.advance(.05)
  assert.deepEqual(events,['incoming'])
  assert.equal(ride.score,99_999)
  assert.equal(ride.boss,null)
  ride.advance(.04)
  assert.equal(ride.score,100_000)
  assert.deepEqual(events,['incoming','ambush'])
  return {ride,events}
}

test('Ka Gang locks the warning before release, scores the dodge once and preserves charge',()=>{
  const {ride,events}=approach()
  ride.charge=maxCharge
  ride.advance(entryTime+.1)
  const fight=ride.boss!
  const locked=ride.x
  assert.deepEqual(fight.targets,[locked])
  assert.equal(ride.items.length,0)
  ride.jump();ride.rush()
  ride.steerTo(locked+fight.radius+.3)
  ride.advance(.75)
  assert.deepEqual(fight.targets,[locked])
  assert.equal(fight.result,null)
  assert.equal(ride.jumpTime,0)
  assert.equal(ride.boost,0)
  assert.equal(ride.charge,maxCharge)
  ride.advance(1.3)
  assert.equal(fight.result,'dodge')
  assert.equal(ride.coins,5)
  assert.equal(ride.bonus,100_999)
  assert.deepEqual(events,['incoming','ambush','throw','dodge'])
})

test('a shield absorbs one throw and idling ends the ride exactly once',()=>{
  const {ride,events}=approach()
  ride.shield=true
  ride.advance(4.5)
  assert.equal(ride.hearts,3)
  assert.equal(ride.shield,false)
  ride.advance(60)
  assert.equal(ride.finished,true)
  assert.equal(ride.bosses,0)
  assert.equal(ride.hearts,0)
  assert.equal(ride.coins,0)
  assert.deepEqual(events.filter(e=>e!=='throw'),['incoming','ambush','save','hit','hit','hit','finish'])
})

test('trial mode skips bosses even above the milestone',()=>{
  const ride=new Ride(undefined,undefined,'trial')
  ride.bonus=250_000
  ride.advance(1)
  assert.equal(ride.boss,null)
})

test('every volley leaves a reachable escape from both curbs and the middle of the road',()=>{
  for(const round of [1,2,6])for(let i=-30;i<=30;i++){
    const x=i*steeringLimit/30
    const fight=new BossFight(round)
    let wave=0
    for(let n=0;n<2400 && fight.phase!=='exit';n++){
      fight.step(1/90,x,false)
      if(wave===fight.wave)continue
      wave=fight.wave
      assert.ok(fight.targets.some(t=>Math.abs(t-x)<fight.radius))
      assert.ok(fight.targets.every(t=>Math.abs(t)<=steeringLimit))
      // Allow 500 ms reaction time, then hold a steering key at 11 m/s.
      const reachable=Array.from({length:111},(_,j)=>(j-55)/10).some(pos=>
        Math.abs(pos-x)<(fight.impact-.5)*11 && fight.targets.every(t=>Math.abs(t-pos)>fight.radius+.4))
      assert.ok(reachable)
    }
    assert.equal(wave,fight.total)
  }
})

test('milestones repeat at 100k, 250k, 400k, restore active gear and restart traffic ahead',()=>{
  for(const dt of [1/60,.11]){
    const ride=new Ride()
    for(const [i,threshold] of [100_000,250_000,400_000,550_000].entries()){
      assert.equal(ride.nextBoss,threshold)
      ride.bonus=threshold-Math.floor(ride.meters)
      ride.express=4
      ride.glide=3
      ride.boost=2
      ride.kakroPower=true
      ride.advance(.01)
      const boss=ride.boss!
      assert.equal(boss.total,i+5)
      assert.equal(ride.bossProgress,1)
      assert.equal(ride.glide+ride.boost+ride.express,0)
      const wallet=ride.coins
      let close=0, wave=0
      for(let frame=0;frame<30/dt && ride.boss;frame++){
        if(boss.phase==='attack' && wave!==boss.wave){
          wave=boss.wave
          const spots=Array.from({length:111},(_,j)=>(j-55)/10)
          const safe=spots.find(x=>boss.targets.every(t=>Math.abs(t-x)>boss.radius+.51))
          assert.ok(safe!==undefined)
          if(i!==1 || wave!==1)ride.steerTo(safe)
        }
        const before=boss.dodged
        ride.advance(dt)
        if(before!==boss.dodged && boss.close)close++
      }
      assert.equal(ride.boss,null)
      assert.equal(ride.bosses,i+1)
      assert.equal(ride.coins-wallet,(i===1?35:75)+close*5)
      assert.ok(ride.boost>1.8 && ride.kakroPower && ride.glide>2.8 && ride.express>3.8)
      assert.ok(ride.bossProgress>0 && ride.bossProgress<.1)
      for(const side of [-1,1])assert.ok(ride.items.some(item=>item.velocity*side>0 && item.z < -90))
      assert.ok(ride.items.every(item=>!item.velocity || item.z < -90))
    }
  }
})
