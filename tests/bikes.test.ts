import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,bikes,type Item} from '../src/ride.ts'
import {Progress} from '../src/progress.ts'
import {startX} from '../src/road.ts'

const pickup=(kind:Item['kind'],x=startX):Item=>({kind,x,z:-.5,velocity:0,passed:false,closest:Infinity})

test('a trial pays the loaner perk without changing bike ownership or spending coins',()=>{
  const save=new Progress()
  save.coins=150
  save.equip(1,'bike')
  for (const bike of bikes) {
    const ride=new Ride(undefined,undefined,'trial',0,bike)
    ride.items=[pickup('bag'),pickup('gold')]
    ride.express=1
    ride.bags=3
    ride.advance(.05)
    assert.equal(ride.coins,bike.bonus==='bags'?13:12)
    ride.cargo=8
    ride.items=[pickup('clinic')]
    ride.advance(.05)
    assert.equal(ride.orderBonus,bike.bonus==='order'?13:8)
    assert.equal(ride.bonus,510)
    ride.items=[pickup('barrier',startX+1.75)]
    const before=ride.coins
    ride.advance(.2)
    assert.equal(ride.coins-before,bike.bonus==='pass'?2:0)
    const wallet=save.coins
    save.collect(ride)
    assert.equal(save.coins,wallet+ride.coins)
    assert.equal(save.bike,1)
    assert.deepEqual([...save.ownedBikes],[0,1])
  }
})
