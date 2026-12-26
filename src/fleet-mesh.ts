import * as T from 'three'
import type {Point} from './rider-geometry'
import type {VehicleSpec} from './fleet'

// One small shared sheet for route signs, reflective glass and painted tailgates.
const signs = {
  meter: 'TAXI', electric: 'EV TAXI', safa: 'सफा टेम्पो', micro: 'रत्नपार्क', tour: 'TOURIST',
  parcel: 'पार्सल सेवा', medic: 'AMBULANCE', fruit: 'कालीमाटी', dairy: 'दूध', gas: 'ग्यास', utility: 'विद्युत्',
  green: 'चक्रपथ', school: 'SCHOOL BUS', deluxe: 'पोखरा', local: 'बनेपा', hills: 'धुलिखेल',
  freight: 'पृथ्वी राजमार्ग', tipper: 'मेलम्ची', tanker: 'खानेपानी', brick: 'भक्तपुर', cold: 'इलाम चिया',
  horn: 'HORN PLEASE', farewell: 'फेरि भेटौंला', safe: 'बिस्तारै हाँकौं', momo: 'म:म:',
  redPlate: 'बा २ च ४०२१', plate: 'बा ३ ख ८१३७', trek: 'TREK', auto: 'तराई',
  glass: '', peaks: '', blank: '',
}
export type Sign = keyof typeof signs
const cells = Object.keys(signs) as Sign[]
const blank=cells.indexOf('blank')

export function paintSheet() {
  if (typeof document==='undefined') return null
  const sheet=document.createElement('canvas')
  sheet.width=1024; sheet.height=512
  const g=sheet.getContext('2d')!
  for(const [i,key] of cells.entries()) {
    g.save()
    g.translate(i%4*256,Math.floor(i/4)*64)
    g.fillStyle=key==='blank'?'white':key==='redPlate'?'#bd1333':key==='meter'?'#ffc819':key==='electric'?'#0a9765':'#141c32'
    g.fillRect(0,0,256,64)
    if(key==='glass') {
      const grad=g.createLinearGradient(0,0,0,64)
      grad.addColorStop(0,'#153145');grad.addColorStop(.08,'#38718b');grad.addColorStop(.51,'#6598ae')
      grad.addColorStop(.55,'#335574');grad.addColorStop(1,'#152638')
      g.fillStyle=grad;g.fillRect(0,0,256,64)
      for(const x of [32,152]) {
        g.fillStyle='#0c162a85';g.beginPath();g.roundRect(x,39,51,32,11);g.fill()
      }
      g.transform(1,0,-.9,1,65,0);g.fillStyle='#baf2ff33'
      for(const [x,w] of [[10,20],[35,5],[154,44]])g.fillRect(x,0,w,64)
    } else if(key==='peaks') {
      g.fillStyle='#098eb7';g.fillRect(0,0,256,64)
      g.fillStyle='#ffca38';g.beginPath();g.arc(160,28,23,0,Math.PI*2);g.fill()
      for(const [x,y,r] of [[32,22,54],[185,15,55],[223,32,67],[100,5,69]]) {
        g.fillStyle='#142f5a';g.beginPath();g.moveTo(x-r,64);g.lineTo(x,y);g.lineTo(x+r,64);g.fill()
        g.fillStyle='#fef7db';g.beginPath();g.moveTo(x-r,64);g.lineTo(x,y);g.lineTo(x+r*.46,y+(64-y)*.46);g.lineTo(x+7,y+15);g.lineTo(x,y+26);g.lineTo(x-3,y+12);g.fill()
      }
    } else if(key!=='blank') {
      const title=signs[key]
      const nepali=/[अ-९]/.test(title)
      g.fillStyle=key==='meter'?'#181d2f':key==='green'||key==='freight'?'#ffc949':'#fff6de'
      g.font=nepali?'700 48px "Noto Sans Devanagari",sans-serif':'900 49px Arial,sans-serif'
      g.textAlign='center';g.textBaseline='middle'
      g.fillText(title,128,nepali?37:35,239)
    }
    g.restore()
  }
  const texture=new T.CanvasTexture(sheet)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

const colorCache=new Map<number,T.Color>()
const white=0xffffff
const corners=[[0,1],[1,1],[1,0],[0,0]]
const vector=new T.Vector3(),across=new T.Vector3(),vertical=new T.Vector3()

// Build directly into one indexed mesh per vehicle. Local -Z is the nose.
export class Shell {
  private positions:number[]=[]
  private normals:number[]=[]
  private colors:number[]=[]
  private uvs:number[]=[]
  private indices:number[]=[]

  panel(color:number,a:Point,b:Point,c:Point,d:Point,sign:Sign='blank') {
    let paint=colorCache.get(color)
    if(!paint){paint=new T.Color(color);colorCache.set(color,paint)}
    across.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);vertical.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])
    vector.crossVectors(across,vertical).normalize()
    const index=this.positions.length/3
    this.positions.push(...a,...b,...c,...d)
    const cell=sign==='blank'?blank:cells.indexOf(sign),u=cell%4,v=Math.floor(cell/4)
    for(const [i,j] of corners) {
      this.normals.push(vector.x,vector.y,vector.z)
      this.colors.push(paint.r,paint.g,paint.b)
      this.uvs.push((u+(sign==='blank'?.5:.017+i*.966))/4,1-(v+(sign==='blank'?.5:.045+j*.91))/8)
    }
    this.indices.push(index,index+1,index+2,index,index+2,index+3)
  }

  box(color:number,x:number,y:number,z:number,w:number,h:number,l:number) {
    const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,e=z-l/2,f=z+l/2
    this.panel(color,[a,c,f],[b,c,f],[b,d,f],[a,d,f])
    this.panel(color,[b,c,e],[a,c,e],[a,d,e],[b,d,e])
    this.panel(color,[a,c,e],[a,c,f],[a,d,f],[a,d,e])
    this.panel(color,[b,c,f],[b,c,e],[b,d,e],[b,d,f])
    this.panel(color,[a,d,f],[b,d,f],[b,d,e],[a,d,e])
    this.panel(color,[a,c,e],[b,c,e],[b,c,f],[a,c,f])
  }

  // Successive chamfered horizontal sections shape the hood, shoulder and roof.
  hull(color:number,rows:[y:number,w:number,front:number,rear:number][],inset=.08) {
    const rings=rows.map(([y,w,f,r]):Point[]=>{
      const q=Math.min(inset,w*.32,(r-f)*.35)
      return [[-w+q,y,r],[w-q,y,r],[w,y,r-q],[w,y,f+q],[w-q,y,f],[-w+q,y,f],[-w,y,f+q],[-w,y,r-q]]
    })
    for(let i=1;i<rings.length;i++) {
      const lower=rings[i-1],upper=rings[i]
      for(let j=0;j<8;j++) {
        const k=(j+1)%8
        this.panel(color,lower[j],lower[k],upper[k],upper[j])
      }
    }
    for(const ring of [rings[0].slice().reverse(),rings.at(-1)!]) {
      for(let j=1;j<7;j+=2)this.panel(color,ring[0],ring[j],ring[j+1],ring[j+2])
    }
  }

  // Bottom and top edges are specified independently for pitched windscreens.
  end(sign:Sign,side:number,x:number,y:number,z:number,w:number,h:number,taper=0,lean=0) {
    const l=side*w/2, t=side*(w/2-taper)
    this.panel(white,[x-l,y,z],[x+l,y,z],[x+t,y+h,z+lean],[x-t,y+h,z+lean],sign)
  }

  side(sign:Sign,s:number,x:number,y:number,f:number,r:number,h:number,topX=x,topF=f,topR=r) {
    this.panel(white,[s*x,y,s>0?r:f],[s*x,y,s>0?f:r],[s*topX,y+h,s>0?topF:topR],[s*topX,y+h,s>0?topR:topF],sign)
  }

  link(color:number,start:Point,end:Point,radius:number,tip=radius) {
    const axis=new T.Vector3().fromArray(end).sub(new T.Vector3().fromArray(start)).normalize()
    const orient=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis)
    const point=(i:number,p:Point,r:number):Point=>{
      const angle=Math.PI*i/4
      const off=vector.set(Math.cos(angle)*r,Math.sin(angle)*r,0).applyQuaternion(orient)
      return [p[0]+off.x,p[1]+off.y,p[2]+off.z]
    }
    for(let i=0;i<8;i++)this.panel(color,point(i,start,radius),point(i+1,start,radius),point(i+1,end,tip),point(i,end,tip))
  }

  // A capped tapered cylinder with a chosen local axis. Shared rings avoid
  // duplicating the side vertices of all the tyres, gas cylinders and tanks.
  drum(color:number,axis:0|1|2,x:number,y:number,z:number,radius:number,length:number,segments=12,tip=radius) {
    const base=[x,y,z],u=(axis+1)%3,v=(axis+2)%3
    const i=this.positions.length/3,paint=colorCache.get(color)??new T.Color(color)
    colorCache.set(color,paint)
    for(let j=0;j<segments;j++) {
      const angle=j*2*Math.PI/segments,cos=Math.cos(angle),sin=Math.sin(angle)
      for(const high of [0,1]) {
        const p=[...base],n=[0,0,0],r=high?tip:radius
        p[axis]+=length*(high-.5);p[u]+=cos*r;p[v]+=sin*r
        n[u]=cos;n[v]=sin;n[axis]=(radius-tip)/length
        vector.fromArray(n).normalize()
        for(const lid of [false,true]) {
          this.positions.push(...p)
          if(lid)this.normals.push(axis===0?2*high-1:0,axis===1?2*high-1:0,axis===2?2*high-1:0)
          else this.normals.push(vector.x,vector.y,vector.z)
          this.uvs.push((blank%4+.5)/4,1-(Math.floor(blank/4)+.5)/8);this.colors.push(paint.r,paint.g,paint.b)
        }
      }
      const a=i+j*4,b=i+(j+1)%segments*4
      this.indices.push(a,b,a+2,a+2,b,b+2)
      if(j>0&&j<segments-1)this.indices.push(i+1,b+1,a+1,i+3,a+3,b+3)
    }
  }

  build(spec:VehicleSpec,material:T.Material) {
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    geometry.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
    geometry.setIndex(this.indices)
    geometry.computeBoundingBox()
    const bounds=geometry.boundingBox!,center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
    geometry.translate(-center.x,-bounds.min.y,-center.z)
    geometry.scale(spec.width/size.x,spec.height/size.y,spec.length/size.z)
    const mesh=new T.Mesh(geometry,material)
    mesh.name=spec.name;mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
}
