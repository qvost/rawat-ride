import {trialDrops, type Ride} from './ride'
import {clips, type VoiceId} from './lines'

export const paints = [
  {name:'Pharmacy red', color:0xff3015, price:0},
  {name:'Sajha blue', color:0x1686ff, price:0},
  {name:'Kakro green', color:0x70d713, price:25},
  {name:'Lassi pink', color:0xff3684, price:65},
  {name:'Tihar gold', color:0xffb313, price:120},
  {name:'Test ride violet', color:0x9945ff, price:0},
]
export const trialPaint=paints.length-1

const key='rawat-rush:v1'
const natural=(v:unknown)=>typeof v==='number' && Number.isSafeInteger(v) && v>=0 ? v : 0

export class Progress {
  best=0
  bestTimeMs=0
  splitsMs:number[]=[]
  natural=true
  coins=0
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
      this.muted=p.muted===true
      if(typeof p.horn==='string' && Object.hasOwn(clips,p.horn))this.horn=p.horn
      this.runs=natural(p.runs)
      if(Array.isArray(p.owned)) for(const index of p.owned) {
        if(paints[natural(index)]) this.owned.add(natural(index))
      }
      if(this.owned.has(p.paint)) this.paint=p.paint
    } catch { /* The game also works in a browser that blocks local storage. */ }
  }
  save() {
    try { localStorage.setItem(key,JSON.stringify({...this,owned:[...this.owned]})) } catch { /* session only */ }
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
    this.runs++
    this.save()
  }
  equip(index:number) {
    if(!paints[index]) return
    if(!this.owned.has(index)) {
      if(index===trialPaint||this.coins<paints[index].price) return
      this.coins-=paints[index].price
      this.owned.add(index)
    }
    this.paint=index
    this.save()
  }
}
