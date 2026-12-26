import * as T from 'three'
import {exitTime} from './boss'
import {createBossView} from './boss-view'
import {createRider} from './rider'
import {daylight} from './daylight'
import {createStreet} from './street'
import {objects,shadowMap} from './pickups'
import {clamp,jumpSeconds,type Ride,type EventName,type Item} from './ride'
import {createGear} from './gear'
import {createCrowd} from './crowd'
import {createEffects} from './effects'

export function createWorld(canvas:HTMLCanvasElement) {
  const scene=new T.Scene()
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  const camera=new T.PerspectiveCamera(45,1,.11,175)
  const rider=createRider(), boss=createBossView()
  scene.add(boss.root)
  const fog=scene.fog=new T.FogExp2(0xfff4d9,.021)
  const shadowTex=shadowMap(), models=objects(shadowTex)
  const effects=createEffects(), crowd=createCrowd()
  const gear=createGear()
  rider.root.add(effects.rockets,gear.root)
  scene.add(effects.root,crowd.root)
  const shadow=new T.Mesh(new T.PlaneGeometry(1.52,3.36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}))
  // Flip around the combined center of mass, not the contact patch.
  const bike=new T.Group()
  bike.add(rider.root)
  rider.root.position.y=-1.04
  const sun=new T.DirectionalLight(0xffecd2,2.17)
  sun.position.set(-9,15,8);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:15,bottom:-14,near:.5,far:60})
  sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00018;sun.shadow.normalBias=.018;sun.shadow.radius=2.2
  const rim=new T.DirectionalLight(0x9cdeff,1.01);rim.position.set(4,7,-10)
  const light=daylight(scene,sun,fog), street=createStreet(light.dusk)
  scene.add(street.root,models.root,bike,shadow,sun,sun.target,rim)
  let aspect=1, small=false,follow=0, look=0,boost=0,prev=-1,wasMenu=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const menuAim=new T.Vector3(),portraitAim=new T.Vector3()
  let homeCenter=.55,homeSpace=.43
  function fitHome(top:number,bottom:number) {
    homeCenter=(top+bottom)/(2*canvas.clientHeight)
    homeSpace=Math.max(.2,(bottom-top)/canvas.clientHeight)
  }
  let pixelBudget=2400000, frames=0, elapsed=0
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight
    aspect=camera.aspect=w/h;small=aspect<=.92
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(pixelBudget/(w*h))))
    renderer.setSize(w,h,false)
    frames=elapsed=0
    prev=-1
  }
  resize()
  window.addEventListener('resize',resize)
  function event(name:EventName,r:Ride,item?:Item) {
    if(name==='incoming')boss.prepare()
    if (reduced.matches) return
    effects.event(name==='defeated'?'delivery':name,r,item)
    if(name==='smash' && item) models.launch(item,r)
  }
  function render(r:Ride,menu:boolean,time:number,turn=0,garageTop?:number,natural=false,zoom=0) {
    const still=reduced.matches
    const dt=clamp(time-prev,0,.075)
    const snap=prev<0 || wasMenu!==menu
    if(snap)rider.setChase(!menu)
    if(menu || snap || time-prev>=.5) frames=elapsed=0
    else {
      elapsed+=dt
      if(++frames>=72) {
        // Keep every hazard and guide visible. Reduce shadows before pixel density.
        // Leave headroom for phones and low-power modes capped at 30 Hz.
        if(elapsed/frames>.038) {
          if(renderer.shadowMap.enabled) renderer.shadowMap.enabled=false
          else if(pixelBudget>420000 && canvas.width*canvas.height>420000) {
            pixelBudget=Math.max(420000,Math.min(pixelBudget,canvas.width*canvas.height)*.68)
            resize()
          }
        }
        frames=elapsed=0
      }
    }
    prev=time;wasMenu=menu
    const t=still?0:time
    street.update(r.meters,menu)
    light.update(r.meters,menu,aspect)
    crowd.root.visible=models.root.visible=!menu
    effects.root.visible=!menu&&!still
    boss.update(menu?null:r.boss,still)
    gear.update(r,menu,still)
    effects.rockets.visible=!menu&&r.kakroPower
    camera.zoom=1
    if(camera.view?.enabled)camera.clearViewOffset()
    if(menu) {
      const sway=.018*Math.sin(t*.59)
      const short=canvas.clientHeight<=740
      const minHeight=garageTop===undefined?(natural?2.25:2.55)/homeSpace:0
      const height=small?Math.max(short?6.45:5.63,2.78/aspect,minHeight):Math.max(natural?3.1:3.26,4.18/aspect)
      const z=height/.81
      camera.fov=44.1
      const x=small?0:Math.min(aspect,2)*height*.217
      camera.position.set(0,small?1.8:1.37,z)
      // Center the turntable between the toolbar and the measured top of the paint picker.
      const center=natural?1.02:1.12
      const aim=garageTop!==undefined
        ? center+height*((garageTop+65)/(canvas.clientHeight*2)-.5)
        : center+height*(homeCenter-.5)-(natural?.09:0)
      menuAim.set(.06+sway,small?aim:center,0)
      bike.position.set(x,1.04,0)
      bike.rotation.set(0,Math.PI-(small?.8:1.065)+turn+sway,.015,'YXZ')
      rider.update(t,0,.14,0)
      if(zoom && garageTop!==undefined){
        const w=canvas.clientWidth,h=canvas.clientHeight
        const available=small?Math.max(.35,(garageTop-65)/h):1
        const closeHeight=small?Math.max((natural?.84:1.27)/aspect,(natural?1:1.42)/available):natural?1.28:1.8
        rider.head.getWorldPosition(portraitAim)
        portraitAim.y-=natural?.157:.198
        menuAim.lerp(portraitAim,zoom)
        camera.position.x=portraitAim.x*zoom
        camera.position.y=T.MathUtils.lerp(camera.position.y,portraitAim.y+.17,zoom)
        camera.zoom=T.MathUtils.lerp(1,height/closeHeight,zoom)
        camera.setViewOffset(w,h,small?0:-w*.22*zoom,small?(h-65-garageTop)*.5*zoom:0,w,h)
      }
      camera.lookAt(menuAim)
      follow=0;look=0;boost=0
    } else {
      const target=r.steer
      follow+= (r.x-follow)*(snap?1:1-Math.exp(-dt*8))
      look+= (r.x-look)*(snap?1:1-Math.exp(-dt*14))
      boost+=((r.boost>0?1:0)-boost)*(snap?1:1-Math.exp(-dt*6))
      const shake=still?0:Math.max(0,r.safety-1.43)*.24
      const narrow=clamp((1.05-aspect)/.62,0,1)
      // Look farther up the road while the doko crosses in front of the rider.
      const f=r.boss
      const focus=f?T.MathUtils.smoothstep(f.phase==='exit'?exitTime-f.elapsed:f.time,0,1.3):0
      const z=6.55+2.75*narrow+focus*(.4+1.95*narrow)
      camera.fov=57+10*narrow+(still?0:boost*9)
      camera.position.set((r.x*.82+follow*.18)*(.91+.05*narrow)+shake*Math.sin(t*76),4.38+narrow*.55+r.y*.22+r.lift*.56+shake*Math.cos(t*57),z)
      const aim=look*(.55+.22*narrow)+street.bend.value*105
      if(focus){
        camera.position.x=T.MathUtils.lerp(camera.position.x,r.x*.98,focus)
        camera.position.y+=focus*(.52+.34*narrow)
      }
      camera.lookAt(T.MathUtils.lerp(aim,r.x*(.04+.24*narrow),focus),1.2+r.y*.13+r.lift*.17,-6.5-3.5*focus)
      if(!still) camera.rotateZ(target*.029)
      const u=r.jumpTime/jumpSeconds
      const pitch=r.lift>.01?.09:(u-.5)*.69*Math.min(1,r.y*2)
      const roll=still ? 0 : r.flip*r.flip*(3-2*r.flip)*Math.PI*2
      bike.position.set(r.x,1.04+r.y,0)
      bike.rotation.set(pitch+roll+boost*.052,-target*.18,-target*.38,'YZX')
      rider.update(r.time,r.speed,target,Math.min(1,r.y/2.2))
      models.update(r,still,camera.position)
      crowd.update(r.meters,r.time,still)
      if (!still) effects.update(r,bike.quaternion)
    }
    camera.updateProjectionMatrix()
    shadow.position.set(bike.position.x,.016,bike.position.z)
    shadow.rotation.y=bike.rotation.y
    shadow.material.opacity=Math.max(.21,.98-.25*(bike.position.y-1.04))
    renderer.render(scene,camera)
  }
  return {render,rider,fitHome,portraitReady:rider.portraitReady,event,reset(){prev=-1;effects.reset();models.reset()}}
}
