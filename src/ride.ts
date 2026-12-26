import {BossFight,bossInterval,firstBoss,type BossEvent} from './boss'
import {fleet} from './fleet'
import {startX, steeringLimit} from './road'
import {start, nextAnchor, offset, type Anchor} from './route'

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
export type Hazard = typeof fleet[number]['kind']|'barrier'
export type ItemKind = Hazard | 'bag' | 'gold' | Power | 'clinic'
export function isHazard(kind:ItemKind): kind is Hazard {
  return kind==='taxi'||kind==='van'||kind==='bus'||kind==='barrier'
}
export function onRoute(kind:ItemKind) { return !isHazard(kind) && kind!=='gold' }
export type Item = {kind:ItemKind, x:number, z:number, velocity:number, passed:boolean, closest:number, warned?:boolean, model?:number, yaw?:number}
export const barrier = {width:2.45,length:.55,height:.87}
export type EventName = BossEvent|Power|'bag'|'gold'|'packed'|'save'|'warning'|'delivery'|'miss'|'jump'|'hit'|'boost'|'ready'|'smash'|'near'|'clear'|'finish'|'flip'
export const bikes = [
  {name:'Pharmacy 125', price:0, perk:'Earn coins for bags and full orders', bonus:'none'},
  {name:'Galli Dirt', price:150, perk:'+3 coins per traffic jump', bonus:'jump'},
  {name:'Ring Road GT', price:350, perk:'+2 coins per smash', bonus:'smash'},
  {name:'Ason Scooty', price:225, perk:'+1 coin every 5 bags', bonus:'bags'},
  {name:'Mustang Rally', price:525, perk:'+5 coins per full order', bonus:'order'},
  {name:'Sajha Cruiser', price:750, perk:'+2 coins per close pass', bonus:'pass'},
] as const
export const kits = [
  {name:'Standard', price:0, perk:'Start endless rides without gear', shield:false, charge:0},
  {name:'Maya pass', price:450, perk:'Start every endless ride with a shield', shield:true, charge:0},
  {name:'Full tank', price:650, perk:'Start every endless ride with boost ready', shield:false, charge:maxCharge},
] as const
export const clamp = (v:number, min:number, max:number) => Math.max(min,Math.min(v,max))
const decay = (v:number,dt:number) => Math.max(0,v-dt)

// Keep every test ride on the same route, independent of decoration and audio.
function testRoute(seed=2026) {
  return () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0) / 2**32
}

export class Ride {
  time = 0
  meters = 0
  speed = 12
  x = startX
  y = 0
  private targetX = startX
  private axis = 0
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
  boss:BossFight|null=null
  bosses=0
  private warned=false
  private origin=0
  private suspended?:Pick<Ride,'glide'|'boost'|'express'|'kakroPower'|'lift'>
  get nextBoss(){return firstBoss+this.bosses*bossInterval}
  get bossProgress(){return this.boss?1:1-(this.nextBoss-this.score)/(this.bosses?bossInterval:firstBoss)}
  private offers:Power[] = []
  private previousPower?:Power
  private row = 0
  private anchors:Anchor[] = [start]
  private flows = [
    {next:38,speed:7.2,spacing:28,models:[] as number[],random:testRoute(125)},
    {next:41,speed:-12.4,spacing:37,models:[] as number[],random:testRoute(446)},
  ]
  private random: () => number
  private emit: (name:EventName, item?:Item) => void

  get target() { return this.deliveries === 0 ? 8 : this.deliveries % 2 ? 14 : 18 }
  get packed() { return this.cargo >= this.target }
  get magnet() { return this.express>0 || this.boost>0 }
  get score() { return Math.floor(this.meters) + this.bonus }
  get multiplier() { return 1 + Math.min(this.streak,4) }
  get ready() { return !this.finished && !this.boss && this.charge >= maxCharge && this.boost <= 0 }
  get won() { return this.course==='trial' && this.deliveries>=trialDrops }
  get remaining() { return Math.max(0,trialSeconds-this.time) }
  get flip() { return this.flipDuration ? 1-this.jumpTime/this.flipDuration : 0 }

  constructor(emit: Ride['emit'] = () => {}, random?:()=>number, readonly course:Course='endless', run=0, readonly bike:typeof bikes[number]=bikes[0], kit:typeof kits[number]=kits[0]) {
    this.random = random ?? (course==='trial'?testRoute():Math.random)
    for(const stream of this.flows) {
      if(course!=='trial')stream.random=this.random
    }
    this.emit = emit
    if(course==='endless') {
      this.shield=kit.shield
      this.charge=kit.charge
    }
    this.offers=powers.map((_,i)=>powers[(i+run)%powers.length]).reverse()
    for(let i=0;i<5;i++) this.spawn('bag',startX,12+i*4)
    this.populate()
  }

  private spawn(kind:ItemKind, x:number, at:number, velocity=0, model?:number) {
    const obj:Item={kind,x,z:this.meters-at,velocity,model,passed:false,closest:Infinity}
    this.items.push(obj)
    return obj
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

  private nextModel(flow:Ride['flows'][number]) {
    if(!flow.models.length) {
      flow.models=fleet.map((_,i)=>i)
      for(let i=flow.models.length-1;i>0;i--) {
        const j=Math.floor(flow.random()*(i+1))
        ;[flow.models[i],flow.models[j]]=[flow.models[j],flow.models[i]]
      }
    }
    return flow.models.pop()!
  }

  private placeVehicle(item:Item) {
    const at=this.meters-item.z
    let index=1
    while(index<this.anchors.length-1 && at>this.anchors[index].at)index++
    const a=this.anchors[index-1], b=this.anchors[index]
    const line=item.velocity>0?'left':'right'
    item.x=offset(a,b,at,line)
    item.yaw=-Math.atan(offset(a,b,at+.5,line)-offset(a,b,at-.5,line))
  }

  private populate() {
    while(this.anchors.at(-1)!.at<this.meters+175) {
      const prev=this.anchors.at(-1)!, row=this.row++
      const next=nextAnchor(row,this.random)
      next.at+=this.origin
      this.anchors.push(next)
      const stop=row%6===2, pickup=row%3===1
      for(let n=1;n<=6;n++) {
        if(n===6 && (pickup || stop))break
        const at=prev.at+(next.at-prev.at)*n/6
        this.spawn('bag',offset(prev,next,at,'path'),at)
      }
      if(stop)this.spawn('clinic',next.path,next.at)
      if(pickup)this.spawn(this.nextPower(row),next.path,next.at)
      if(next.barrier!==undefined){
        this.spawn('barrier',next.barrier,next.at)
        this.spawn('gold',next.barrier,next.at)
      }
    }
    while(this.anchors[1].at<this.meters-15)this.anchors.shift()
    // Advance each stream in its own frame of reference. A boost changes
    // closing speeds without stacking cars or moving the next spawn closer.
    for(const flow of this.flows) {
      while(flow.next+flow.speed*this.time<this.meters+146) {
        const at=flow.next+flow.speed*this.time, model=this.nextModel(flow)
        const car=this.spawn(fleet[model].kind,0,at,flow.speed,model)
        this.placeVehicle(car)
        flow.next+=flow.spacing+flow.random()*18-Math.min(8,Math.max(0,flow.next)/300)
      }
    }
  }

  steerTo(x:number) {
    if(this.finished)return this.x
    this.axis=0
    this.targetX=clamp(x,-steeringLimit,steeringLimit)
    return this.targetX
  }
  hold(direction:number) {
    this.axis=clamp(direction,-1,1)
    this.targetX=this.x
  }
  jump() {
    if(this.finished || this.boss || this.glide) return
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
    if(this.bike.bonus==='bags' && this.bags%5+amount>=5)this.coins++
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
      if(dt>0)this.step(dt)
      if(!this.finished && this.course==='trial' && this.remaining<1e-8)this.finish()
      delta-=dt
    }
  }
  private finish() {
    this.finished=true
    this.emit('finish')
  }
  private approachBoss() {
    if(this.course!=='endless')return
    if(!this.warned && this.score>=this.nextBoss-15_000){
      this.warned=true
      this.emit('incoming')
    }
    if(this.score<this.nextBoss)return
    const {glide,boost,express,kakroPower,lift}=this
    this.suspended={glide,boost,express,kakroPower,lift}
    this.glide=this.boost=this.express=0
    this.kakroPower=false
    this.boss=new BossFight(this.bosses+1)
    // Keep the order of any power-ups already queued beyond the encounter.
    for(let i=this.items.length-1;i>=0;i--){
      const {kind,passed}=this.items[i]
      if(!passed && kind!=='bag' && kind!=='gold' && kind!=='clinic' && !isHazard(kind))this.offers.push(kind)
    }
    this.items=[]
    this.emit('ambush')
  }

  private fight(dt:number,fight:BossFight) {
    const event=fight.step(dt,this.x,this.shield)
    switch(event) {
      case 'throw':this.emit('throw');break
      case 'hit':
        this.hearts--
        this.safety=1.8
        this.streak=0
        this.emit('hit')
        if(!this.hearts)this.finish()
        break
      case 'shield':
        this.shield=false
        this.emit('save')
        break
      case 'dodge':
        this.bonus+=fight.close?1000:500
        if(fight.close)this.coins+=5
        this.emit('dodge')
        break
      case 'defeated':
        this.coins+=fight.prize
        this.bonus+=2500
        this.bosses++
        this.emit('defeated')
        break
      case 'departed':
        Object.assign(this,this.suspended)
        this.suspended=undefined
        this.boss=null
        this.warned=false
        // Restart both moving streams ahead of the bike in their own time coordinates.
        // A fresh trail guides the rider back from either curb before the first car.
        this.row=0
        this.origin=this.meters+68
        this.anchors=[{...start,at:this.origin+start.at}]
        for(const flow of this.flows)flow.next=this.origin+(flow.speed>0?38:41)-flow.speed*this.time
        for(let n=1;n<=10;n++)this.spawn('bag',this.x+(startX-this.x)*n/10,this.meters+16+8*n)
        this.populate()
        this.emit('departed')
        break
    }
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
    const targetSpeed = this.boss ? 24 : this.boost>0 ? Math.max(41,cruise+10) : cruise
    this.speed+=(targetSpeed-this.speed)*(1-Math.exp(-(this.speed<12?1.15:3.1)*dt))
    const move=this.speed*dt
    this.meters+=move
    const before=this.x
    if(this.axis) {
      this.x=clamp(this.x+this.axis*dt*11,-steeringLimit,steeringLimit)
      this.targetX=this.x
    } else this.x+=clamp(this.targetX-this.x,-dt*16,dt*16)
    this.steer+=(clamp((this.x-before)/(dt*11),-1,1)-this.steer)*(1-Math.exp(-15*dt))
    this.jumpTime=decay(this.jumpTime,dt)
    const u=this.jumpTime/jumpSeconds
    // Land through the gate and lift back out. The wings protect the descent, too.
    this.lift=0
    if(this.boss){
      const f=this.boss
      const glide=f.phase==='enter'?Math.max(0,1-f.elapsed/.75):f.phase==='exit'?Math.max(0,(f.elapsed-1.25)/.75):0
      this.lift=glide*this.suspended!.lift
    } else if(this.glide) {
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
    if(this.boss)return this.fight(dt,this.boss)
    for(const obj of this.items) {
      obj.z+=move-obj.velocity*dt
      if(obj.velocity!==0)this.placeVehicle(obj)
      if(obj.passed) continue
      if((obj.model===0 || obj.model===1) && !obj.warned && obj.z < -8 && obj.z >= -1.5*(this.speed-obj.velocity)
          && Math.abs(obj.x-this.x)<1.65 && !this.boost && !this.glide) {
        obj.warned=true
        this.emit('warning',obj)
      }
      if(obj.z < -5.5) continue
      // Use the part abreast of the bike, including a long coach's angled tail.
      const gap=Math.abs(obj.x-this.x-obj.z*Math.tan(obj.yaw??0))
      const kind=obj.kind
      if(!isHazard(kind)) {
        const parcel=kind==='bag'||kind==='gold'
        const reach=parcel && this.magnet?2*steeringLimit:1.18
        if(Math.abs(obj.z)<1.35 && gap<reach) {
          if(kind==='gold' && this.y<=.8 && !this.magnet && !this.glide)continue
          obj.passed=true
          if(kind==='clinic') {
            this.orderBonus=this.packed?this.target+(this.bike.bonus==='order'?5:0):0
            if(this.orderBonus) {
              this.fullOrders++
              this.coins+=this.orderBonus
              this.bonus+=this.target*25*this.multiplier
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
      const shape=obj.model===undefined?barrier:fleet[obj.model]
      const width=shape.width/2+.33, length=shape.length/2+.42, height=shape.height
      if(Math.abs(obj.z)<length) {
        obj.closest=Math.min(obj.closest,gap-width)
        if(gap<width && this.y < height-.04) {
          obj.passed=true
          if(this.boost>0) {
            this.smashes++
            if(this.bike.bonus==='smash')this.coins+=2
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
          if(obj.closest<0 && !this.glide && this.bike.bonus==='jump')this.coins+=3
          if(obj.closest>=0 && this.bike.bonus==='pass')this.coins+=2
          const oncoming=obj.velocity<0 && obj.closest>=0
          if(oncoming)this.coins+=2
          this.bonus+=(this.flipDuration && obj.closest<0 ? 150 : oncoming?100:50)*this.multiplier
          this.emit(obj.closest<0?'clear':'near',obj)
          this.power(2)
        }
      }
    }
    this.approachBoss()
    if(this.boss)return
    if(this.items.some(i=>i.z>12)) this.items=this.items.filter(i=>i.z<=12)
    this.populate()
  }
}
