import * as T from 'three'
import {clamp, laneWidth, type EventName, type Item, type Ride} from './ride'
import {createRockets, nozzle} from './rockets'

const gold = new T.Color(0xffbd05), sunshine = new T.Color(0xffeb3d)
const white = new T.Color(0xfffee1), hot = new T.Color(0xff5418), red = new T.Color(0xff2541)
const aqua = new T.Color(0x00ebff), blue = new T.Color(0x007aff), lime = new T.Color(0xc9ff3d)
const confetti = [aqua, sunshine, red, new T.Color(0x09e688), white, blue, new T.Color(0xff429e)]
const parcels = [aqua, blue, white], bonus = [gold,sunshine,white]
const maya = [red,white,confetti[6]], magnet = [new T.Color(0xc55cff),white,red]
const impact = [hot, red, sunshine, white]
const charged = [aqua, white, blue], cucumber = [lime, white, gold]
const rocketGreen = new T.Color(0x79ff05)
const capacity = 192, history = 24
const random = Math.random

type Style = 'glint' | 'chip' | 'spark'

export function createEffects() {
  const root = new T.Group()
  const rockets = createRockets()
  root.name = 'Road effects'
  // The two quads in a glint are the largest particle. Leave room for the jets and slipstream.
  const quads = 2*capacity + 4*history + 36
  const pos = new T.BufferAttribute(new Float32Array(quads*12),3).setUsage(T.DynamicDrawUsage)
  const tint = new T.BufferAttribute(new Float32Array(quads*16),4).setUsage(T.DynamicDrawUsage)
  const indices = new Uint16Array(quads*6)
  for (let i=0;i<quads;i++) {
    const n=i*4
    indices.set([n,n+1,n+2,n,n+2,n+3],i*6)
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.setAttribute('position',pos)
  geo.setAttribute('color',tint)
  geo.setDrawRange(0,0)
  const material = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,fog:false})
  material.forceSinglePass=true
  const mesh = new T.Mesh(geo,material)
  mesh.frustumCulled=false
  mesh.renderOrder=4
  root.add(mesh)
  let count=0
  function vertex(x:number,y:number,z:number,c:T.Color,opacity:number) {
    pos.setXYZ(count,x,y,z)
    tint.setXYZW(count++,c.r,c.g,c.b,opacity)
  }
  function diamond(x:number,y:number,z:number,dx:number,dy:number,thin:number,c:T.Color,a:number) {
    const u=dy*thin, v=-dx*thin
    vertex(x-dx,y-dy,z+dy*.49,c,0)
    vertex(x+u,y+v,z-v*.49,c,a)
    vertex(x+dx,y+dy,z-dy*.49,c,a)
    vertex(x-u,y-v,z+v*.49,c,a)
  }
  const pool = Array.from({length:capacity},()=>({
    style:'spark' as Style, life:0, born:0, at:0, x:0, y:0, z:0, vx:0, vy:0, vz:0,
    gravity:0, size:0, phase:0, color:white,
  }))
  let next=0
  function spray(r:Ride, style:Style, amount:number, palette:T.Color[], x:number,y:number,z:number, speed:number) {
    const paper = style==='chip', spark = style==='spark'
    const offset = random()*Math.PI
    for(let i=0;i<amount;i++) {
      const p=pool[next]
      next=(next+1)%capacity
      p.style=style
      p.born=r.time
      p.at=r.meters
      p.life=paper ? .86+.43*random() : spark ? .21+random()*.24 : .33+random()*.19
      p.phase=random()*6.28
      p.color=palette[i%palette.length]
      p.size=(.7+.65*random()) * (paper ? .083 : spark ? .19 : .142)
      const angle=offset+i*2*Math.PI/amount
      const mag=speed*(.5+.66*random())
      const side=i%2 ? 1 : -1
      p.x=x+(paper ? side*1.4 : Math.cos(angle)*.29)
      p.y=y+(paper ? random()*.51 : Math.sin(angle)*.25)
      p.z=z+(random()-.5)*.52
      p.vx=paper ? side*(random()-.49)*speed : Math.cos(angle)*mag
      p.vy=paper ? 3+random()*6 : Math.sin(angle)*mag*.78+1.42
      p.vz=(random()-.5)*(paper ? 3 : speed*.43)
      p.gravity=paper ? 19 : spark ? 14 : 6.5
    }
  }
  function event(name:EventName, r:Ride, item?:Item) {
    const x=item ? item.lane*laneWidth : r.x
    switch(name) {
      case 'bag':
      case 'gold':
        spray(r,'glint',name==='bag'?8:17,name==='bag'?parcels:bonus,r.magnet?r.x:x,r.y+1.07,item?.z ?? -.9,4.4)
        break
      case 'save':
      case 'maya':
      case 'express':
      case 'neutral':
        spray(r,'glint',24,name==='express'?magnet:name==='neutral'?bonus:maya,r.x,r.y+1.18,-.46,6)
        break
      case 'kakra':
        spray(r,'glint',18,cucumber,x,1.42,-.74,6)
        break
      case 'hit':
      case 'smash':
        spray(r,'spark',name==='hit' ? 33 : 47,impact,.65*r.x+.35*x,r.y+.89,-.7,10)
        if(name==='smash') spray(r,'glint',9,r.kakroPower ? cucumber : charged,r.x,r.y+1.14,-.52,8.2)
        break
      case 'delivery':
        spray(r,'chip',82,confetti,x,1.12,-1.1,5.7)
        spray(r,'glint',14,cucumber,r.x,r.y+.91,-.31,6.1)
        break
      case 'boost':
        spray(r,'spark',27,charged,r.x,r.y+.55,.63,7.1)
        break
      case 'jump':
        spray(r,'spark',9,bonus,r.x,.21,.58,3.8)
        break
      case 'clear':
      case 'near':
        spray(r,'glint',6,charged,r.x+.48*Math.sign(x-r.x),r.y+.61,.39,2.5)
    }
  }
  function drawParticles(r:Ride) {
    for(const p of pool) {
      if(!p.life) continue
      const t=r.time-p.born, u=t/p.life
      if(u>=1 || t<0) {p.life=0; continue}
      const chip=p.style==='chip'
      const z=p.z+p.vz*t+(r.meters-p.at)*(chip ? .09 : .21)
      const y=p.y+p.vy*t-.5*p.gravity*t*t
      if(y<.02 || z>4.15) continue
      const x=p.x+p.vx*t
      const alpha=clamp((1-u)*3.7,0,1)*Math.min(1,4.15-z)
      const s=p.size*(1-u*u)
      if(chip) {
        const a=p.phase+t*8, w=s*.64*Math.cos(a*1.9)
        const dx=s*Math.sin(a),dy=s*Math.cos(a),sx=w*Math.cos(a),sy=-w*Math.sin(a)
        const dz=.59*s*Math.sin(a*1.9)
        vertex(x-dx-sx,y-dy-sy,z-dz,p.color,alpha)
        vertex(x-dx+sx,y-dy+sy,z+dz,p.color,alpha)
        vertex(x+dx+sx,y+dy+sy,z+dz,p.color,alpha)
        vertex(x+dx-sx,y+dy-sy,z-dz,p.color,alpha)
      } else if(p.style==='spark') {
        diamond(x,y,z,p.vx*s*.15,(p.vy-p.gravity*t)*s*.15,.16,p.color,alpha)
      } else {
        const a=p.phase*.28+t*2.5
        const ray=s*(.89+.34*Math.cos(29*t+p.phase))
        const dx=ray*Math.sin(a), dy=ray*Math.cos(a)
        diamond(x,y,z,dx,dy,.23,p.color,alpha)
        diamond(x,y,z,-dy*.76,dx*.76,.25,p.color,alpha)
      }
    }
  }

  // Store the actual exhaust positions in track space so a lane switch bends the ribbons.
  const trails=[-1,1].map(side=>({side,tip:new T.Vector3(),points:Array.from({length:history},()=>new T.Vector3())}))
  const distances = new Float64Array(history)
  let lastTime=-1, cursor=0, samples=0, previousPower=false
  function jets(r:Ride, orientation:T.Quaternion) {
    const kakro = r.kakroPower
    if(kakro!==previousPower) {samples=0; previousPower=kakro}
    if(!r.boost) {samples=0; return}
    if(lastTime!==r.time || !samples) {
      cursor=(cursor+1)%history
      samples=Math.min(samples+1,history)
      distances[cursor]=r.meters
      for(const {side,tip,points} of trails) {
        nozzle(side,kakro,tip)
        tip.y-=1.04
        tip.applyQuaternion(orientation)
        points[cursor].set(r.x+tip.x,r.y+1.04+tip.y,tip.z-r.meters)
      }
    }
    const power=Math.min(1,r.boost*4)
    for(const {side,points} of trails) {
      const length=3.4+Math.sin(r.time*42+side)*.24
      for(let layer=0;layer<2;layer++) {
        const color=kakro ? (layer ? sunshine : rocketGreen) : (layer ? white : aqua)
        let x=0,y=0,z=0,w=0,a=0
        for(let i=0;i<samples;i++) {
          const index=(cursor-i+history)%history
          const p=points[index]
          const depth=r.meters+p.z
          const d=Math.max(0,r.meters-distances[index])
          const fade=Math.max(0,1-d/(length*(layer ? .6 : 1)))
          if(i) {
            vertex(x-w,y,z,color,a)
            vertex(x+w,y,z,color,a)
          }
          x=p.x+side*d*.146
          y=p.y+d*.21+layer*.016
          z=depth
          w=(layer ? .064 : .139)*(kakro ? 1.55 : 1)*fade*(1+.25*Math.sin(9*d-r.time*35))
          a=fade*power
          if(i) {
            vertex(x+w,y,z,color,a)
            vertex(x-w,y,z,color,a)
          }
          if(!fade) break
        }
      }
    }
    for(let i=0;i<32;i++) {
      const side=i%2 ? 1 : -1
      const z=(r.meters*1.37+i*5.731)%22-17
      const x=side*(3.95+Math.sin(i*9.23)*1.18)+r.x*.57
      const y=.26+(i*1.943)%4.08, w=.013+(i%3)*.007
      const c=kakro ? (i%3===2 ? sunshine : lime) : (i%3===2 ? aqua : white)
      const alpha=power*clamp((z+17)/11,0,.75)
      vertex(x,y,z-4.45,c,0)
      vertex(x,y+w,z-.16,c,alpha)
      vertex(x,y,z,c,alpha)
      vertex(x,y-w,z-.16,c,alpha)
    }
  }
  function reset() {
    for(const p of pool) p.life=0
    next=cursor=samples=0
    lastTime=-1
    geo.setDrawRange(0,0)
    mesh.visible=false
  }
  function update(r:Ride, orientation:T.Quaternion) {
    count=0
    jets(r,orientation)
    drawParticles(r)
    lastTime=r.time
    mesh.visible=count>0
    geo.setDrawRange(0,count*1.5)
    if(count) {
      pos.clearUpdateRanges()
      tint.clearUpdateRanges()
      pos.addUpdateRange(0,count*3)
      tint.addUpdateRange(0,count*4)
      pos.needsUpdate=tint.needsUpdate=true
    }
  }
  reset()
  return {root,rockets,event,update,reset}
}
