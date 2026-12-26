import * as T from 'three'
import {Parts, surface, type Point} from './rider-geometry'
import {createCity} from './city'
import {roadHalf,curvature,circuit} from './road'

function paintRoad() {
  const c=document.createElement('canvas');c.width=1024;c.height=2048
  const ctx=c.getContext('2d')!
  let seed=1207
  const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const grad=ctx.createLinearGradient(0,0,c.width,0)
  for (const [u,tone] of [[0,'#35343a'],[.04,'#746d69'],[.14,'#73757b'],[.5,'#858589'],[.87,'#747478'],[.96,'#756c64'],[1,'#343339']] as const) grad.addColorStop(u,tone)
  ctx.fillStyle=grad;ctx.fillRect(0,0,1024,2048)

  // Blend coarse patches of aggregate at several scales. Overlap the first
  // and last row of every layer to keep the 22 m tile continuous in motion.
  const stone=document.createElement('canvas')
  for (const n of [9,32,95,384]) {
    stone.width=n;stone.height=2*n+1
    const g=stone.getContext('2d')!, layer=g.createImageData(n,n*2+1)
    for (let i=0;i<n*n*8;i+=4) {
      const v=random()*255
      layer.data[i]=layer.data[i+1]=layer.data[i+2]=v
      layer.data[i+3]=255
    }
    layer.data.copyWithin(n*n*8,0,n*4)
    g.putImageData(layer,0,0)
    ctx.globalAlpha=n===384?.084:.062
    ctx.drawImage(stone,0,-512/n,1024,2048+1024/n)
  }
  ctx.globalAlpha=1
  // Paired tyre paths, with lighter grit between the wheels.
  for(const center of [265,759]) for(const dx of [-72,72]) {
    const x=center+dx
    const wear=ctx.createLinearGradient(x-43,0,x+43,0)
    wear.addColorStop(0,'#1c192200');wear.addColorStop(.5,'#26233238');wear.addColorStop(1,'#17192700')
    ctx.fillStyle=wear;ctx.fillRect(x-43,0,86,2048)
  }
  for(let j=0;j<22;j++) {
    let x=random()*1024, y=random()*1650+42
    const dx=(random()-.5)*13
    ctx.beginPath();ctx.moveTo(x,y)
    for(let i=0;i<23;i++) {
      x+=dx+random()*17-8;y+=random()*11+2
      ctx.lineTo(x,y)
      if(random()<.12) {ctx.lineTo(x-dx*4+random()*31-15,y+13);ctx.moveTo(x,y)}
    }
    ctx.strokeStyle='#332d321e';ctx.lineWidth=5;ctx.stroke()
    ctx.strokeStyle='#241b266e';ctx.lineWidth=.75+random();ctx.stroke()
  }
  for (const x of [31,512,993]) {
    const edge=x<100||x>900
    const paint=edge?'#fcf6df':'#ffd255'
    const length=edge?2048:305
    for(let j=0;j<(edge?1:3);j++) {
      const y=j*2048/3
      ctx.fillStyle=paint;ctx.globalAlpha=.87
      ctx.fillRect(x-7,y,14,length)
      for(let k=0;k<length*.64;k++) {
        ctx.fillStyle=random()<.64?'#413c37':'#fff6dc';ctx.globalAlpha=random()*.49
        ctx.fillRect(x-8+random()*14,y+random()*length,.7+random()*3,random()*6)
      }
    }
  }
  ctx.globalAlpha=1
  const pixels=ctx.getImageData(0,0,1024,2048)
  for(let i=0;i<pixels.data.length;i+=4) {
    const noise=(random()-.5)*39
    for(let j=0;j<3;j++)pixels.data[i+j]+=noise
  }
  ctx.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.repeat.y=8;map.anisotropy=8
  return map
}

function roadside() {
  const m=new Parts()
  for (const side of [-1,1]) {
    m.box(0xe4c094,[8.6*side,.065,0],[4.8,.18,24])
    for(let j=0;j<20;j++) m.box(j%2?0x373951:0xfff6d9,[6.32*side,.093,1.2*j-11.4],[.26,.17,1.192])
    for (const z of [-8.4,3.6]) {
      m.box(0x272634,[6.04*side,.006,z],[.32,.012,.72])
      for (let i=0;i<8;i++) m.box(0x5e5c5b,[6.04*side,.014,z+i*.094-.33],[.29,.009,.039])
    }
    for (let cable=0;cable<3;cable++) {
      function wire(i:number):Point {
        return [6.8*side+Math.sin(i*.46)*.051*cable,7.62-.3*cable-(.76+cable*.16)*Math.sin(i*Math.PI/12),i*2-12]
      }
      for (let i=0;i<12;i++) m.rod(0x191c31,wire(i),wire(i+1),.016,.016,4)
    }
  }
  return m.build('Curbs',new T.MeshLambertMaterial({vertexColors:true}))
}

function crossing() {
  const m=new Parts(), paint=0xe0dccc
  for(let stripe=-6;stripe<=6;stripe++)m.box(paint,[.84*stripe,.003,0],[.44,.004,2.96])
  for(const side of [-1,1]) {
    const x=side*3.06
    m.box(paint,[x,.003,-side*3.1],[5.24,.004,.29])
    m.box(paint,[x,.003,-side*9.3],[.32,.004,3.1])
    for(const s of [-1,1]) {
      m.box(paint,[x+s*.39,.003,-side*8.22],[.3,.004,1.76],0,[0,-s*side*.48,0])
    }
  }
  return m.build('Zebra crossing',new T.MeshLambertMaterial({vertexColors:true}))
}

function streamer() {
  const m=new Parts()
  const palette=[0x105ec0,0xfffbea,0xe92c31,0x009d60,0xffbe05]
  const cord=(f:number):Point=>[-6.8+13.6*f,7.5-1.6*Math.sin(f*Math.PI),-Math.sin(f*Math.PI)*.48]
  for (const x of [-6.8,6.8]) m.rod(0x53505a,[x,5.16,0],[x,7.61,0],.064,.042,6)
  for(let i=0;i<25;i++) {
    const a=cord(i/25), b=cord((i+1)/25)
    m.rod(0x272237,a,b,.014,.014,4)
    const tilt=.15+.12*Math.sin(i*4.8)
    const cloth=surface(5,3,(u,v)=>{
      const [x,y,z]=cord((i+.03+u*.94)/25)
      const fold=Math.sin(i*2.76+u*7.3+v)
      const drop=1-v
      return [x+.04*drop,y-drop*(.59+.024*fold-tilt*.22),z+drop*(tilt+.045*fold)]
    })
    m.put(cloth,palette[i%5])
  }
  return m.build('Prayer flags',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x160f14}))
}

export function createStreet(dusk:{value:number}) {
  const root=new T.Group()
  const city=createCity();root.add(city.root)
  const map=paintRoad()
  const asphalt=new T.Mesh(new T.PlaneGeometry(2*roadHalf+.02,176,1,160).rotateX(-Math.PI/2),new T.MeshPhongMaterial({map,specular:0x333536,shininess:12}))
  asphalt.position.set(0,0,-70);root.add(asphalt)
  const pave=roadside(), lines=streamer()
  const walk=Array.from({length:8},()=>pave.clone())
  const flags=Array.from({length:4},()=>lines.clone())
  const stripes=crossing()
  root.add(...walk,...flags,stripes)
  const bend={value:0}
  const materials=new Set<T.Material>()
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    obj.castShadow=obj!==asphalt && obj!==stripes;obj.receiveShadow=true
    const mat:T.Material=obj.material
    if(materials.has(mat))return
    materials.add(mat)
    mat.onBeforeCompile=shader=>{
      // Fade at the edge of the sun's small shadow map so a moving block
      // doesn't leave a sharp diagonal cut across the road.
      shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',
        T.ShaderChunk.shadowmap_pars_fragment.replace('shadowCoord.z += shadowBias;',
          `shadowCoord.z += shadowBias;
           vec2 margin=min(shadowCoord.xy,1.-shadowCoord.xy);
           shadowIntensity*=smoothstep(0.,.19,min(margin.x,margin.y));`))
      if(mat instanceof T.MeshLambertMaterial && mat.map && mat.map!==map) {
        shader.uniforms.dusk=dusk
        // The city atlas carries illumination in its otherwise unused alpha.
        shader.fragmentShader='uniform float dusk;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           totalEmissiveRadiance+=diffuseColor.rgb*(1.-diffuseColor.a)*(.47+.49*dusk);
           if(vMapUv.y<.0625 && vMapUv.x>.9375) totalEmissiveRadiance+=diffuseColor.rgb;
           if(vMapUv.y>.375 && vMapUv.y<.5 && vMapUv.x<.5){
             float glass = smoothstep(.024,.084,diffuseColor.b-diffuseColor.r);
             totalEmissiveRadiance+=vec3(1.,.41,.095)*glass*dusk*(.18+diffuseColor.b*1.65);
           }`)
      }
      shader.uniforms.bend=bend
      shader.vertexShader='uniform float bend;\n'+shader.vertexShader.replace('#include <project_vertex>',
        `vec4 wp = modelMatrix * vec4(transformed, 1.0);
         float s=max(0.0, -wp.z-4.);
         wp.x+=bend*s*s;
         vec4 mvPosition=viewMatrix*wp;
         gl_Position=projectionMatrix*mvPosition;`)
    }
  })
  function update(distance:number,menu:boolean) {
    const d=menu?0:distance
    bend.value=menu?0:curvature(d)
    city.update(d)
    map.offset.y=(d%22)/22
    walk.forEach((v,i)=>v.position.z=T.MathUtils.euclideanModulo(d-24-i*24+162,192)-162)
    stripes.position.z=T.MathUtils.euclideanModulo(d-24+160,192)-160
    const crossingAt=T.MathUtils.euclideanModulo(d-stripes.position.z,circuit)
    stripes.visible=!menu && (crossingAt<576 || crossingAt>1152)
    // Clear the high chase camera during a glide and leave the cable bridge open.
    flags.forEach((v,i)=>{
      v.position.set(0,menu?-.57:2.55,T.MathUtils.euclideanModulo(d-12-i*48+162,192)-162)
      const at=T.MathUtils.euclideanModulo(d-v.position.z,circuit)
      v.visible=at<696 || at>792
    })
  }
  return {root,update,bend}
}
