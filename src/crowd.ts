import * as T from 'three'
import {Parts, type Point} from './rider-geometry'
import {districtLength,roadX,roadYaw} from './road'

const hair=0x271c2a, navy=0x162b50, gold=0xffbb29, ivory=0xfff4d5
const clothes = [
  {name:'School', shirt:0xb7e1fc, trousers:navy, skin:0xb56842, size:.77},
  {name:'Kurta', shirt:0xd72447, trousers:0x148775, skin:0xbb724f, size:.95},
  {name:'Porter', shirt:0x2d899f, trousers:0x443340, skin:0x9b5539, size:.98},
  {name:'Topi', shirt:ivory, trousers:0xb8b2a1, skin:0xb36540, size:1},
  {name:'Trekker', shirt:0xf58122, trousers:0x29456a, skin:0xd78b61, size:1.03},
  {name:'Football', shirt:0xcd2544, trousers:navy, skin:0x9b563b, size:.92},
] as const
type Outfit=typeof clothes[number]
const sides=[-1,1]

// Local origin at the hips, facing +Z. Clothes and carried goods move with the torso.
function body({name,shirt,skin}:Outfit,material:T.Material) {
  const p=new Parts()
  const oval=(color:number,at:Point,size:Point)=>p.put(new T.SphereGeometry(1,8,5).scale(...size),color,at)
  const kurta=name==='Kurta', porter=name==='Porter', topi=name==='Topi'
  const hem=kurta?-.234:topi?-.15:-.068
  p.loft(shirt,[[hem,kurta?.225:.209,kurta?.181:.161],[.12,.165,.123],[.37,.197,.14],[.48,.215,.119],[.529,.102,.075]],undefined,undefined,10)
  p.rod(skin,[0,.505,0],[0,.67,.039],.067,.079,7)
  p.loft(skin,[[.58,.05,.068,.053],[.62,.097,.095,.043],[.72,.127,.124,.023],[.81,.119,.121,.022],[.865,.042,.052,.012]],undefined,undefined,9)
  oval(hair,[0,.78,-.011],[.143,.134,.142])
  if(name!=='Trekker'&&!topi)oval(hair,[0,.826,.076],[.131,.066,.102])
  for(const s of sides){
    p.box(hair,[.052*s,.714,.136],[.026,.018,.014])
    p.box(kurta?gold:skin,[.12*s,.68,.002],[.028,kurta?.063:.049,.044])
    p.put(new T.SphereGeometry(1,7,3).scale(.081,.081,.089),shirt,[s*.194,.42,0])
  }
  p.box(skin,[0,.688,.145],[.032,.043,.039])
  if(kurta) {
    oval(hair,[0,.762,-.159],[.106,.107,.093])
    p.loft(gold,[[hem+.008,.227,.183],[hem+.045,.221,.177]],undefined,undefined,10)
    for(const s of sides) {
      p.box(0x129c84,[0,.358,s*.124],[.143,.486,.043],0,[0,0,-.666])
      p.box(gold,[.045,.335,s*.15],[.018,.438,.012],0,[0,0,-.666])
    }
    p.box(0x0c7469,[.111,.209,-.161],[.141,.672,.031],0,[.128,0,-.079])
    p.box(0xd72447,[0,.771,.147],[.023,.025,.012])
  } else if(porter) {
    // A flared doko with cane hoops, a forehead strap and flowers for the market.
    const basket:Point=[0,0,-.338]
    p.loft(0xbc7330,[[0,.139,.125],[.654,.272,.203]],basket,undefined,10)
    for(let i=0;i<=4;i++) {
      const h=i*.156,w=.144+.032*i,d=.129+.019*i
      p.loft(i%2?0x85462c:0xf2b451,[[h,w,d],[h+.034,w+.008,d+.005]],basket,undefined,10)
    }
    for(const s of sides)p.rod(ivory,[s*.113,.776,.088],[s*.193,.533,-.392],.018,.019,4)
    p.box(ivory,[0,.777,.136],[.234,.052,.025])
    for(let i=0;i<14;i++){
      const a=i*2.4,r=Math.sqrt(i/14)
      p.put(new T.IcosahedronGeometry(.105),[0xffb900,0x638936,0xff6108][i%3],[Math.cos(a)*r*.21,.798-.139*r,-.338+Math.sin(a)*r*.155])
    }
  } else if(topi) {
    p.loft(navy,[[.031,.197,.149],[.399,.206,.149],[.499,.208,.125],[.535,.104,.092]],undefined,undefined,10)
    p.box(ivory,[0,.3,.145],[.041,.429,.019])
    p.loft(0x9f253b,[[.797,.145,.172],[.902,.141,.166],[.963,.012,.146]],undefined,undefined,10)
    p.loft(0xf5bc93,[[.821,.149,.176],[.859,.148,.174]],undefined,undefined,10)
    for(let i=0;i<10;i++){
      const a=(i+.5)*Math.PI/5
      p.box(i%2?navy:gold,[Math.sin(a)*.143,.838,Math.cos(a)*.169],[.039,.04,.013],0,[0,a,.785])
    }
  } else if(name==='Football') {
    p.loft(navy,[[.459,.223,.135],[.536,.105,.083]],undefined,undefined,10)
    p.box(ivory,[-.062,.271,-.137],[.039,.193,.019])
    p.box(ivory,[.031,.271,-.137],[.111,.193,.019])
    p.box(shirt,[.031,.271,-.153],[.048,.132,.019])
    p.box(ivory,[.085,.378,.133],[.061,.065,.019])
  } else {
    const student=name==='School'
    const pack=student?0x2249aa:0x366645
    p.box(pack,[0,.283,-.212],[.322,student?.399:.54,.201])
    p.box(student?0x0987d3:0x243736,[0,.218,-.323],[.273,.194,.058])
    p.box(student?gold:ivory,[0,.272,-.354],[.23,.025,.009])
    for(const s of sides) p.box(pack,[s*.122,.365,.102],[.041,.318,.042],0,[.031,0,-s*.112])
    if(student){
      p.box(navy,[0,.367,.14],[.049,.314,.026])
      for(const s of sides) p.box(0xffffff,[s*.045,.493,.125],[.057,.104,.025],0,[0,0,s*.527])
    } else {
      p.rod(0x187d9e,[0,.778,0],[0,.93,0],.154,.111,9)
      p.box(0x116282,[0,.792,.16],[.261,.03,.157])
      p.rod(0x4a9e92,[-.215,.579,-.239],[.215,.579,-.239],.081,.081,7)
    }
  }
  return p.build(name,material)
}

// Each 18 m stretch has two paths per sidewalk, with room for a walking companion.
const span=18, maxPeople=8*4*2
const density=[.67,.24,.97,.72]
const pavement=.164

export function createCrowd() {
  const root=new T.Group()
  root.name='Pedestrians'
  const batches:T.InstancedMesh[]=[]
  function batch(mesh:T.Mesh,capacity:number) {
    const b=new T.InstancedMesh(mesh.geometry,mesh.material,capacity)
    b.name=mesh.name
    b.instanceMatrix.setUsage(T.DynamicDrawUsage)
    b.frustumCulled=false
    b.count=0
    root.add(b)
    batches.push(b)
    return b
  }
  const fabric=new T.MeshLambertMaterial({vertexColors:true})
  const torsos=clothes.map(c=>batch(body(c,fabric),maxPeople))
  const limb=batch(new T.Mesh(new T.CylinderGeometry(1,.79,1,6),new T.MeshLambertMaterial()),maxPeople*12)
  const shade=batch(new T.Mesh(new T.CircleGeometry(1,10).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x2e1f30,transparent:true,depthWrite:false,opacity:.26})),maxPeople)
  const base=new T.Matrix4(), part=new T.Matrix4(), size=new T.Vector3(), tint=new T.Color()
  function segment(x:number,y:number,z:number,dy:number,dz:number,r:number,color:number,depth=r) {
    const length=Math.hypot(dy,dz)
    // Keep a small overlap at the joint when flexing an elbow or knee.
    const h=1+.041/length
    part.set(r,0,0,x, 0,dy*h,-depth*dz/length,y+dy/2, 0,dz*h,depth*dy/length,z+dz/2, 0,0,0,1)
    limb.setMatrixAt(limb.count,part.premultiply(base))
    limb.setColorAt(limb.count++,tint.setHex(color))
  }
  function walk(index:number,offset:number,z:number,distance:number,yaw:number,scale:number,step:number,pace:number) {
    if(z>6 || z< -89)return
    const c=clothes[index], torso=torsos[index]
    const phase=step-Math.floor(step)
    const lift=Math.sin(phase*Math.PI*2)*pace
    const hip=.878-.039*(pace*pace-lift*lift)
    base.makeRotationY(roadYaw(z,distance)+yaw).scale(size.setScalar(scale))
    base.setPosition(roadX(z,distance)+offset,pavement,z)
    shade.setMatrixAt(shade.count++,part.makeScale(.26,1,.399).setPosition(0,.006,0).premultiply(base))
    const far=z< -45
    if(far) {
      // At this distance the face is a few pixels across. Reuse the existing limb batch.
      segment(0,hip-.082,0,.575,.022,.233,c.name==='Topi'?navy:c.shirt,.145)
      segment(0,hip+.487,.036,.248,0,.126,c.skin)
      segment(0,hip+.721,0,.132,0,.148,c.name==='Trekker'?0x187d9e:hair)
      if(c.name==='Porter')segment(0,hip+.054,-.284,.726,0,.276,0xd68c3b,.186)
      if(c.name==='Trekker'||c.name==='School')segment(0,hip+.08,-.216,.437,0,.184,c.name==='Trekker'?0x366645:navy,.117)
    } else {
      part.makeRotationX(c.name==='Porter'?.193:.034).setPosition(.019*lift,hip,0)
      torso.setMatrixAt(torso.count++,part.premultiply(base))
    }
    for(const side of sides) {
      // The planted foot moves back by the distance covered. The other swings over it.
      const f=(phase+(side<0?.5:0))%1, swing=Math.max(0,f*2-1)
      const ankleZ=pace*.568*(f<.5?.5-2*f:swing*swing*(3-2*swing)-.5)
      const ankleY=.078+.127*pace*Math.sin(swing*Math.PI)
      const leg=side*.085, arm=side*.211
      if(far) {
        segment(leg,ankleY-.057,ankleZ,hip-ankleY+.04,-ankleZ,.094,c.trousers)
        segment(arm,hip-.14,-ankleZ*.59,.576,ankleZ*.59,.071,c.shirt)
        continue
      }
      const rise=hip-ankleY, length2=rise*rise+ankleZ*ankleZ
      const flex=.5*Math.sqrt(Math.max(0,.822**2/length2-1))
      const kneeZ=ankleZ*.5+rise*flex, kneeY=(hip+ankleY)*.5+ankleZ*flex
      segment(leg,ankleY,ankleZ,kneeY-ankleY,kneeZ-ankleZ,.082,c.trousers)
      // End the trousers just inside long tunics rather than piercing the cloth on a high step.
      const hem=c.name==='Kurta'?.21:c.name==='Topi'?.131:.05
      segment(leg,kneeY,kneeZ,hip-hem-kneeY,-kneeZ,.091,c.trousers,.078)
      segment(leg,ankleY-.058,ankleZ+.053,.05,0,.063,0x211d29,.133)
      const wave=-side*.359*pace*Math.cos(phase*2*Math.PI)
      const shoulderZ=c.name==='Porter'?.084:.015
      const elbowY=hip+.438-.283*Math.cos(wave), elbowZ=shoulderZ+.283*Math.sin(wave)
      const handY=elbowY-.256*Math.cos(wave+.31), handZ=elbowZ+.256*Math.sin(wave+.31)
      segment(arm,elbowY,elbowZ,hip+.43-elbowY,shoulderZ-elbowZ,.071,c.shirt)
      segment(arm,handY,handZ,elbowY-handY,elbowZ-handZ,.055,c.name==='Football'||c.name==='School'?c.skin:c.shirt)
      segment(arm,handY-.086,handZ,.089,0,.048,c.skin,.062)
    }
  }
  function update(distance:number,time:number,still:boolean) {
    for(const mesh of batches)mesh.count=0
    const first=Math.floor(distance/span)-1
    for(let block=first;block<first+8;block++) {
      const district=T.MathUtils.euclideanModulo(Math.floor(block*span/districtLength),density.length)
      for(let path=0;path<4;path++) {
        const side=path<2?-1:1
        const seed=Math.imul(block*4+path+453,0x9e3779b1)>>>0
        if(seed/2**32>density[district])continue
        const index=(seed>>>12)%clothes.length
        const angle=seed%337+(still?0:time)*(.191+seed%8*.012)
        const travel=5.8*Math.sin(angle), direction=Math.cos(angle)
        const z=distance-(block+.5)*span+travel
        const yaw=-side*Math.acos(T.MathUtils.clamp(direction*4,-1,1))
        const pace=still?0:Math.min(1,Math.abs(direction)*4)
        const offset=side*(path%2?7.9:7.2)
        const scale=clothes[index].size*(.965+(seed%11)*.007)
        const stride=travel*Math.sign(direction)/1.136
        walk(index,offset,z,distance,yaw,scale,stride/scale+seed%61/61,pace)
        if(seed%7<(district===2?4:2)) {
          const friend=index<2?0:(index+2)%clothes.length
          const height=clothes[friend].size*.94
          walk(friend,offset,z+1.19,distance,yaw,height,stride/height+.24,pace)
        }
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
    }
    if(limb.instanceColor)limb.instanceColor.needsUpdate=true
  }
  return {root,update}
}
