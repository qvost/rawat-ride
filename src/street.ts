import * as T from 'three'
import {Parts, type Point} from './rider-geometry'
import {createCity} from './city'

function paintRoad() {
  const c=document.createElement('canvas');c.width=1024;c.height=2048
  const ctx=c.getContext('2d')!
  const grad=ctx.createLinearGradient(0,0,c.width,0)
  grad.addColorStop(0,'#57576a');grad.addColorStop(.08,'#888797');grad.addColorStop(.5,'#918f9c');grad.addColorStop(.92,'#888797');grad.addColorStop(1,'#545569')
  ctx.fillStyle=grad;ctx.fillRect(0,0,1024,2048)
  ctx.fillStyle='#322a4b12'
  for(let i=0;i<6;i++) ctx.fillRect(94+167*i,0,23,2048)
  ctx.fillStyle='#fff7d6'
  for (const x of [348,676]) for(let i=0;i<3;i++) ctx.fillRect(x-7,i*2048/3,14,305)
  ctx.fillStyle='#ffd471'
  for (const x of [35,989]) ctx.fillRect(x-7,0,14,2048)
  const data=ctx.getImageData(0,0,1024,2048)
  let seed=1207
  for(let i=0;i<data.data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=(seed/4294967296-.5)*19
    for(let j=0;j<3;j++)data.data[i+j]+=noise
  }
  ctx.putImageData(data,0,0)
  for(let i=0;i<3400;i++) {
    ctx.fillStyle=i%2?'#ffffff15':'#190c2312'
    ctx.fillRect(Math.random()*1024,Math.random()*2048,Math.random()*4+1,Math.random()*9+1)
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.repeat.y=8;map.anisotropy=8
  return map
}

function roadside() {
  const m=new Parts()
  for (const side of [-1,1]) {
    m.box(0xe4c094,[7.8*side,.065,0],[4.8,.18,24])
    for(let j=0;j<20;j++) m.box(j%2?0x373951:0xfff6d9,[5.52*side,.093,1.2*j-11.4],[.26,.17,1.192])
    for(let j=0;j<12;j++) m.box(0xba927d,[6.85*side,.156,j*2-11],[2.4,.003,.016])
    for (let cable=0;cable<3;cable++) {
      function wire(i:number):Point {
        return [6*side+Math.sin(i*.46)*.051*cable,7.62-.3*cable-(.76+cable*.16)*Math.sin(i*Math.PI/12),i*2-12]
      }
      for (let i=0;i<12;i++) m.rod(0x191c31,wire(i),wire(i+1),.016,.016,4)
    }
  }
  return m.build('Curbs',new T.MeshLambertMaterial({vertexColors:true}))
}

function streamer() {
  const m=new Parts()
  const palette=[0x105ec0,0xfffbea,0xe92c31,0x009d60,0xffbe05]
  const cord=(f:number):Point=>[-6+12*f,7.5-1.6*Math.sin(f*Math.PI),-.1-Math.sin(f*Math.PI)*.48]
  for(let i=0;i<25;i++) {
    const a=cord(i/25), b=cord((i+1)/25)
    m.rod(0x272237,a,b,.014,.014,4)
    const tilt=Math.sin(i*4.8)*.25-.3
    const r:Point=[tilt,Math.sin(i*3)*.16,Math.atan2(b[1]-a[1],.48)]
    const p:Point=[a[0]+.24+.3*r[2],(a[1]+b[1])/2-.29,a[2]-.3*tilt]
    m.box(palette[i%5],p,[.452,.62,.015],0,r)
  }
  return m.build('Prayer flags',new T.MeshLambertMaterial({vertexColors:true,emissive:0x160f14}))
}

export function createStreet(dusk:{value:number}) {
  const root=new T.Group()
  const city=createCity();root.add(city.root)
  const map=paintRoad()
  const asphalt=new T.Mesh(new T.PlaneGeometry(10.82,176,1,160).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map}))
  asphalt.position.set(0,0,-70);root.add(asphalt)
  const pave=roadside(), lines=streamer()
  const walk=Array.from({length:8},()=>pave.clone())
  const flags=Array.from({length:4},()=>lines.clone())
  root.add(...walk,...flags)
  const bend={value:0}
  const materials=new Set<T.Material>()
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    obj.castShadow=obj!==asphalt;obj.receiveShadow=true
    const mat:T.Material=obj.material
    if(materials.has(mat))return
    materials.add(mat)
    mat.onBeforeCompile=shader=>{
      if(mat instanceof T.MeshLambertMaterial && mat.map && mat.map!==map) {
        shader.uniforms.dusk=dusk
        // Only the panes on the third row of the storefront atlas catch the light.
        shader.fragmentShader='uniform float dusk;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           if(vMapUv.y>.375 && vMapUv.y<.5){
             float glass = smoothstep(.024,.084,diffuseColor.b-diffuseColor.r);
             totalEmissiveRadiance+=vec3(1.,.43,.08)*glass*dusk*.94;
           }`)
      }
      shader.uniforms.bend=bend
      shader.vertexShader='uniform float bend;\n'+shader.vertexShader.replace('#include <project_vertex>',
        `vec4 wp = modelMatrix * vec4(transformed, 1.0);
         float s=max(0.0, -wp.z-5.);
         wp.x+=bend*s*s;
         vec4 mvPosition=viewMatrix*wp;
         gl_Position=projectionMatrix*mvPosition;`)
    }
  })
  function update(distance:number,menu:boolean) {
    const d=menu?0:distance
    bend.value=menu?0:.00245*Math.sin(d*.009)+.0014*Math.sin(.014*d)
    city.update(d)
    map.offset.y=(d%22)/22
    walk.forEach((v,i)=>v.position.z=T.MathUtils.euclideanModulo(d-20-i*24+162,192)-162)
    flags.forEach((v,i)=>v.position.z=T.MathUtils.euclideanModulo(d-(menu?10:8)-i*48+162,192)-162)
  }
  return {root,update,bend}
}
