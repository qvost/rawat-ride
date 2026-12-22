import * as T from 'three'
import { forkPivot, grip, motorcycle } from './rider-bike'
import { Parts, type Point, vec, up, surface } from './rider-geometry'
import { portrait } from './head'
import { naturalOutfit } from './rider-natural'

const gold=0xffc716, navy=0x101c3c, white=0xf6f8ff, linen=0xe1e7f3, tan=0xc2a17f, cream=0xfff4d9, skin=0xc87d59
const black=0x17172b, denim=0x656976, bagRed=0xf51932, scarlet=0xaa1033
const hips: Point = [0,.997,.204]

function torso(cloth: T.Material) {
  const m = new Parts()
  m.loft(white,[[-.025,.193,.166],[.078,.227,.182],[.175,.22,.17],[.362,.279,.188],[.496,.29,.16],[.54,.217,.147],[.585,.109,.1]])
  m.loft(linen,[[-.036,.209,.18],[.038,.229,.193],[.067,.22,.18]])
  m.loft(white,[[.061,.226,.191],[.09,.234,.188]])
  m.loft(white,[[.429,.287,.184],[.489,.3,.176],[.563,.176,.145]])
  m.rod(skin,[0,.485,0],[0,.845,.004],.127,.115)
  m.ring(white,[0,.538,0],.141,.022,[Math.PI/2,0,0])
  m.put(surface(4,8,(u,v)=>[(.5-u)*.231*v,.142+.377*v,-.205+.017*v*v]),black)
  for (const s of [-1,1]) {
    m.put(surface(4,12,(u,v)=>{
      const w=s<0?u:1-u
      return [s*(.109*v+w*(v>.74?.047:.085)*Math.sqrt(v)),.138+v*.416,-.212+.023*w+.016*v*v]
    }),linen)
    m.box(navy,[.171*s,.392,-.137],[.074,.31,.054],.019,[0,0,-s*.087])
    m.oval(navy,[.18*s,.525,.029],[.047,.056,.208])
    m.box(0x899bb9,[.164*s,.335,-.168],[.085,.047,.019],.006)
    m.box(navy,[.164*s,.335,-.179],[.05,.018,.012],.003)
  }
  m.rod(linen,[0,.061,-.185],[0,.153,-.18],.009)
  m.oval(0xe2e7ef,[0,.12,-.18],[.016,.016,.005])
  return m.build('Lab coat',cloth)
}

function deliveryBag(cloth:T.Material) {
  const m = new Parts()
  m.box(navy,[0,0,-.137],[.588,.611,.142],.058)
  m.box(scarlet,[0,0,0],[.699,.638,.385],.055)
  m.box(bagRed,[0,.005,.017],[.69,.607,.392],.047)
  m.box(black,[0,.194,.008],[.709,.036,.405],.014)
  m.box(bagRed,[0,.264,.012],[.722,.129,.43],.037)
  m.box(scarlet,[0,-.254,.21],[.598,.077,.031],.012)
  m.box(gold,[0,-.247,.226],[.577,.027,.006])
  m.box(cream,[0,-.011,.222],[.341,.114,.022],.008)
  m.box(cream,[0,-.011,.222],[.114,.341,.023],.008)
  for(const s of [-1,1]) {
    m.box(navy,[s*.247,.17,.231],[.058,.15,.018],.008)
    m.box(0x324873,[s*.247,.136,.242],[.084,.062,.032],.011)
    m.box(gold,[s*.247,.136,.258],[.048,.021,.005])
    m.box(bagRed,[s*.354,-.104,.006],[.062,.309,.305],.025)
    m.box(scarlet,[s*.357,.028,.008],[.069,.047,.319],.012)
    m.box(cream,[s*.388,-.104,.006],[.006,.046,.14])
    m.box(cream,[s*.388,-.104,.006],[.006,.14,.046])
    m.box(navy,[s*.088,.349,.011],[.035,.078,.058],.012)
  }
  m.box(navy,[0,.383,.011],[.195,.041,.058],.012)
  const bag = m.build('Medicine pack',cloth)
  bag.position.set(0,.216,.362)
  return bag
}

function legs(cloth:T.Material) {
  const m = new Parts()
  m.oval(denim,hips,[.222,.143,.197])
  for(const s of [-1,1]) {
    const hip:Point=[.138*s,1.015,.227], knee:Point=[s*.318,.783,-.167], heel:Point=[s*.366,.516,.147]
    m.rod(denim,hip,knee,.156,.12,16)
    m.oval(denim,knee,[.121,.12,.125])
    m.rod(denim,knee,heel,.114,.082,14)
    for(let i=-4;i<=4;i++) {
      const a=i*.307, x=Math.cos(a)*s, y=Math.sin(a)
      const normal = new T.Vector3().subVectors(vec(knee),vec(hip)).normalize()
      const dir = new T.Vector3(1,0,0).addScaledVector(normal,-normal.x).normalize().multiplyScalar(s)
      dir.applyAxisAngle(normal,a)
      const from=vec(hip).addScaledVector(dir,.156), to=vec(knee).addScaledVector(dir,.12)
      m.rod(0xbcc1c8,from.toArray(),to.toArray(),.0026)
      m.rod(0xbcc1c8,[knee[0]+x*.115,knee[1]+y*.087,knee[2]+y*.073],[heel[0]+x*.085,heel[1]+y*.062,heel[2]+y*.054],.0026)
    }
    m.oval(denim,[.336*s,.787,-.205],[.109,.111,.102])
    m.rod(denim,[s*.286,.81,-.102],[s*.363,.552,.12],.093,.103)
    m.rod(denim,[s*.359,.596,.064],[s*.365,.561,.101],.107)
    // High tops, soles resting on the rubber foot pegs.
    m.box(cream,[s*.367,.439,.063],[.192,.055,.365],.022,[-.041,0,0])
    m.box(tan,[s*.367,.496,.066],[.183,.09,.349],.038,[-.044,0,0])
    m.oval(tan,[s*.367,.545,.133],[.092,.085,.114])
    m.box(cream,[s*.367,.484,-.066],[.188,.084,.126],.038)
    m.box(cream,[s*.458,.514,.086],[.011,.032,.169],.005,[-.33,0,0])
    m.box(navy,[s*.367,.516,.239],[.135,.044,.017],.007)
    for(let i=0;i<3;i++) m.box(cream,[s*.367,.542+.012*i,-.006+.034*i],[.117,.015,.014],.004)
  }
  return m.build('Seated legs and high tops',cloth)
}

function arm(s:number,cloth:T.Material) {
  const upper = new Parts(), lower = new Parts(), glove = new Parts()
  upper.loft(white,[[0,.127,.127],[.2,.132,.132],[.6,.11,.11],[.91,.103,.103],[1,.087,.087]])
  upper.oval(white,[0,0,0],[.128,.303,.128])
  upper.rod(white,[0,.239,0],[0,.439,0],.133,.127,18)
  upper.rod(linen,[0,.475,0],[0,.542,0],.124,.121,18)
  lower.oval(linen,[0,0,0],[.106,.245,.106])
  lower.rod(white,[0,0,0],[0,.812,0],.105,.08,16)
  lower.rod(linen,[0,.593,0],[0,.648,0],.094,.091,16)
  lower.rod(white,[0,.65,0],[0,.747,0],.094,.091,16)
  lower.rod(linen,[0,.748,0],[0,.859,0],.088,.081,16)
  glove.oval(skin,[0,.026,0],[.106,.072,.097])
  glove.oval(skin,[0,.068,0],[.084,.043,.071])

  for(let i=0;i<4;i++) glove.oval(skin,[(i-1.5)*.043,.01,-.054],[.025,.068,.036],[-.35,0,0])
  glove.oval(skin,[-s*.067,-.024,.032],[.043,.042,.072])
  const name=s<0?'Right':'Left'
  const sleeve=upper.build(name+' upper arm',cloth), forearm=lower.build(name+' forearm',cloth), hand=glove.build(name+' hand',cloth)
  const shoulder = new T.Vector3(), elbow = new T.Vector3(), axis = new T.Vector3()
  const handle=vec(grip(s)).sub(vec(forkPivot))
  const pose = (spine:T.Group,fork:T.Group,natural:boolean) => {
    if(natural) shoulder.set(s*.234,.493,-.024)
    else shoulder.set(s*.254,.443,-.032)
    shoulder.applyQuaternion(spine.quaternion).add(spine.position)
    hand.position.copy(handle).applyQuaternion(fork.quaternion).add(fork.position)
    hand.quaternion.copy(fork.quaternion)
    elbow.copy(shoulder).lerp(hand.position,.48)
    elbow.x+=s*(natural?.092:.148)
    elbow.y-=natural?.184:.207
    elbow.z+=natural?.067:.086
    function place(mesh:T.Mesh, start:T.Vector3, end:T.Vector3) {
      axis.subVectors(end,start)
      mesh.position.copy(start)
      mesh.scale.y=axis.length()
      mesh.quaternion.setFromUnitVectors(up,axis.normalize())
    }
    place(sleeve,shoulder,elbow)
    place(forearm,elbow,hand.position)
  }
  return {sleeve,forearm,hand,pose}
}

export function createRider() {
  const root=new T.Group(), spine=new T.Group()
  root.name='Courier'
  spine.name='Spine'
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.09})
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.85})
  const gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.12})
  const light=new T.MeshBasicMaterial({vertexColors:true})
  const {chassis,fork,front,rear,hub}=motorcycle(paint,gloss,light)
  const {head,portraitReady,setChase}=portrait(cloth), pack=deliveryBag(cloth)
  const arms=[arm(-1,cloth),arm(1,cloth)]
  root.add(chassis,fork,rear)
  const trousers=legs(cloth), jacket=torso(cloth)
  chassis.add(spine,trousers)
  spine.add(jacket,head,pack)
  head.position.set(0,.956,.06)
  arms.forEach(({sleeve,forearm,hand})=>root.add(sleeve,forearm,hand))

  // Keep the rig and grip targets shared. Build alternate geometry only on demand.
  const arcade={jacket,trousers,arms}
  function meshes(outfit:ReturnType<typeof naturalOutfit>) {
    return [outfit.jacket,outfit.trousers,...outfit.arms.flatMap(a=>[a.sleeve,a.forearm,a.hand])]
  }
  const worn=meshes(arcade), originalShapes=worn.map(m=>m.geometry)
  let natural=false, alternate:T.BufferGeometry[]|undefined
  function setNatural(enabled:boolean) {
    if(natural===enabled) return
    natural=enabled
    alternate??=meshes(naturalOutfit(cloth)).map(m=>m.geometry)
    const shapes=natural?alternate:originalShapes
    worn.forEach((mesh,i)=>{mesh.geometry=shapes[i]})
    head.scale.setScalar(natural?.49:1)
    if(natural) head.position.set(0,.814,.004)
    else head.position.set(0,.956,.06)
    pack.scale.setScalar(natural?.83:1)
    if(natural) pack.position.set(0,.259,.322)
    else pack.position.set(0,.216,.362)
    for(const a of arms) a.pose(spine,fork,natural)
  }

  const panels: {colors:T.BufferAttribute,indices:number[]}[]=[]
  const original = new T.Color(0xff3015)
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh) || (obj.material!==paint && obj.material!==gloss)) return
    const colors = obj.geometry.getAttribute('color') as T.BufferAttribute
    const indices:number[]=[]
    for(let i=0;i<colors.count;i++) {
      if(colors.getX(i)>.999 && Math.abs(colors.getY(i)-original.g)<.0001 && Math.abs(colors.getZ(i)-original.b)<.0001) indices.push(i)
    }
    if(indices.length) panels.push({colors,indices})
  })
  function setPaint(hex:number) {
    const c = new T.Color(hex)
    for(const {colors,indices} of panels) {
      for(const i of indices) colors.setXYZ(i,c.r,c.g,c.b)
      colors.needsUpdate=true
    }
  }

  let last=0, spin=0
  function update(t:number,speed:number,steer:number,lift:number) {
    const dt=T.MathUtils.clamp(t-last,0,.1)
    last=t
    const fast=Math.min(1,speed/23), idle=1-fast, breathe=Math.sin(t*2.9)*idle
    spin=(spin-speed*dt/hub)%(Math.PI*2)
    rear.rotation.x=front.rotation.x=spin
    fork.rotation.y=-steer*.154
    chassis.position.y=fast*.007*Math.sin(t*21)+.023*lift
    spine.position.set(...hips)
    spine.position.y+=.009*breathe+.06*lift
    spine.rotation.set(-.364-.146*fast+.174*lift+.009*breathe,-.061*steer,-.133*steer)
    head.rotation.set(-spine.rotation.x+.012+.027*breathe+.13*lift,.555*idle+.092*idle*Math.sin(t*1.85)-steer*.27,.103*steer)
    pack.rotation.x=.165+.025*Math.sin(t*13)*fast-.17*lift
    pack.rotation.z=steer*.049
    for(const a of arms) a.pose(spine,fork,natural)
  }
  update(0,0,0,0)
  return {root,head,update,setPaint,portraitReady,setNatural,setChase}
}
