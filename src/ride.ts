export const laneWidth = 3.45
export const maxCharge = 12
export const boostSeconds = 3.8
export const jumpSeconds = .86
export const trialSeconds = 60
export const trialDrops = 5
export type Course = 'endless'|'trial'
export const traffic = {
  taxi: [1.23, 2.14, 1.54],
  van: [1.37, 2.34, 2.38],
  bus: [1.51, 3.68, 3.32],
  barrier: [1.43, .64, .86],
} as const
export type Hazard = keyof typeof traffic
export type ItemKind = Hazard | 'coin' | 'kakra' | 'clinic'
export type Item = {kind: ItemKind, lane:number, z:number, velocity:number, passed:boolean, closest:number}
export type EventName = 'coin'|'kakra'|'delivery'|'miss'|'jump'|'hit'|'boost'|'ready'|'smash'|'near'|'clear'|'finish'|'flip'
const lanes = [-1,0,1]
export const clamp = (v:number, min:number, max:number) => Math.max(min,Math.min(v,max))
const decay = (v:number,dt:number) => Math.max(0,v-dt)

// Keep every test ride on the same route, independent of decoration and audio.
function testRoute() {
  let seed=2026
  return () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0) / 2**32
}

export class Ride {
  time = 0
  meters = 0
  speed = 12
  x = 0
  y = 0
  lane = 0
  steer = 0
  jumpTime = 0
  flipDuration = 0
  stunts = 0
  smashes = 0
  kakros = 0
  kakroPower = false
  finished = false
  hearts = 3
  coins = 0
  bonus = 0
  deliveries = 0
  splitsMs:number[] = []
  streak = 0
  charge = 0
  boost = 0
  safety = 0
  items: Item[] = []
  private row = 0
  private next = 57
  private route = 0
  private random: () => number
  private emit: (name:EventName, item?:Item) => void

  get score() { return Math.floor(this.meters) + this.bonus }
  get multiplier() { return 1 + Math.min(this.streak,4) }
  get ready() { return !this.finished && this.charge >= maxCharge && this.boost <= 0 }
  get won() { return this.course==='trial' && this.deliveries>=trialDrops }
  get remaining() { return Math.max(0,trialSeconds-this.time) }
  get flip() { return this.flipDuration ? 1-this.jumpTime/this.flipDuration : 0 }

  constructor(emit: Ride['emit'] = () => {}, random?:()=>number, readonly course:Course='endless') {
    this.random = random ?? (course==='trial'?testRoute():Math.random)
    this.emit = emit
    this.coinsAt(0,15,5)
    this.populate()
  }

  private spawn(kind:ItemKind, lane:number, at:number, velocity = 0) {
    this.items.push({kind,lane,z:this.meters-at,velocity,passed:false,closest:Infinity})
  }
  private coinsAt(lane:number, start:number, count:number) {
    for(let i=0;i<count;i++) this.spawn('coin', lane, start+i*3.25)
  }

  // Each wave keeps one open lane. A coin trail marks a safe path through it.
  private populate() {
    while (this.next < this.meters+142) {
      const row = this.row++
      const pick = <T>(choices:T[]) => choices[Math.floor(this.random()*choices.length)]
      const prev = this.route
      this.route = row === 0 ? -1 : row===1 ? 0 : pick(lanes.filter(i=>Math.abs(i-prev)<2 && (i!==prev || this.random()<.22)))
      const lane = this.route
      const spacing = Math.max(33,45-this.meters/280)
      const pos = this.next
      if(row%6 === 2) {
        this.spawn('clinic',lane,pos)
        this.coinsAt(lane,pos-14,4)
        this.next+=spacing
        continue
      }
      const other = lanes.filter(i=>i!==lane)
      const occupied = row < 2 || this.random() < .78 ? (prev===lane ? pick(other) : prev) : pick(other)
      const second = other.find(i=>i!==occupied)!
      const slow = row>2 && this.random()<.5
      const obstacle: Hazard = row===0?'barrier':row===1?'taxi':pick(['bus','taxi','van','barrier'] as const)
      const velocity = slow && obstacle!=='barrier'?2.5:0
      this.spawn(obstacle,occupied,pos,velocity)
      if(row === 0) this.spawn('taxi',second,pos)
      if(row>1 && this.random()<Math.min(.78,.31+this.meters/2800)) {
        this.spawn(pick(velocity?['taxi','van']:['barrier','taxi','bus']),second,pos,velocity)
      }
      if(row%6===4) this.spawn('kakra',lane,pos)
      else this.coinsAt(lane,pos-7,3 + (row%3===1?2:0))
      this.next += spacing + (velocity ? 14 : 0)
    }
  }

  turn(step:number) { if(!this.finished)this.lane=clamp(this.lane+step,-1,1) }
  jump() {
    if(this.finished) return
    if(this.jumpTime>0) {
      if(!this.flipDuration && this.jumpTime>=.4) this.flipDuration=this.jumpTime
      return
    }
    this.jumpTime=jumpSeconds
    this.emit('jump')
  }
  rush() {
    if(!this.ready || !this.hearts) return
    this.charge=0
    this.kakroPower=false
    this.boost=boostSeconds
    this.emit('boost')
  }
  private power(n:number) {
    if(this.boost>0 || this.ready) return
    this.charge = Math.min(maxCharge,this.charge+n)
    if(this.ready) this.emit('ready')
  }

  advance(delta:number) {
    // Fixed upper bound keeps collisions reliable even on slower phones.
    while(delta>0 && !this.finished) {
      const dt = Math.min(delta,1/90,this.course==='trial'?this.remaining:Infinity)
      this.step(dt)
      if(!this.finished && this.course==='trial' && this.remaining<1e-8)this.finish()
      delta-=dt
    }
  }
  private finish() {
    this.finished=true
    this.emit('finish')
  }
  private step(dt:number) {
    this.time+=dt
    this.safety=decay(this.safety,dt)
    this.boost=decay(this.boost,dt)
    if(!this.boost)this.kakroPower=false
    const cruise = Math.min(31,17+this.meters*.006)
    this.speed+=((this.boost>0?41:cruise)-this.speed)*(1-Math.exp(-(this.speed<12?1.15:3.1)*dt))
    const move=this.speed*dt
    this.meters+=move
    const diff=this.lane*laneWidth-this.x
    this.steer+=(clamp(diff*.86,-1,1)-this.steer)*(1-Math.exp(-17*dt))
    this.x+=clamp(diff*(1-Math.exp(-12*dt)),-dt*18,dt*18)
    this.jumpTime=decay(this.jumpTime,dt)
    const u=this.jumpTime/jumpSeconds
    this.y=8.8*u*(1-u)
    if(this.jumpTime===0 && this.flipDuration) {
      this.flipDuration=0
      this.stunts++
      this.emit('flip')
    }
    for(const obj of this.items) {
      obj.z+=move-obj.velocity*dt
      if(obj.passed || obj.z < -4.5) continue
      const gap=Math.abs(obj.lane*laneWidth-this.x)
      const kind=obj.kind
      if(kind==='coin'||kind==='kakra'||kind==='clinic') {
        const reach=kind==='clinic'?1.63:kind==='coin' && this.boost?8:1.42
        if(Math.abs(obj.z)<1.35 && gap<reach) {
          obj.passed=true
          if(kind==='clinic') {
            this.deliveries++
            if(this.course==='trial')this.splitsMs.push(Math.round(this.time*1000))
            this.bonus+=250*this.multiplier
            this.streak++
            this.hearts=Math.min(3,this.hearts+1)
            this.emit('delivery',obj)
            if(this.won){ this.finish();return }
          } else if(kind==='kakra') {
            this.bonus+=150*this.multiplier
            this.kakros++
            this.kakroPower=true
            this.boost=boostSeconds
            this.emit('kakra',obj)
          } else {
            this.coins++
            this.bonus+=(this.boost?20:10)*this.multiplier
            this.emit('coin',obj)
            this.power(1)
          }
        } else if(obj.z>1.35) {
          obj.passed=true
          if(kind==='clinic') { this.streak=0;this.emit('miss',obj) }
        }
        continue
      }
      const [width,length,height]=traffic[kind]
      if(Math.abs(obj.z)<length) {
        obj.closest=Math.min(obj.closest,gap-width)
        if(gap<width && this.y < height-.04) {
          obj.passed=true
          if(this.boost>0) {
            this.smashes++
            this.bonus+=60*this.multiplier
            this.emit('smash',obj)
          } else if(this.safety<=0) {
            this.safety=1.8
            this.hearts--
            this.flipDuration=0
            this.speed=7
            this.streak=0
            this.emit('hit',obj)
            if(!this.hearts){ this.finish();return }
          }
        }
      } else if(obj.z>=length) {
        obj.passed=true
        if(obj.closest<.61 && this.safety<=0 && this.boost<=0) {
          this.bonus+=(this.flipDuration && obj.closest<0 ? 150 : 50)*this.multiplier
          this.emit(obj.closest<0?'clear':'near',obj)
          this.power(2)
        }
      }
    }
    if(this.items.some(i=>i.z>12)) this.items=this.items.filter(i=>i.z<=12)
    this.populate()
  }
}
