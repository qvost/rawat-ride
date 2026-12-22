import * as T from 'three'
import { Parts, type Point, surface, vec } from './rider-geometry'
import faceUrl from './face.jpg'

// Stations in the portrait's pixel space, chin to crown. Width, nose-side
// plane, and rear skull are interpolated independently around the ear axis.
const sections = [
  [375,0,102,-100],[371,34,131,-78],[359,67,141,-49],[343,88,143,3],
  [320,103,142,59],[293,110,150,96],[261,114,148,127],[230,117,146,142],
  [193,116,144,151],[162,118,149,151],[124,116,144,145],[94,108,127,133],
  [65,84,99,102],[45,53,63,64],[36,0,0,0]
] as const
const unit=.00199
const px=(x:number,y:number,z:number):Point=>[x*unit,(201-y)*unit,z*unit]
const sq=(x:number)=>x*x
const gauss=(x:number,y:number)=>Math.exp(-sq(x)-sq(y))
function profile(y:number) {
  let i=0
  while(i<sections.length-2 && y<sections[i+1][0])i++
  const a=sections[i], b=sections[i+1], t=(y-a[0])/(b[0]-a[0])
  return [1,2,3].map(j=>T.MathUtils.lerp(a[j],b[j],t))
}
function face() {
  const uv:number[]=[]
  const columns=112, rows=90
  const profiles=Array.from({length:rows+1},(_,i)=>profile(375-i/rows*339))
  const g=surface(columns,rows,(u,v)=>{
    const y=375-v*339, a=(.5-u)*Math.PI*2, c=Math.cos(a)
    const [width,front,back]=profiles[Math.round(v*rows)]
    const x=Math.sin(a)*width, dx=Math.abs(x)
    const mapX=c>=0 ? 130-x : x<0?259:0
    uv.push(mapX/260,c<-.9 ? .998 : 1-y/382)
    const jawOffset=Math.min(0,back)
    if(c<=0)return px(x*1.054,y,-(back*c-jawOffset*(1+c))*.927)
    const bump=(cx:number,cy:number,w:number,h:number)=>gauss((dx-cx)/w,(y-cy)/h)
    const nose=18*bump(0,223,18,45)+23*bump(0,249,22,17)+11*bump(20,253,12,10)-4*bump(17,262,8,6)
    const lips=9*bump(12,291,30,8)+10*bump(0,310,30,8)-4*bump(0,301,42,3)-6*bump(0,326,32,9)
    const cheeks=12*bump(67,237,39,26)+10*bump(0,347,35,17)+8*bump(0,282,62,33)
    const eyes=8*bump(51,165,42,14)-16*bump(51,193,39,24)+8*bump(52,198,21,10)
    const depth=(front+jawOffset)*Math.pow(c,.712)-jawOffset+(eyes+nose+lips+cheeks)*Math.min(1,2*c)
    return px(x*1.054,y,-depth*.927)
  })
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  // The chase camera sees the back of the head. Sample every other row and
  // column while sharing the portrait's vertices, normals and texture.
  const chase=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(g.attributes))chase.setAttribute(name,attr)
  const indices:number[]=[], step=2*(columns+1)
  for(let row=0;row<rows;row+=2)for(let col=0;col<columns;col+=2){
    const a=row*(columns+1)+col, b=a+2
    indices.push(a,b,a+step,b,b+step,a+step)
  }
  chase.setIndex(indices)
  const map = new T.Texture()
  const ready=new T.ImageLoader().loadAsync(faceUrl).then(image=>{
    map.image=image
    map.needsUpdate=true
  })
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshStandardMaterial({map,roughness:.94,emissiveMap:map,emissive:0x585858,side:T.FrontSide})
  const mesh=new T.Mesh(g,mat)
  mesh.castShadow=true
  mesh.name='Portrait'
  function setChase(enabled:boolean){mesh.geometry=enabled?chase:g}
  return {mesh,ready,setChase}
}

export function portrait(cloth:T.Material) {
  const group=new T.Group(), p=new Parts()
  group.name='Sangam Rawat'
  const {mesh,ready,setChase}=face()
  group.add(mesh)
  for (const s of [-1,1]) {
    p.oval(0xc17d59,px(s*121,225,-1),px(20,165,23),[.23,0,s*.13])
    p.oval(0x9d493e,px(s*135,225,-6),px(8,178,16),[.19,0,0])
    p.oval(0xd68c66,px(s*133,236,-17),px(9,186,8))
  }
  const scalp= (a:number,v:number,offset=0):Point => {
    const c=Math.cos(a), edge= c>0 ? 195-108*Math.pow(c,.55) : 195-113*c
    const angle=T.MathUtils.lerp(Math.asin((180-edge)/160),Math.PI*.5,v)
    const bulge=offset+Math.sin(angle)*8+Math.sin(11*a+angle*3)*3*Math.max(0,Math.sin(angle))
    return px((134+bulge)*Math.sin(a)*Math.cos(angle),180-(156+bulge)*Math.sin(angle),-(159+bulge)*Math.cos(angle)*c)
  }
  p.put(surface(64,25,(u,v)=>{
    const a=-u*Math.PI*2
    if(v<.04) {
      const [x,y,z]=scalp(a,0,-19)
      return [x*.94,y+.008,z*.88]
    }
    return scalp(a,(v-.04)/.96)
  },true),0x19151b)
  let seed=156
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const tones=[0x211922,0x19141b,0x2d2022,0x16151b,0x302224]
  function lock(points:Point[],radius:number,c:number) {
    const curve=new T.CatmullRomCurve3(points.map(vec))
    p.put(new T.TubeGeometry(curve,11,radius*unit,6),c)
  }
  for(let i=0;i<47;i++) {
    const a=i*2.4, v=.27+random()*.49
    lock([scalp(a-.15,v-.12,-11),scalp(a+.01,v-.09,1),scalp(a+.13,v,5),scalp(a+.18,v+.19,-7)],6+random()*7,tones[i%5])
  }
  for(let i=0;i<17;i++) {
    const a=(i-8)*.136, length=.059+random()*.105
    lock([scalp(a-.07,.45,-4),scalp(a+.073,.207,7),scalp(a+.134,length,9),scalp(a+.092,length-.066,10),scalp(a-.015,length-.057,-18)],5+random()*5,tones[i%5])
  }
  lock([px(-16,60,-103),px(-21,77,-123),px(-34,90,-143),px(-53,86,-126),px(-47,60,-109)],6,0x1f191b)
  lock([px(21,75,-117),px(34,90,-140),px(55,87,-123),px(59,76,-113)],4,0x21191b)
  group.add(p.build('Crop and ears',cloth))
  return {head:group,portraitReady:ready,setChase}
}
