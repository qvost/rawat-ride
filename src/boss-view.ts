import * as T from 'three'
import {entryTime, exitTime, releaseTime as release, type BossFight} from './boss'
import {Parts} from './rider-geometry'
import modelURL from './assets/ka-gang.glb?url'

const {lerp,smoothstep,clamp}=T.MathUtils
const scale=2.25, height=2.85, depth=-10

function paint(draw:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')!
  c.translate(128,128)
  draw(c)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// The bright outer ring stays at the damage radius. Only the inner ring counts down.
function crosshair(c:CanvasRenderingContext2D) {
  const fill=c.createRadialGradient(0,0,0,0,0,126)
  fill.addColorStop(0,'#ff4f0099');fill.addColorStop(.68,'#f51a1869')
  fill.addColorStop(.88,'#ff160bcc');fill.addColorStop(1,'#ff160b00')
  c.fillStyle=fill;c.fillRect(-128,-128,256,256)
  c.shadowColor='#ff2200';c.shadowBlur=12;c.lineJoin='round'
  c.beginPath();c.arc(0,0,109,0,Math.PI*2)
  c.lineWidth=15;c.strokeStyle='#ec2404';c.stroke()
  c.lineWidth=5;c.strokeStyle='#fff0ad';c.stroke()
  for(let i=0;i<4;i++) {
    c.rotate(Math.PI/2)
    c.beginPath();c.moveTo(82,-20);c.lineTo(67,0);c.lineTo(82,20)
    c.lineWidth=9;c.stroke()
    c.beginPath();c.moveTo(0,0);c.lineTo(19,19);c.stroke()
  }
}

function glow(c:CanvasRenderingContext2D) {
  const fill=c.createRadialGradient(0,0,0,0,0,128)
  fill.addColorStop(0,'#fff');fill.addColorStop(.25,'#ffffffa0')
  fill.addColorStop(.65,'#ffffff25');fill.addColorStop(1,'#ffffff00')
  c.fillStyle=fill;c.fillRect(-128,-128,256,256)
}

async function loadLeader() {
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const {scene,animations}=await new GLTFLoader().loadAsync(modelURL)
  const mixer=new T.AnimationMixer(scene)
  function action(name:string) {
    const clip=T.AnimationClip.findByName(animations,name)
    if(!clip)throw Error('Missing '+name+' clip')
    return mixer.clipAction(clip).play()
  }
  const idle=action('Idle'), toss=action('Throw')
  const hand=scene.getObjectByName('Akabare')
  const pepper=scene.getObjectByName('Chilli')
  const doko=scene.getObjectByName('Doko')
  if(!hand || !pepper || !doko)throw Error('Incomplete Ka Gang model')
  // Sample the throw once before attaching the rig. Replace the preview arc with
  // the actual locked trajectory at the exact palm position and orientation.
  const pose=(throwing:boolean,time:number)=>{
    idle.enabled=!throwing;toss.enabled=throwing
    idle.time=time%idle.getClip().duration
    toss.time=Math.min(time,toss.getClip().duration)
    mixer.update(0)
    hand.visible=!throwing || time<release || time>=1.42
  }
  pose(true,release)
  const origin=hand.getWorldPosition(new T.Vector3())
  const rotation=hand.getWorldQuaternion(new T.Quaternion())
  return {scene,doko,pepper,origin,rotation,pose}
}

// A failed or very late download must never remove the throw cue.
function backupLeader() {
  const scene=new T.Group(),body=new Parts(),fruit=new Parts()
  const material=new T.MeshStandardMaterial({vertexColors:true})
  body.rod(0xb07136,[0,-.99,0],[0,0,0],.3,.58,16)
  for(let i=0;i<6;i++)body.ring(0xffc262,[0,-i*.17,0],.575-i*.047,.021,[Math.PI/2,0,0])
  for(const side of [-1,1]) {
    body.rod(0xeb2424,[.78*side,-.72,0],[.72*side,-.18,0],.12,.17)
    body.rod(0x191528,[.79*side,-.75,0],[.76*side,-.53,0],.13,.12)
    body.rod(0x282335,[.15*side,.12,.12],[.22*side,.12,.66],.14)
    body.rod(0x181523,[.22*side,.12,.66],[.23*side,-.39,.63],.11)
    body.oval(0x151120,[.23*side,-.39,.71],[.11,.09,.18])
  }
  body.rod(0x282335,[0,0,.13],[0,.68,.17],.19,.26)
  body.oval(0xbc7052,[0,.91,.21],[.2,.27,.21])
  body.oval(0xffda90,[0,1.12,.21],[.21,.12,.21])
  body.box(0x130e19,[0,.96,.4],[.39,.107,.067],.025)
  body.rod(0x282335,[-.19,.57,.2],[-.52,.74,.4],.09)
  body.oval(0xbc7052,[-.52,.74,.4],[.094,.065,.085])
  body.rod(0x282335,[.19,.57,.2],[.35,.35,.29],.093)
  body.rod(0x282335,[.35,.35,.29],[.25,.29,.61],.082)
  body.oval(0xbc7052,[.25,.29,.61],[.082,.055,.09])
  fruit.oval(0xff270d,[0,0,0],[.126,.11,.126]);fruit.rod(0x76b52a,[0,.09,0],[.04,.18,0],.02)
  const pepper=fruit.build('Chilli',material),hand=new T.Group()
  hand.add(pepper);scene.add(hand,body.build('Flying doko',material))
  const origin=new T.Vector3(-.52,.85,.4),rotation=new T.Quaternion()
  function pose(throwing:boolean,time:number) {
    hand.visible=!throwing || time<release || time>=1.42
    hand.position.copy(origin)
    if(throwing)hand.position.y+=Math.sin(Math.PI*clamp(time/release,0,1))*.27
  }
  return {scene,doko:scene,pepper,origin,rotation,pose}
}

type Leader=Awaited<ReturnType<typeof loadLeader>> | ReturnType<typeof backupLeader>

function createStage() {
  const stage=new T.Group(),ship=new T.Group()
  ship.scale.setScalar(scale)
  const map=paint(glow)
  const shadow=new T.Mesh(new T.PlaneGeometry(6.5,5).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    map,color:0x170e2f,transparent:true,depthWrite:false,
  }))
  stage.add(ship,shadow)
  const halo=(color:number)=>new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const jets=[-1,1].map(side=>{
    const jet=halo(0x32cdff)
    jet.position.set(side*.835,-.94,-.01)
    jet.material.rotation=side*.15
    return jet
  })
  const warning=new T.Mesh(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    map:paint(crosshair),transparent:true,depthWrite:false,fog:false,
  }))
  const ring=new T.RingGeometry(.925,1,48).rotateX(-Math.PI/2)
  const ember=new T.OctahedronGeometry(1)
  const matrix=new T.Object3D(),color=new T.Color()
  function strike() {
    const group=new T.Group(),shot=new T.Group(),light=halo(0xff7612)
    const target=warning.clone()
    const timer=new T.Mesh(ring,new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false}))
    const sparks=new T.InstancedMesh(ember,new T.MeshBasicMaterial(),16)
    sparks.frustumCulled=false
    sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for(let i=0;i<sparks.count;i++)sparks.setColorAt(i,color.setHex([0xffcc34,0xff4913,0xfff7bc,0xd71404][i%4]))
    group.add(target,timer,shot,light,sparks)
    timer.renderOrder=1
    function update(f:BossFight,x:number,leader:Leader,still:boolean) {
      const t=f.elapsed, age=t-f.impact, size=f.radius
      const progress=clamp((t-release)/(f.impact-release),0,1)
      target.visible=age<0
      target.position.set(x,.035,0)
      target.scale.set(size*256/109,1,5.6)
      const radius=age<0 ? .9-.62*t/f.impact : .34+age*2.4
      timer.position.set(x,.048,0)
      timer.scale.set(size*radius,1,2.38*radius)
      timer.material.opacity=age<0?.9:Math.max(0,1-age*2.5)
      timer.material.color.setHex(age<0 ? 0xffc832 : f.result==='dodge'?0x65ffbf:f.result==='shield'?0x6ceaff:0xff4a17)
      shot.visible=t>=release && age<0
      light.visible=t>=release && age<.3
      sparks.visible=!still && progress>.07 && age<.45
      if(t<release)return
      if(shot.visible) {
        const {origin}=leader
        shot.position.set(lerp(f.x+origin.x*scale,x,progress),
          lerp(height+origin.y*scale,.29,progress)+5.7*progress*(1-progress),
          lerp(depth+origin.z*scale,0,progress))
        shot.scale.setScalar(scale*(1+progress*1.05))
        shot.quaternion.copy(leader.rotation)
        if(!still){shot.rotateX(progress*6);shot.rotateZ(progress*4)}
        light.position.copy(shot.position)
        light.scale.setScalar(1.6+progress*1.55)
        light.material.opacity=.84
      } else {
        light.position.set(x,.2,0)
        light.scale.setScalar(3+age*8)
        light.material.opacity=Math.max(0,1-age/.3)
      }
      if(!sparks.visible)return
      for(let i=0;i<sparks.count;i++) {
        const a=i*2.4, d=age*(3.7+i%5)
        matrix.rotation.set(a,0,a+age*5)
        if(age<0) {
          const tail=(progress*4+i/sparks.count)%1, r=tail*.58+.22
          matrix.position.copy(shot.position)
          matrix.position.x+=Math.sin(a)*r+tail*(f.x-x)*.2
          matrix.position.y+=Math.cos(a)*r+tail*progress*1.5
          matrix.position.z-=tail*1.8
          matrix.scale.set(.042,.092,.042).multiplyScalar(1-tail)
        } else {
          matrix.position.set(x+Math.sin(a)*d,.08+age*(4.2+i%4-15*age),Math.cos(a)*d*.72)
          matrix.scale.set(.066,.19,.057).multiplyScalar(1-age/.45)
        }
        matrix.updateMatrix();sparks.setMatrixAt(i,matrix.matrix)
      }
      sparks.instanceMatrix.needsUpdate=true
    }
    return {group,shot,update}
  }

  const strikes:ReturnType<typeof strike>[]=[]
  let leader:Leader|undefined
  function mount(next:Leader) {
    ship.clear().add(next.scene)
    for(const jet of jets)next.doko.add(jet)
    for(const hit of strikes)hit.shot.clear().add(next.pepper.clone())
    leader=next
    return next
  }
  loadLeader().then(mount).catch(()=>{if(!leader)mount(backupLeader())})
  function update(fight:BossFight,still:boolean) {
    const actor=leader ?? mount(backupLeader())
    const {phase,time,elapsed,x}=fight
    const attacking=phase==='attack'
    const enter=phase==='enter'?1-smoothstep(elapsed,0,entryTime):0
    const exit=phase==='exit'?smoothstep(elapsed,0,exitTime):0
    ship.position.set(x,height+enter*3+exit*24,depth-enter*27-exit*27)
    ship.rotation.z=still?0:exit*2.1-enter*.29
    shadow.position.set(x,.028,ship.position.z)
    shadow.material.opacity=.8*(1-enter-exit)
    actor.pose(attacking,attacking ? elapsed : still?0:time)
    jets.forEach((jet,i)=>{
      jet.scale.set(.72,1.3+exit+(still?0:.21*Math.sin(time*27+i)),1)
    })
    const count=attacking?fight.targets.length:0
    while(strikes.length<count) {
      const hit=strike()
      hit.shot.add(actor.pepper.clone())
      strikes.push(hit);stage.add(hit.group)
    }
    for(let i=0;i<strikes.length;i++) {
      const hit=strikes[i]
      hit.group.visible=i<count
      if(i<count)hit.update(fight,fight.targets[i],actor,still)
    }
  }
  return {stage,update}
}

export function createBossView() {
  const root=new T.Group()
  let view:ReturnType<typeof createStage>|undefined
  function prepare() {view??=createStage()}
  function update(fight:BossFight|null,still:boolean) {
    // Detach the skeleton so Three skips its matrix updates between encounters.
    if(!fight) {
      if(root.children.length)root.clear()
      return
    }
    view??=createStage()
    if(!root.children.length)root.add(view.stage)
    view.update(fight,still)
  }
  return {root,prepare,update}
}
