import * as T from 'three'
import {Parts, surface, type Point} from './rider-geometry'

const steel=0x46506a, dark=0x1c2033, chrome=0xc9d9df, orange=0xff6305, gold=0xffc513
const nozzleX=.786, nozzleY=.89, nozzleZ=1.381
const tail:Point=[0,0,0]

export function nozzle(side:number, kakro:boolean, dest:T.Vector3) {
  return kakro ? dest.set(side*nozzleX,nozzleY,nozzleZ) : dest.set(side*.317,.505,1.058)
}

export function createRockets() {
  const group=new T.Group()
  group.name='Kakro rockets'
  group.visible=false
  const shell=new Parts(), flame=new Parts()
  const rind=new T.Color(0x279427), sunlit=new T.Color(0x99f438)
  for (const side of [-1,1]) {
    const x=side*nozzleX, y=nozzleY
    const axis=(z:number):Point=>[x,y,z]
    // The skin bends up at the stem and has shallow ribs along the cucumber.
    const skin=(u:number,v:number):Point=>{
      const a=u*2*Math.PI
      const r=.277*Math.pow(Math.max(0,Math.sin(v*Math.PI)),.21)*(.985+.032*Math.sin(10*a+v))
      return [x+Math.sin(a)*r, y+.186*(1-v)**3-Math.cos(a)*r, -.88+2.096*v]
    }
    shell.put(surface(40,34,skin,true,(u,v)=>{
      const a=u*2*Math.PI
      return rind.clone().lerp(sunlit,.35+.15*Math.sin(a*10+v)+.07*Math.sin(a*4-v*10)-.15*Math.cos(a))
    }),0xffffff)
    for(let i=0;i<57;i++) {
      const u=(i*.61803)%1,v=.08+(i*.0927)% .81
      const bump=i%4===0 ? .032 : .023
      shell.put(new T.IcosahedronGeometry(bump,0).scale(1,1,1.43),i%3 ? 0x2f8d1b : 0xb7f53f,skin(u,v))
    }
    shell.rod(0x37771a,[x,y+.14,-.835],[x,y+.22,-1.012],.073,.054)
    shell.rod(0x739728,[x,y+.22,-1.012],[x+side*.051,y+.293,-1.089],.054,.039)
    // Two hubs connect to the frame below the rider's knees and behind the seat.
    for (const z of [-.18,.63]) {
      const cy=y+(z<0 ? .057 : .005)
      shell.rod(steel,[side*.15,.76,z],[x,cy,z],.078)
      shell.rod(dark,[x,cy,z-.057],[x,cy,z+.057],.295,.295,24)
      shell.rod(gold,[x,cy,z-.038],[x,cy,z+.038],.301,.301,24)
      shell.box(orange,[x,cy+.301,z],[.119,.048,.146],.018)
      shell.rod(chrome,[x,cy+.32,z],[x,cy+.339,z],.028,.028,6)
    }
    // Swept fins on the outside and top read clearly in the chase camera.
    for (const angle of [0,-side*Math.PI*.54,-side*Math.PI*.88]) {
      const fin=(d:number,z:number):Point=>[x-Math.sin(angle)*d,y+Math.cos(angle)*d,z]
      const finShape=new T.Shape()
      finShape.moveTo(.14,.65)
      finShape.lineTo(.168,1.074)
      finShape.lineTo(.477,1.242)
      finShape.lineTo(.484,1.095)
      finShape.lineTo(.311,.805)
      finShape.closePath()
      const finGeom=new T.ExtrudeGeometry(finShape,{depth:.048,bevelThickness:.009,bevelSize:.009,bevelSegments:1})
      finGeom.translate(0,0,-.024).rotateX(Math.PI/2).rotateZ(Math.PI/2)
      shell.put(finGeom,orange,[x,y,0],[0,0,angle])
      shell.rod(gold,fin(.484,1.095),fin(.477,1.242),.038,.031,6)
    }
    shell.rod(dark,axis(1.045),axis(1.174),.224,.21,24)
    shell.ring(gold,axis(1.08),.222,.036,tail)
    shell.rod(steel,axis(1.168),axis(1.34),.155,.243,24)
    shell.ring(chrome,axis(1.329),.225,.024,tail)
    shell.rod(dark,axis(1.334),axis(1.355),.213,.209,24)
    flame.ring(0xffb81e,axis(1.355),.166,.021,tail)
    flame.rod(0x91ff13,axis(1.355),axis(nozzleZ),.145,.129,24)
    flame.rod(0xffffc4,axis(nozzleZ),axis(nozzleZ+.068),.094,.06,16)
  }
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.06})
  const ports=flame.build('Ignition',new T.MeshBasicMaterial({vertexColors:true}))
  ports.castShadow=ports.receiveShadow=false
  group.add(shell.build('Twin boosters',metal),ports)
  return group
}
