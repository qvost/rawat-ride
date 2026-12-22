import * as T from 'three'
import {Parts} from './rider-geometry'
import {createTraffic} from './traffic'
import {laneWidth, type Item, type Ride} from './ride'

const solid = new T.MeshLambertMaterial({vertexColors:true,emissive:0x211401})
function coin(){
  const p=new Parts()
  p.rod(0xff9810,[0,0,-.081],[0,0,.081],.47,.47,28)
  for(const s of [-1,1]) {
    p.rod(0xffcd00,[0,0,s*.081],[0,0,s*.087],.43,.43,28)
    p.ring(0xfff582,[0,0,s*.086],.419,.043,[0,0,0])
    p.box(0xf28200,[.013,-.015,s*.093],[.184,.552,.022],.018)
    p.box(0xf28200,[.013,-.015,s*.093],[.552,.184,.022],.018)
    p.box(0xfffc9b,[0,.002,s*.11],[.148,.49,.019])
    p.box(0xfffc9b,[0,.002,s*.11],[.49,.148,.019])
  }
  return p.build('Coin',solid)
}
function cucumber(){
  const p=new Parts()
  p.loft(0x58c529,[[-.66,.03,.03,.08],[-.61,.158,.16,.04],[-.42,.201,.206,.0],[.16,.19,.193,-.06],[.49,.161,.165,.01],[.61,.116,.12,.04],[.63,.033,.04,.04]])
  p.rod(0x245717,[0,.6,.04],[.046,.76,.055],.046,.034)
  for(let i=0;i<48;i++) {
    const a=i*1.4,y=(i/48-.5)*1.03
    const radius=.199-.128*y*y
    p.put(new T.SphereGeometry(1,6,4).scale(.025,.041,.022),i%2?0xc6ff46:0x218735,[Math.sin(a)*radius,y,Math.cos(a)*radius+(y*y-.12)*.39])
  }
  p.ring(0xffcc19,[0,0,0],.866,.062,[0,0,0])
  return p.build('Kakro',solid)
}
function gate(){
  const p=new Parts()
  for(const s of [-1,1]) {
    p.box(0x009970,[s*1.61,1.92,0],[.22,3.84,.42],.04)
    p.box(0x78ffc4,[s*1.61,1.92,.211],[.098,3.81,.02])
    p.box(0x039672,[s*1.61,.26,0],[.38,.52,.64],.04)
    for(let j=0;j<4;j++) p.box(0x49ff9e,[s*.43,.031,.72*j],[1.03,.012,.25],0,[0,-s*.48,0])
  }
  p.box(0x009862,[0,3.79,0],[3.5,.75,.56],.1)
  p.rod(0x00c37c,[0,3.9,-.1],[0,3.9,.32],.85,.85,24)
  p.box(0xffffff,[0,3.9,.341],[.42,1.19,.04]);p.box(0xffffff,[0,3.9,.341],[1.19,.42,.041])
  const material=solid.clone()
  material.transparent=true
  return p.build('Clinic',material)
}
export function shadowMap() {
  const canvas=document.createElement('canvas'); canvas.width=128;canvas.height=128
  const g=canvas.getContext('2d')!,f=g.createRadialGradient(64,64,0,64,64,64)
  f.addColorStop(0,'#110d25ed');f.addColorStop(.61,'#100c2298');f.addColorStop(1,'#100a2300')
  g.fillStyle=f;g.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}
export function objects(shade:T.Texture) {
  const base={...createTraffic(),kakra:cucumber(),clinic:gate()}
  const root=new T.Group()
  const shadows=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:.79}))
  // Up to five coins per row, with rows at least 33 m apart in a 130 m window.
  const coins=new T.InstancedMesh(coin().geometry,solid,32)
  const spots=new T.InstancedMesh(shadows.geometry,shadows.material,32)
  coins.receiveShadow=true
  for(const batch of [coins,spots]){
    batch.frustumCulled=false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(batch)
  }
  const transform=new T.Matrix4(),spin=new T.Euler(),scale=new T.Vector3(.92,1,.61)
  const used=new Map<Item,T.Group>()
  const launched=new Map<Item,{time:number,direction:number}>()
  function launch(item:Item,r:Ride) {
    launched.set(item,{time:r.time,direction:item.lane || (r.steer>0 ? -1 : 1)})
  }
  const cache=new Map<string,T.Group[]>()
  const sizes={bus:[3.8,8.8],taxi:[3.1,5.2],van:[3.3,5.6],barrier:[3.55,.89],kakra:[1.7,1],clinic:[3.7,1.7]}
  function make(kind:keyof typeof base) {
    const wrap=new T.Group(),mesh=base[kind].clone(),shadow=shadows.clone()
    const [w,l]=sizes[kind]
    shadow.position.y=.018;shadow.scale.set(w,1,l)
    mesh.castShadow=true;mesh.receiveShadow=true
    wrap.add(mesh,shadow)
    return wrap
  }
  function update(r:Ride,bend:number) {
    for(const [item,obj] of used) {
      if(item.z>(item.kind==='clinic'?2.15:11) || (item.passed && item.kind!=='clinic' && !launched.has(item) && (item.kind==='kakra'||item.closest<0)) || !r.items.includes(item)) {
        used.delete(item);root.remove(obj)
        launched.delete(item)
        obj.rotation.set(0,0,0)
        obj.children[1].visible=true
        cache.get(item.kind)!.push(obj)
      }
    }
    let count=0
    for(const i of r.items){
      if(i.z < -119 || i.z>11 || (i.passed && !used.has(i)))continue
      const s=Math.max(0,-i.z-5),x=i.lane*laneWidth+bend*s*s,yaw=-bend*s*2
      if(i.kind==='coin'){
        spin.set(0,yaw+r.time*3+i.z*.056,.14)
        transform.makeRotationFromEuler(spin).setPosition(x,1.03+.09*Math.sin(5*r.time-.18*i.z),i.z)
        coins.setMatrixAt(count,transform)
        transform.makeRotationY(yaw).scale(scale).setPosition(x,.018,i.z)
        spots.setMatrixAt(count,transform)
        count++
        continue
      }
      let v=used.get(i)
      if(!v){
        if(!cache.has(i.kind))cache.set(i.kind,[])
        v=cache.get(i.kind)!.pop()??make(i.kind)
        used.set(i,v);root.add(v)
      }
      v.position.set(x,0,i.z)
      v.rotation.y=yaw
      const flight=launched.get(i)
      if(flight) {
        const t=r.time-flight.time
        v.position.set(i.lane*laneWidth+flight.direction*t*29,16*t-12*t*t,-3-9*t)
        v.rotation.set(-4*t,-flight.direction*6*t,-flight.direction*5*t)
        v.children[1].visible=false
      }
      const m=v.children[0]
      // The arch crosses the sightline between the rider and the chase camera.
      if(i.kind==='clinic') {
        base.clinic.material.opacity=1-T.MathUtils.smoothstep(i.z,.06,2.15)
        v.children[1].visible=i.z<1
      }
      if(i.kind==='kakra'){
        m.position.y=1.45+.09*Math.sin(5*r.time-.18*i.z)
        m.rotation.y=.5*Math.sin(r.time*2)
        m.rotation.z=.55
      }
    }
    coins.count=spots.count=count
    coins.instanceMatrix.needsUpdate=spots.instanceMatrix.needsUpdate=true
  }
  return {root,update,launch}
}
