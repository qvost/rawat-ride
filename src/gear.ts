import * as T from 'three'
import {Parts, type Point} from './rider-geometry'
import {type Ride} from './ride'

const enamel=new T.MeshLambertMaterial({vertexColors:true,emissive:0x100c09})
const brass=0xffaa0b, yellow=0xffdc32, cream=0xfff5d3, steel=0x313858
const front:Point=[0,0,0]

// The bags share the courier's clasp, handle and medical cross.
export function parcel(gold=false) {
  const p=new Parts()
  const body=gold?0xffa20a:0x087afa, trim=gold?0xe26902:0x0342b8, lid=gold?yellow:0x38ccff
  p.box(trim,[0,-.065,0],[.91,.8,.452],.09)
  p.box(body,[0,-.045,.014],[.93,.76,.458],.08)
  p.box(trim,[0,.194,0],[.937,.065,.47])
  p.box(lid,[0,.277,0],[.962,.132,.49],.044)
  for(const s of [-1,1]){
    p.box(trim,[s*.172,.412,0],[.087,.18,.116])
    p.box(steel,[s*.335,.177,.246],[.089,.18,.034])
    p.box(cream,[s*.335,.13,.262],[.057,.05,.018])
  }
  p.box(lid,[0,.5,0],[.423,.079,.119])
  p.box(cream,[0,-.094,.253],[.152,.46,.028])
  p.box(cream,[0,-.094,.253],[.46,.152,.029])
  if(gold) {
    for(const s of [-1,1])for(let i=0;i<2;i++){
      p.box(yellow,[s*(.55+i*.117),.11+i*.073,0],[.079,.27,.14],.023,[0,0,-s*.34])
    }
  }
  return p.build(gold?'Five-bag bonus':'Pharmacy order',enamel)
}

function heart(p:Parts,scale:number,at:Point) {
  const path=new T.Shape()
  path.moveTo(0,-.56)
  path.bezierCurveTo(-1.19,.36,-.38,.83,0,.39)
  path.bezierCurveTo(.38,.83,1.19,.36,0,-.56)
  const gem=new T.ExtrudeGeometry(path,{depth:.14,bevelThickness:.085,bevelSize:.064,bevelSegments:3,curveSegments:10})
  p.put(gem.translate(0,0,-.07).scale(scale,scale,scale),0xff236b,at)
  p.oval(0xffc2d8,[at[0]-.32*scale,at[1]+.335*scale,at[2]+.158*scale],[.113*scale,.054*scale,.012*scale],[0,0,.49])
}

function feather(p:Parts,side:number,at:Point,size:number,angle:number,color:number) {
  const path=new T.Shape()
  path.moveTo(0,-.072)
  path.quadraticCurveTo(.62,-.265,1,.24)
  path.quadraticCurveTo(.53,.12,0,.114)
  const plume=new T.ExtrudeGeometry(path,{depth:.076,bevelThickness:.031,bevelSize:.026,bevelSegments:1,curveSegments:6})
  p.put(plume.translate(0,0,-.038).scale(size,size,size).rotateY(side<0?Math.PI:0),color,at,[0,0,side*angle])
}
function magnet(p:Parts) {
  p.put(new T.TorusGeometry(.38,.163,10,24,Math.PI).rotateZ(Math.PI),0xc324ff,[0,-.02,0])
  for(const side of [-1,1]) {
    const x=side*.38
    p.box(0xff323c,[x,.162,0],[.324,.382,.326],.045)
    p.box(0x311760,[x,.316,0],[.331,.049,.328])
    p.box(0xdcf7ff,[x,.451,0],[.335,.231,.335],.044)
  }
}
export function powerModels() {
  const maya=new Parts(),express=new Parts(),neutral=new Parts()
  heart(maya,.91,[0,0,0])
  magnet(express)
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++) feather(neutral,s,[.24*s,.124-i*.14,0],.53-i*.07,.37-i*.21,i===0?cream:yellow)
  }
  neutral.rod(0x0c5288,[0,0,-.15],[0,0,.15],.42,.42,24)
  neutral.ring(yellow,[0,0,.15],.403,.052,front)
  for(const s of [-1,1])neutral.box(cream,[s*.148,0,.171],[.098,.45,.035])
  neutral.box(cream,[0,0,.171],[.088,.48,.036],0,[0,0,.625])
  for(const [p,tint] of [[maya,0xff71ad],[express,0xce79ff],[neutral,brass]] as const){
    p.ring(tint,[0,0,-.093],.89,.062,front)
  }
  return {maya:maya.build('Maya shield',enamel),express:express.build('Bhanja magnet',enamel),neutral:neutral.build('Neutral glide',enamel)}
}

// A single shell catches light at the outer edge while keeping the bike and gaps visible.
function shieldShell() {
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying float rim; void main(){vec4 pos=modelViewMatrix*vec4(position,1.);rim=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-pos.xyz)));gl_Position=projectionMatrix*pos;}',
    fragmentShader:'varying float rim; void main(){gl_FragColor=vec4(1.,.26+.44*rim,.65+.24*rim,.025+.84*rim*rim*rim);}',
  })
  const shell=new T.Mesh(new T.SphereGeometry(1,32,20),material)
  shell.scale.set(1.21,1.42,1.67)
  shell.position.y=1.12
  return shell
}

export function createGear() {
  const root=new T.Group(), shield=new T.Group()
  const hearts=new Parts(),magnets=new Parts()
  for(const side of [-1,1]) {
    heart(hearts,.285,[side*.636,1.26,.87])
    magnets.rod(steel,[side*.18,.83,.93],[side*.56,.87,.98],.049)
    for(const pole of [-1,1]) {
      const x=side*.615+pole*.111
      magnets.rod(0xf62b38,[x,.92,1],[x,.92,1.246],.062)
      magnets.rod(0xdfffff,[x,.92,1.246],[x,.92,1.344],.066)
    }
    magnets.put(new T.TorusGeometry(.111,.063,8,12,Math.PI).rotateX(-Math.PI/2),0xbf25ff,[side*.615,.92,1])
  }
  const magnetRig=magnets.build('Twin magnets',enamel)
  shield.add(shieldShell(),hearts.build('Maya',enamel))
  root.add(shield,magnetRig)
  const wings=[-1,1].map(side=>{
    const parts=new Parts()
    parts.rod(steel,[side*.07,0,-.12],[side*.07,0,.33],.118)
    parts.rod(brass,[side*.07,0,.31],[side*.07,0,.37],.101)
    for(let i=0;i<5;i++) {
      feather(parts,side,[side*.06,.07-.047*i,-.15+i*.163],1.55-i*.197,.19-.134*i,[brass,cream,0xffdf60,yellow,brass][i])
    }
    const wing=parts.build('Glider',enamel)
    wing.position.set(side*.26,1.02,.25)
    root.add(wing)
    return {wing,side}
  })
  function update(r:Ride,menu:boolean,still:boolean) {
    root.visible=!menu && (r.shield || !!r.glide || !!r.express)
    if(!root.visible)return
    shield.visible=r.shield
    magnetRig.visible=r.express>0 && !r.kakroPower
    for(const {wing,side} of wings){
      wing.visible=r.glide>0
      const span=Math.min(1,r.lift/1.9)
      wing.rotation.set(-.23,side*(span-1)*1.23,side*(still?0:.075*Math.sin(r.time*5)),'YXZ')
      wing.scale.setScalar(.32+.68*span)
    }
  }
  return {root,update}
}
