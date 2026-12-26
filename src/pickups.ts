import * as T from 'three'
import {Parts} from './rider-geometry'
import {fleet} from './fleet'
import {roadX,roadYaw} from './road'
import {createTraffic} from './traffic'
import {parcel, powerModels} from './gear'
import {isHazard, type Item, type Ride} from './ride'

const solid = new T.MeshLambertMaterial({vertexColors:true,emissive:0x211401})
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
  const traffic=createTraffic()
  const base={barrier:traffic.barrier,...powerModels(),gold:parcel(true),kakra:cucumber(),clinic:gate()}
  const root=new T.Group()
  const shadows=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:.79}))
  // Six bags every 42 m plus the shorter opening row in a 130 m window.
  const bag=parcel()
  const bags=new T.InstancedMesh(bag.geometry,bag.material,32)
  const spots=new T.InstancedMesh(shadows.geometry,shadows.material,32)
  bags.receiveShadow=true
  for(const batch of [bags,spots]){
    batch.frustumCulled=false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(batch)
  }
  const transform=new T.Matrix4(),spin=new T.Euler(),scale=new T.Vector3(.92,1,.61)
  const used=new Map<Item,T.Group>()
  const launched=new Map<Item,{time:number,direction:number}>()
  function launch(item:Item,r:Ride) {
    launched.set(item,{time:r.time,direction:Math.sign(item.x) || (r.steer>0 ? -1 : 1)})
  }
  const cache=new Map<string|number,T.Group[]>()
  const sizes={barrier:[3.55,.89],gold:[1.1,.8],maya:[1.7,1],express:[1.7,1],neutral:[1.7,1],kakra:[1.7,1],clinic:[3.7,1.7]}
  function make(item:Item) {
    const wrap=new T.Group(),shadow=shadows.clone()
    const {kind,model}=item
    if(kind==='bag')throw new Error('Bags are instanced')
    const vehicle=kind==='taxi'||kind==='van'||kind==='bus'
    const mesh=vehicle?traffic.vehicle(model!).clone():base[kind].clone()
    const [w,l]=vehicle?[fleet[model!].width*1.55,fleet[model!].length*1.25]:sizes[kind]
    shadow.position.y=.018;shadow.scale.set(w,1,l)
    mesh.castShadow=true;mesh.receiveShadow=true
    wrap.add(mesh,shadow)
    return wrap
  }
  // A tall vehicle can get between the camera and the bike on the outside
  // of an overtake. Fade only the vehicle crossing that line of sight.
  const faded=new WeakMap<T.Mesh,T.Material>()
  function sightline(mesh:T.Mesh,model:number,item:Item,r:Ride,camera:T.Vector3) {
    const spec=fleet[model]
    const lo=Math.max(0,item.z-spec.length/2)
    const hi=Math.min(item.z+spec.length/2,camera.z*(spec.height-r.y)/(camera.y-r.y))
    const slope=Math.tan(item.yaw??0)
    const dx=(camera.x-r.x)/camera.z-slope
    const gap=r.x-item.x+item.z*slope
    const a=gap+lo*dx, b=gap+hi*dx
    const clearance=(a*b<0?0:Math.min(Math.abs(a),Math.abs(b)))-spec.width/2
    const fade=T.MathUtils.smoothstep(item.z+spec.length/2,0,1.5)*T.MathUtils.smoothstep(hi-lo,0,1.4)*(1-T.MathUtils.smoothstep(clearance,0,.68))
    if(fade===0) {
      mesh.material=traffic.vehicle(model).material
      return
    }
    let mat=faded.get(mesh)
    if(!mat) {
      if(Array.isArray(mesh.material))return
      mat=mesh.material.clone()
      mat.transparent=true
      mat.depthWrite=false
      faded.set(mesh,mat)
    }
    mat.opacity=1-fade*(item.passed?1:.92)
    mesh.material=mat
  }
  function update(r:Ride,still:boolean,camera:T.Vector3) {
    const time=still ? 0 : r.time
    for(const [item,obj] of used) {
      if(item.z>(item.kind==='clinic'?2.15:11) || (item.passed && item.kind!=='clinic' && !launched.has(item) && (!isHazard(item.kind)||item.closest<0)) || !r.items.includes(item)) {
        used.delete(item);root.remove(obj)
        launched.delete(item)
        obj.rotation.set(0,0,0)
        const mesh=obj.children[0]
        if(item.model!==undefined && mesh instanceof T.Mesh)mesh.material=traffic.vehicle(item.model).material
        obj.children[1].visible=true
        cache.get(item.model??item.kind)!.push(obj)
      }
    }
    let count=0
    for(const i of r.items){
      if(i.z < -119 || i.z>11 || (i.passed && !used.has(i)))continue
      const x=i.x+roadX(i.z,r.meters),yaw=roadYaw(i.z,r.meters)
      const offset=still?0:Math.sin(4*time-.19*i.z)
      const pull=r.magnet?T.MathUtils.smoothstep(i.z,-14,-1.35):0
      const catchX=x+(r.x-x)*pull
      if(i.kind==='bag'){
        spin.set(-.15,yaw+.29*offset,.12*offset)
        const y=1.02+.085*offset+pull*(.24+r.y)+r.lift*(1-pull)*T.MathUtils.smoothstep(i.z,-18,-2)
        transform.makeRotationFromEuler(spin).setPosition(catchX,y,i.z)
        bags.setMatrixAt(count,transform)
        transform.makeRotationY(yaw).scale(scale).setPosition(catchX,.018,i.z)
        spots.setMatrixAt(count,transform)
        count++
        continue
      }
      let v=used.get(i)
      if(!v){
        const key=i.model??i.kind
        if(!cache.has(key))cache.set(key,[])
        v=cache.get(key)!.pop()??make(i)
        used.set(i,v);root.add(v)
      }
      v.position.set(x,0,i.z)
      v.rotation.y=yaw+(i.yaw??0)+(i.velocity<0?Math.PI:0)
      const flight=launched.get(i)
      if(flight) {
        const t=r.time-flight.time
        v.position.set(i.x+flight.direction*t*29,16*t-12*t*t,-3-9*t)
        v.rotation.set(-4*t,-flight.direction*6*t,-flight.direction*5*t)
        v.children[1].visible=false
      }
      const m=v.children[0]
      if(i.model!==undefined && i.z>-5 && !flight && m instanceof T.Mesh)sightline(m,i.model,i,r,camera)
      // The arch crosses the sightline between the rider and the chase camera.
      if(i.kind==='clinic') {
        base.clinic.material.opacity=1-T.MathUtils.smoothstep(i.z,.06,2.15)
        v.children[1].visible=i.z<1
      }
      else if(i.kind==='gold') {
        v.position.x=catchX
        m.position.y=2.16+.09*offset+pull*(r.y-.93)
        m.rotation.set(-.16,.24*offset,-.13)
      } else if(!isHazard(i.kind)) {
        m.position.y=1.45+.12*offset
        m.rotation.set(-.13,.36*Math.sin(time*2),i.kind==='kakra'?.55:i.kind==='express'?.31:.07*offset)
      }
    }
    bags.count=spots.count=count
    bags.instanceMatrix.needsUpdate=spots.instanceMatrix.needsUpdate=true
  }
  return {root,update,launch,reset:()=>launched.clear()}
}
