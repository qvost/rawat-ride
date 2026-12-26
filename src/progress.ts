import {bikes, kits, trialDrops, type Ride} from './ride'
import {clips, type VoiceId} from './lines'

export const paints = [
  {name:'Pharmacy red', color:0xff3015, price:0},
  {name:'Sajha blue', color:0x1686ff, price:0},
  {name:'Kakro green', color:0x70d713, price:25},
  {name:'Lassi pink', color:0xff3684, price:65},
  {name:'Tihar gold', color:0xffb313, price:120},
  {name:'Test ride violet', color:0x9945ff, price:0},
  {name:'Bhanja mint', color:0x10eeb6, price:0},
]
export const trialPaint=5, orderPaint=6, ordersToUnlock=5

const key='rawat-rush:v1'
const natural=(v:unknown)=>typeof v==='number' && Number.isSafeInteger(v) && v>=0 ? v : 0

export class Progress {
  best=0
  bestTimeMs=0
  splitsMs:number[]=[]
  natural=true
  coins=0
  fullOrders=0
  kit=0
  ownedKits=new Set([0])
  bike=0
  ownedBikes=new Set([0])
  paint=0
  owned=new Set([0,1])
  muted=false
  horn:VoiceId='oi'
  runs=0

  constructor() {
    try {
      const p=JSON.parse(localStorage.getItem(key)??'{}')
      this.best=natural(p.best)
      this.bestTimeMs=natural(p.bestTimeMs)
      if(Array.isArray(p.splitsMs)&&p.splitsMs.length===trialDrops&&p.splitsMs.at(-1)===this.bestTimeMs){
        this.splitsMs=p.splitsMs.map(natural)
      }
      this.natural=p.natural!==false
      this.coins=natural(p.coins)
      this.fullOrders=natural(p.fullOrders)
      this.muted=p.muted===true
      if(typeof p.horn==='string' && Object.hasOwn(clips,p.horn))this.horn=p.horn
      this.runs=natural(p.runs)
      if(Array.isArray(p.ownedKits)) for(const index of p.ownedKits) {
        if(kits[natural(index)])this.ownedKits.add(natural(index))
      }
      if(this.ownedKits.has(p.kit))this.kit=p.kit
      if(Array.isArray(p.ownedBikes)) for(const index of p.ownedBikes) {
        if(bikes[natural(index)])this.ownedBikes.add(natural(index))
      }
      if(this.ownedBikes.has(p.bike))this.bike=p.bike
      if(Array.isArray(p.owned)) for(const index of p.owned) {
        if(paints[natural(index)]) this.owned.add(natural(index))
      }
      if(this.owned.has(p.paint)) this.paint=p.paint
    } catch { /* The game also works in a browser that blocks local storage. */ }
  }
  save() {
    try { localStorage.setItem(key,JSON.stringify({...this,owned:[...this.owned],ownedBikes:[...this.ownedBikes],ownedKits:[...this.ownedKits]})) } catch { /* session only */ }
  }
  collect(ride:Ride) {
    if(ride.course==='endless')this.best=Math.max(this.best,ride.score)
    if(ride.won) {
      const ms=Math.round(ride.time*1000)
      if(!this.bestTimeMs || ms<this.bestTimeMs){
        this.bestTimeMs=ms
        this.splitsMs=ride.splitsMs.slice()
      }
      this.owned.add(trialPaint)
    }
    this.coins+=ride.coins
    this.fullOrders+=ride.fullOrders
    if(this.fullOrders>=ordersToUnlock)this.owned.add(orderPaint)
    this.runs++
    this.save()
  }
  equip(index:number,category:'bike'|'kit'|'paint'='paint') {
    const items = category==='bike'?bikes:category==='kit'?kits:paints
    const owned = category==='bike'?this.ownedBikes:category==='kit'?this.ownedKits:this.owned
    if(!Number.isInteger(index) || !items[index])return
    if(!owned.has(index)) {
      const {price}=items[index]
      // Free paints outside the starter set must be won on the road.
      if(!price || this.coins<price)return
      this.coins-=price
      owned.add(index)
    }
    this[category]=index
    this.save()
  }
}
