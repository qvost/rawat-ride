export const laneWidth = 3.45
export const maxCharge = 12
export const boostSeconds = 3.8
export const glideSeconds = 6.4
export const expressSeconds = 7
export const powers = ['neutral','maya','express','kakra'] as const
export type Power = typeof powers[number]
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
export type ItemKind = Hazard | 'bag' | 'gold' | Power | 'clinic'
export function isHazard(kind:ItemKind): kind is Hazard { return Object.hasOwn(traffic,kind) }
export function onRoute(kind:ItemKind) { return !isHazard(kind) && kind!=='gold' }
export type Item = {kind: ItemKind, lane:number, z:number, velocity:number, passed:boolean, closest:number, warned?:boolean}
export type EventName = Power|'bag'|'gold'|'packed'|'save'|'warning'|'delivery'|'miss'|'jump'|'hit'|'boost'|'ready'|'smash'|'near'|'clear'|'finish'|'flip'
export const bikes = [
  {name:'Pharmacy 125', price:0, perk:'Earn coins for bags and full orders', clear:0, smash:0},
  {name:'Galli Dirt', price:150, perk:'+3 coins per traffic jump', clear:3, smash:0},
  {name:'Ring Road GT', price:350, perk:'+2 coins per smash', clear:0, smash:2},
] as const
export const kits = [
  {name:'Standard', price:0, perk:'Start endless rides without gear', shield:false, charge:0},
  {name:'Maya pass', price:450, perk:'Start every endless ride with a shield', shield:true, charge:0},
  {name:'Full tank', price:650, perk:'Start every endless ride with boost ready', shield:false, charge:maxCharge},
] as const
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
  bags = 0
  cargo = 0
  coins = 0
  fullOrders = 0
  orderBonus = 0
  shield = false
  express = 0
  glide = 0
  lift = 0
  bonus = 0
  deliveries = 0
  splitsMs:number[] = []
  streak = 0
  charge = 0
  boost = 0
  safety = 0
  items: Item[] = []
  private offers:Power[] = []
  private previousPower?:Power
  private row = 0
  private next = 57
  private route = 0
  private random: () => number
  private emit: (name:EventName, item?:Item) => void

  get target() { return this.deliveries === 0 ? 8 : this.deliveries % 2 ? 14 : 18 }
  get packed() { return this.cargo >= this.target }
  get magnet() { return this.express>0 || this.boost>0 }
  get score() { return Math.floor(this.meters) + this.bonus }
  get multiplier() { return 1 + Math.min(this.streak,4) }
  get ready() { return !this.finished && this.charge >= maxCharge && this.boost <= 0 }
  get won() { return this.course==='trial' && this.deliveries>=trialDrops }
  get remaining() { return Math.max(0,trialSeconds-this.time) }
  get flip() { return this.flipDuration ? 1-this.jumpTime/this.flipDuration : 0 }

  constructor(emit: Ride['emit'] = () => {}, random?:()=>number, readonly course:Course='endless', run=0, readonly bike:typeof bikes[number]=bikes[0], kit:typeof kits[number]=kits[0]) {
    this.random = random ?? (course==='trial'?testRoute():Math.random)
    this.emit = emit
    if(course==='endless') {
      this.shield=kit.shield
      this.charge=kit.charge
    }
    this.offers=powers.map((_,i)=>powers[(i+run)%powers.length]).reverse()
    this.bagsAt(0,15,5)
    this.populate()
  }

  private spawn(kind:ItemKind, lane:number, at:number, velocity = 0) {
    this.items.push({kind,lane,z:this.meters-at,velocity,passed:false,closest:Infinity})
  }
  private bagsAt(lane:number, start:number, count:number) {
    for(let i=0;i<count;i++) this.spawn('bag', lane, start+i*3.25)
  }

  // Keep the trial layout deterministic. Shuffle endless powers separately from traffic.
  private nextPower(row:number):Power {
    if(this.course==='trial')return powers[Math.floor(row/3) % powers.length]
    if(!this.offers.length) {
      this.offers=[...powers]
      for(let i=this.offers.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1))
        ;[this.offers[i],this.offers[j]]=[this.offers[j],this.offers[i]]
      }
      if(this.offers.at(-1)===this.previousPower)this.offers.reverse()
    }
    this.previousPower=this.offers.pop()!
    return this.previousPower
  }

  // Blue bags mark a safe lane. Gold ones reward jumping a barrier.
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
        this.bagsAt(lane,pos-14,4)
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
      if(obstacle==='barrier')this.spawn('gold',occupied,pos)
      if(row%3===1) {
        this.bagsAt(lane,pos-11,3)
        this.spawn(this.nextPower(row),lane,pos)
      } else this.bagsAt(lane,pos-7,3)
      this.next += spacing + (velocity ? 14 : 0)
    }
  }

  turn(step:number) { if(!this.finished)this.lane=clamp(this.lane+step,-1,1) }
  jump() {
    if(this.finished || this.glide) return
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
  private takePower(kind:Power, obj:Item) {
    this.bonus+=150*this.multiplier
    switch(kind) {
      case 'kakra':
        this.kakros++
        this.kakroPower=true
        this.boost=boostSeconds
        break
      case 'neutral': this.glide=glideSeconds; break
      case 'maya':
        if(this.shield)this.hearts=Math.min(3,this.hearts+1)
        this.shield=true
        break
      case 'express': this.express=expressSeconds; break
    }
    this.emit(kind,obj)
  }

  private takeBags(obj:Item, amount:number) {
    const wasPacked=this.packed
    this.bags+=amount
    this.cargo+=amount
    this.coins+=amount*(this.express?2:1)
    this.bonus+=amount*(this.boost?20:10)*this.multiplier
    this.emit(amount===1?'bag':'gold',obj)
    if(!wasPacked && this.packed)this.emit('packed')
    this.power(amount)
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
    this.express=decay(this.express,dt)
    this.glide=decay(this.glide,dt)
    if(!this.boost)this.kakroPower=false
    // Endless builds speed fastest in the first kilometre, then approaches 39 m/s.
    const cruise = this.course==='trial' ? Math.min(31,17+this.meters*.006) : 17+22*this.meters/(this.meters+1000)
    const targetSpeed = this.boost>0 ? Math.max(41,cruise+10) : cruise
    this.speed+=(targetSpeed-this.speed)*(1-Math.exp(-(this.speed<12?1.15:3.1)*dt))
    const move=this.speed*dt
    this.meters+=move
    const diff=this.lane*laneWidth-this.x
    this.steer+=(clamp(diff*.86,-1,1)-this.steer)*(1-Math.exp(-17*dt))
    this.x+=clamp(diff*(1-Math.exp(-12*dt)),-dt*18,dt*18)
    this.jumpTime=decay(this.jumpTime,dt)
    const u=this.jumpTime/jumpSeconds
    // Land through the gate and lift back out. The wings protect the descent, too.
    this.lift=0
    if(this.glide) {
      const gate=this.items.find(i=>i.kind==='clinic')
      const ramp=clamp(Math.min((glideSeconds-this.glide)/.55,this.glide/.55,gate?(Math.abs(gate.z)-3)/9:1),0,1)
      this.lift=3.6*ramp*ramp*(3-2*ramp)
    }
    this.y=Math.max(8.8*u*(1-u),this.lift)
    if(this.jumpTime===0 && this.flipDuration) {
      this.flipDuration=0
      this.stunts++
      this.emit('flip')
    }
    for(const obj of this.items) {
      obj.z+=move-obj.velocity*dt
      if(obj.passed) continue
      if(obj.kind==='taxi' && !obj.warned && obj.z < -8 && obj.z >= -1.5*(this.speed-obj.velocity)
          && obj.lane===this.lane && !this.boost && !this.glide) {
        obj.warned=true
        this.emit('warning',obj)
      }
      if(obj.z < -4.5) continue
      const gap=Math.abs(obj.lane*laneWidth-this.x)
      const kind=obj.kind
      if(!isHazard(kind)) {
        const parcel=kind==='bag'||kind==='gold'
        const reach=kind==='clinic'?1.63:parcel && this.magnet?8:1.42
        if(Math.abs(obj.z)<1.35 && gap<reach) {
          if(kind==='gold' && this.y<=.8 && !this.magnet && !this.glide)continue
          obj.passed=true
          if(kind==='clinic') {
            this.orderBonus=this.packed?this.target:0
            if(this.orderBonus) {
              this.fullOrders++
              this.coins+=this.orderBonus
              this.bonus+=this.orderBonus*25*this.multiplier
            }
            this.cargo=0
            this.deliveries++
            if(this.course==='trial')this.splitsMs.push(Math.round(this.time*1000))
            this.bonus+=250*this.multiplier
            this.streak++
            this.hearts=Math.min(3,this.hearts+1)
            this.emit('delivery',obj)
            if(this.won){ this.finish();return }
          } else if(parcel)this.takeBags(obj,kind==='gold'?5:1)
          else this.takePower(kind,obj)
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
            this.coins+=this.bike.smash
            this.bonus+=60*this.multiplier
            this.emit('smash',obj)
          } else if(this.glide) {
            this.bonus+=50*this.multiplier
            this.emit('clear',obj)
          } else if(this.safety<=0 && this.shield) {
            this.shield=false
            this.safety=1
            this.emit('save',obj)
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
          if(obj.closest<0 && !this.glide)this.coins+=this.bike.clear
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
