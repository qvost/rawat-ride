import {steeringLimit} from './road'

export const firstBoss=100_000, bossInterval=150_000
export const releaseTime=.7, entryTime=2.4, exitTime=2
export type BossEvent='incoming'|'ambush'|'throw'|'dodge'|'defeated'|'departed'

export class BossFight {
  phase:'enter'|'attack'|'exit'='enter'
  time=0
  elapsed=0
  wave=0
  readonly total:number
  x=0
  targets:number[]=[]
  radius=1.25
  impact=1.65
  result:'hit'|'dodge'|'shield'|null=null
  dodged=0
  close=false
  private from=0
  private aim=0

  constructor(readonly round:number) {
    this.total=Math.min(8,4+round)
  }
  get prize(){return this.dodged===this.total?75:35}

  private windUp(x:number) {
    this.phase='attack'
    this.elapsed=0
    this.result=null
    this.close=false
    this.wave++
    this.from=this.x
    this.aim=(this.wave%2?1:-1)*(this.wave===this.total?0:2.15)
    const heat=Math.min(1,(this.round-1)*.22+(this.wave-1)*.075)
    this.impact=1.72-.38*heat
    this.radius=1.25+.18*heat
    // Every volley aims at the rider once. Extra peppers block a route, never both exits.
    const side=x>0?-1:1
    this.targets=[x]
    if(this.wave===this.total || (this.round>1 && this.wave%4===0)) {
      // Space the three attacks evenly and keep the center one on the road.
      const center=Math.max(-1.8,Math.min(1.8,x))
      this.targets=[center-3.85,center,center+3.85]
      if(this.targets.every(t=>Math.abs(x-t)>this.radius))this.targets[side===1?0:2]=x
    } else if(this.wave>=3 || this.round>1) {
      const distance=this.wave%2?3.9:2.6
      this.targets.push(Math.min(steeringLimit,Math.max(-steeringLimit,x+side*distance)))
    }
  }

  // All timers use ride time, including the wind-up and the release frame of the GLB.
  step(dt:number,x:number,shield:boolean) {
    this.time+=dt
    const before=this.elapsed
    this.elapsed+=dt
    if(this.phase==='enter'){
      if(this.elapsed>=entryTime)this.windUp(x)
      return
    }
    if(this.phase==='exit')return this.elapsed>=exitTime?'departed':undefined
    // Finish moving before the pepper leaves the hand.
    const t=Math.min(1,this.elapsed/releaseTime)
    this.x=this.from+(this.aim-this.from)*t*t*(3-2*t)
    if(before<releaseTime && this.elapsed>=releaseTime)return 'throw'
    if(this.elapsed>=this.impact && !this.result){
      const gap=Math.min(...this.targets.map(target=>Math.abs(x-target)))-this.radius
      this.result=gap<0?shield?'shield':'hit':'dodge'
      if(this.result==='dodge') {
        this.dodged++
        this.close=gap<.48
      }
      return this.result
    }
    if(this.elapsed>=this.impact+.62){
      if(this.wave===this.total){
        this.phase='exit'
        this.elapsed=0
        return 'defeated'
      }
      this.windUp(x)
    }
  }
}
