import { brick, clock, eyes, grille, signTile, tube, windowTile, type Tile } from './city-art'
import type { Plot } from './city-districts'

type Point = [number, number, number]
type Landmark = Exclude<Plot, number|'grove'|'pagoda'>
type Kit = {
  box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,tilt?:number):void
  beam(from:Point,to:Point,width:number,tint:number):void
  volume(type:'cap'|'drum'|'taper'|'ball',x:number,y:number,z:number,r:number,h:number,tint:number):void
  face(a:Point,b:Point,c:Point,d:Point,tint:number,tile?:Tile,bottom?:number):void
  panel(x:number,y:number,z:number,w:number,h:number,tile:Tile,tint?:number):void
  tree(x:number,z:number,h:number):void
  bush(x:number,y:number,z:number,r:number,tint:number):void
  shop(x:number,w:number,id:number,palette:number,floors:number):void
  shopkeeper(x:number,z:number,shirt:number):void
  plant(x:number,y:number,z:number):void
  rand():number
}

const wood=0x5b302d, clay=0xba5336, red=0xd8273b, cream=0xffecc0, gold=0xffb429, slate=0x30405a
const green=[0x367446,0x619532,0xa2c940,0x337c5e]
const flags=[0x1e66bb,0xfffcef,0xe33125,0x0e9d60,0xffca20]
const sides=[-1,1]

// The rider approaches each plot end-on, so the side elevations need real
// windows, roof returns and clock faces even where the front is fully drawn.
function elevation(kit:Kit,x:number,z:number,r:number,y:number,width:number,h:number,tile:Tile,tint?:number){
  for(const s of sides) {
    const a=z+s*width/2,b=z-s*width/2,u=x+s*r
    kit.face([u,y,a],[u,y,b],[u,y+h,b],[u,y+h,a],tint??0xffffff,tile)
  }
  kit.panel(x,y+h/2,z+r,width,h,tile,tint)
}

function stupa(kit:Kit){
  const {box,tree,volume,beam,face}=kit
  const z=-10.3
  box(0,.031,-11,24,.25,22.24,0xb98061)
  for(let i=0;i<3;i++) {
    const w=19.8-2.6*i, y=.43+i*.63
    box(0,y,z,w,.64,w,0xfff2d9)
    box(0,y+.3,z,w+.2,.09,w+.2,cream)
    for(let j=0;j<4;j++) box(0,y-.19+.15*j,z+w/2+.82-.23*j,2.82,.19,.32,0xca9b7d)
    for(const s of sides) for(let j=0;j<4;j++) box(s*(w/2+.82-.23*j),y-.19+.15*j,z,.32,.19,2.82,0xca9b7d)
  }
  volume('drum',0,2.37,z,6.94,.79,0xf4ebda)
  volume('drum',0,2.82,z,7.1,.22,cream)
  volume('cap',0,2.92,z,6.74,5.51,0xfff9ef)
  // Painted saffron scallops follow the dome on the approach side.
  for(let i=0;i<12;i++) {
    const arch=(t:number):Point=>{
      const a=(i+t)*Math.PI/6, b=.086+.48*Math.sin(t*Math.PI)**.58
      const r=6.765*Math.cos(b)
      return [Math.cos(a)*r,2.92+5.54*Math.sin(b),z+Math.sin(a)*r]
    }
    for(let j=0;j<8;j++)beam(arch(j/8),arch((j+1)/8),.1,0xffca70)
  }
  for(let j=0;j<50;j++) {
    const a=Math.PI*2*j/50
    box(Math.cos(a)*6.94,2.44,z+Math.sin(a)*6.94,.21,.27,.21,wood)
  }
  box(0,8.89,z,4,1.76,4,gold)
  elevation(kit,0,z,2.018,8.24,3.93,1.42,eyes)
  box(0,9.8,z,4.45,.36,4.45,red)
  box(0,10.06,z,4.76,.18,4.76,slate)
  for(let i=0;i<13;i++) {
    const w=4.2-i*.258, y=10.35+i*.39
    box(0,y,z,w,.42,w,0xe59626)
    box(0,y+.15,z,w+.14,.11,w+.14,0xffd766)
  }
  volume('drum',0,15.47,z,.88,.29,wood)
  volume('taper',0,15.88,z,.93,.6,gold)
  volume('ball',0,16.44,z,.32,.41,gold)
  beam([0,16.6,z],[0,17.36,z],.094,gold)
  for(const s of sides) {
    tree(11*s,-8.1,6.4)
    for(const d of [-1,.1,1]) {
      const at=(t:number):Point=>[s*t*10.95,15.45-13*t-1.66*Math.sin(t*Math.PI),z+8.66*t*d]
      const lower=([x,y,z]:Point):Point=>[x,y-.39,z+.09]
      for(let i=0;i<23;i++) {
        const a=at(i/23),b=at((i+.93)/23), color=flags[i%5]
        if(s===1)face(lower(a),lower(b),b,a,color)
        else face(lower(b),lower(a),a,b,color)
      }
      beam(at(1),[s*10.95,.16,z+8.66*d],.08,wood)
    }
  }
}

// A low prayer-wheel gallery leaves the dome visible from the previous bend.
function gallery({box,volume,beam,plant}:Kit) {
  box(0,.06,-8,24,.2,16,0xbb8262)
  box(0,.92,-7,24,1.74,.6,clay)
  box(0,1.84,-7,24,.23,.91,wood)
  for(const x of [-8,0,8]) {
    box(x,.37,-1.25,7.03,.46,1.59,clay)
    box(x,.66,-1.25,7.23,.14,1.63,cream)
    box(x,1.95,-1.25,7.22,.18,1.34,wood)
    box(x,2.31,-1.19,7.65,.17,2.13,clay,.22)
    box(x,2.06,-.17,7.66,.13,.18,gold)
    for(const s of sides) {
      box(x+s*3.35,1.45,-1.17,.21,1.82,.33,wood)
      beam([x+s*3.35,1.62,-1.17],[x+s*3.35,2.06,-.23],.13,wood)
    }
    for(let i=-3;i<=3;i++) {
      const u=x+i*.92
      box(u,1.28,-1.21,.09,1.26,.09,wood)
      volume('drum',u,1.32,-1.21,.351,.89,gold)
      for(const y of [1.05,1.58])volume('drum',u,y,-1.21,.368,.089,0x9b4325)
    }
  }
  for(const s of sides)plant(4*s,.16,-1.02)
}

function foothills({box,face,bush,rand}:Kit,offset:number) {
  // Curved risers share their end heights where neighbouring fields meet.
  for(let row=0;row<6;row++) {
    const h=1.27+row*1.14
    const lip=(i:number):Point=>[4*i-12,h,offset-row*5+1.47*Math.sin(i*Math.PI/3+row*.85)]
    for(let j=0;j<6;j++) {
      const a=lip(j),b=lip(j+1)
      face([a[0],h-2.8,a[2]],[b[0],h-2.8,b[2]],b,a,0x839542)
      face(a,b,[b[0],h,b[2]-7],[a[0],h,a[2]-7],row%2?0x96bf44:0xc5cf56)
    }
    for(let k=0;k<3;k++)bush(-10+rand()*20,h+.13,offset-row*5-2.1,1.3+1.62*rand(),green[(k+row)%4])
  }
  for(let i=-1;i<=1;i++) {
    const x=7*i,y=6.8,z=offset-29+rand()*4
    box(x,y,z,4.5,5.1,4, i?cream:clay)
    box(x,y+2.65,z,4.93,.42,4.41,i?0x49889b:0xbc5036)
    for(const s of sides)box(x+s,y+1.24,z+2.06,.9,1,.16,slate)
  }
}

function river(kit:Kit,plot:Landmark) {
  const {box,beam,face,bush,tree,rand}=kit
  const crossing=plot==='abutment'||plot==='anchor'||plot==='span'||plot==='pylon'
  const edge=crossing?1:-.9
  face([-12,-1.16,edge],[12,-1.16,edge],[12,-1.16,-34],[-12,-1.16,-34],0x409398,undefined,1.3)
  for(let i=0;i<32;i++) {
    const x=20*rand()-10,z=-2-27*rand(),w=.46+1.64*rand()
    face([x-w,-1.13,z],[x+w,-1.13,z],[x+w+.28,-1.13,z-.12],[x-w*.74,-1.13,z-.11],i%3?0x75bbba:0xa6e6d9)
  }
  foothills(kit,-31)
  box(0,-.81,-29,24,1.49,4.1,0xb59d74)
  for(let j=0;j<8;j++)bush(j*3-10.5,.24,-28-rand(),1.41+rand(),green[j%4])
  box(0,-.88,-.55,24,2,2.14,slate)
  if(plot==='ghat') {
    for(let i=0;i<8;i++)box(0,.19-.2*i,-2-i*.44,24,.26,.47,0xc79272)
    for(const s of sides){
      tree(9.3*s,-1.32,5.8)
      box(s*5.9,1.31,-1.32,.41,2.37,.41,wood)
      box(s*5.9,2.55,-1.32,.88,.18,.88,clay)
      box(s*5.9,2.79,-1.32,.58,.32,.58,gold)
    }
    return
  }
  box(0,.29,-.36,24,.25,.66,0xc0b9a5)
  for(let i=0;i<12;i++)box(i*2-11,.76,-.36,.17,.98,.17,slate)
  for(const y of [.78,1.32])box(0,y,-.36,24,.126,.15,crossing?0x127684:slate)
  if(!crossing){
    if(plot==='bank')for(const x of [-9,-4,6])tree(x,-1.08,4+rand()*2.6)
    return
  }
  // Each half-span is 24 m long. The two centre sections support the
  // pylons. Each one also contributes half of the portal above the road.
  const inner=plot==='span'||plot==='pylon'
  const s=plot==='abutment'||plot==='pylon'?1:-1
  const steel=0x166578
  const cable=(t:number):Point=>[s*(24*t-12), (inner?5:1.4)+(inner?11:14.6)*t-(inner?3.64:1.7)*Math.sin(t*Math.PI),-.86]
  for(let i=0;i<12;i++) {
    const p=cable(i/12)
    beam(p,cable((i+1)/12),.16,gold)
    beam([p[0],.24,p[2]],p,.061,0x37728c)
  }
  if(!inner){
    box(-s*11.5,.71,-.86,1.11,1.54,.88,steel)
    return
  }
  const x=s*11.52
  box(x,7.84,-.85,.98,17.8,1.04,steel)
  box(x,15.32,3.96,.91,1.38,9.68,steel)
  beam([x,10.68,-.85],[x,15.21,3.76],.53,steel)
  box(x,16.74,-.85,1.22,.21,1.34,gold)
  for(const y of [2,2.6,14.42,16.04])box(x,y,-.85,1,.24,1.06,cream)
  for(let i=0;i<6;i++)beam([x,14.24,i*1.5-.31],[x,15.06,i*1.5+1],.14,cream)
}

function square(kit:Kit,plot:'court'|'palace'|'tower'|'clock') {
  const {box,beam,tree,volume,panel}=kit
  box(0,.038,-11,24,.242,22.2,0xc9936c)
  box(0,1.34,-16,24,2.55,.6,clay)
  box(0,2.63,-16,24,.3,1.1,wood)
  for(const s of sides)tree(s*10.3,-4.2,5.6)
  if(plot==='tower') {
    const z=-8
    for(let i=0;i<4;i++)volume('drum',0,.33+i*.36,z,6.6-i*.55,.38,0xe9d6b9)
    volume('drum',0,13.22,z,3.19,23.61,0xfff5db)
    for(let i=0;i<7;i++) {
      const y=1.73+3.28*i
      volume('drum',0,y,z,3.31,.26,0xc9c1ae)
      for(let j=0;j<12;j++) {
        const a=(j+i%2*.5)*Math.PI/6
        const x=3.16*Math.cos(a),d=z+3.16*Math.sin(a)
        box(x,y+1.53,d,.43,1.18,.43,slate)
        volume('ball',x,y+2.11,d,.26,.3,slate)
      }
    }
    volume('drum',0,24.71,z,4.2,.54,cream)
    volume('drum',0,25.8,z,3.14,1.84,slate)
    for(let i=0;i<16;i++)box(3.39*Math.sin(i*.393),25.86,z+3.39*Math.cos(i*.393),.21,2,.21,cream)
    volume('drum',0,26.93,z,3.87,.48,cream)
    volume('cap',0,27.16,z,3.25,2.82,0xfffaf0)
    volume('taper',0,30.4,z,.51,1,gold)
    beam([0,30.82,z],[0,32.56,z],.118,gold)
    return
  }
  if(plot==='clock') {
    const z=-6.2
    box(0,7.34,z,5.53,14.48,5.53,0xf7cf8a)
    for(const s of sides) {
      for(const t of sides)box(s*2.7,7.35,z+t*2.7,.5,14.7,.5,cream)
    }
    for(let j=0;j<3;j++)elevation(kit,0,z,2.79,1.48+j*3.18,2.97,2.27,windowTile(1))
    for(const y of [10.87,14.4,15.97])box(0,y,z,6.33,.33,6.33,cream)
    box(0,15.17,z,4.83,1.52,4.83,slate)
    elevation(kit,0,z,2.79,11.06,3.2,3.2,clock)
    volume('cap',0,16.14,z,2.64,2.75,0x238787)
    volume('taper',0,19.36,z,.51,1.08,gold)
    return
  }
  const palace=plot==='palace'
  const h=palace?11.5:5.45,z=palace?-3.2:-11.3
  for(let j=0;j<3;j++)box(0,.3+j*.27,z-3,20.21-j*.54,.31,9.45-j*.74,0xbe6d49)
  box(0,h*.5+.35,z-3.5,18.96,h-.46,7,clay)
  panel(0,h*.5+.55,z+.015,18.96,h-.96,brick,clay)
  for(let j=0;j<(palace?3:1);j++) {
    const y=1.09+3.03*j
    box(0,y,z+.08,19.14,.28,.54,wood)
    for(let i=-3;i<=3;i++) {
      const x=i*2.61,hh=j?1.73:2.39
      box(x,y+1.5,z+.12,2.19,hh+.21,.45,wood)
      panel(x,y+1.5,z+.361,1.98,hh,grille)
      for(const s of sides)box(x+s*.46,y+1.5,z+.4,.13,hh,.14,0x9a5534)
      box(x,y+1.5+hh/2,z+.28,2.49,.21,.71,wood)
      beam([x,y+2.11,z+.37],[x,y+2.8,z+1.59],.13,wood)
    }
    box(0,y+2.98,z+.8,20,.2,1.9,wood,.25)
    box(0,y+3.1,z+.8,20.11,.1,2,0xc15b39,.25)
  }
  for(const s of sides){
    box(0,h,z-3.52+s*2.73,21,.37,5.88,wood,s*.34)
    box(0,h+.21,z-3.52+s*2.73,21.2,.17,5.96,clay,s*.34)
  }
  box(0,h+1.22,z-3.52,21.53,.32,.46,gold)
  if(!palace)for(const x of [-6,6]) {
    box(x,.58,-3,1.91,.9,1.91,wood)
    box(x,3.56,-3,.68,5.1,.68,0x9b8171)
    box(x,6.34,-3,1.54,.48,1.54,wood)
    box(x,6.64,-3,1.26,.16,1.26,gold)
    volume('ball',x,7.02,-3,.52,.44,0x85522d)
    volume('ball',x,7.4,-2.72,.39,.54,0xb57831)
    volume('ball',x,7.86,-2.61,.39,.39,0xe6922f)
    volume('ball',x,7.8,-2.28,.24,.19,gold)
    for(const s of sides){
      volume('ball',x+s*.29,8.1,-2.61,.13,.16,gold)
      beam([x+s*.22,7.33,-2.54],[x+s*.23,6.73,-2.42],.16,gold)
    }
  }
}

function market(kit:Kit) {
  const {box,tree,beam,bush,panel,shopkeeper}=kit
  box(0,.036,-7,24,.24,14,0xca9c79)
  box(0,2.6,-10,24,5.23,5,clay)
  box(0,5.21,-9.22,24,.38,7.53,wood,.22)
  for(let j=0;j<4;j++) {
    const x=j*5.82-8.73,c=[0xf09028,0xb23449,0x0d8282,0xd74428][j]
    panel(x,3.46,-7.47,4.8,1.22,signTile([3,5,6,11][j]))
    box(x,.686,-1.68,4.36,.97,1.39,wood)
    for(const y of [.42,.84])box(x,y,-.971,4.36,.049,.05,0xac6943)
    if(j!==1)shopkeeper(x+Math.cos(j*3),-2.51,j?0x77adb3:cream)
    panel(x,2.33,-.36,3.58,.037,tube,0xffbb77)
    for(const s of sides) {
      beam([x+s*2.09,.16,-1.07],[x+s*2.09,2.85,-1.07],.087,slate)
      beam([x+s*2.09,.16,-4.03],[x+s*2.09,2.85,-4.03],.087,slate)
    }
    for(let i=0;i<9;i++) {
      const u=x+(i-4)*.59, color=i%2?cream:c
      box(u,3.04,-2.51,.591,.137,4.5,color,.19)
      box(u,2.49,-.314,.59,.31,.09,color)
    }
    for(let k=0;k<3;k++) {
      const u=x+1.36*(k-1)
      box(u,1.14,-1.64,1.26,.34,1.27,0xc8823f)
      for(let i=0;i<7;i++)bush(u+.34*(i%3-1),1.35+(i===6?.195:0),-1.34-.35*Math.floor(i/3),.172,[0xffc100,0xf2452a,0x99c835,0xf97b0b][(j+k)%4])
    }
  }
  tree(-5.8,-5.85,8);tree(5.8,-6,6)
}

export function buildLandmark(plot:Landmark,kit:Kit) {
  const {shop,tree,box,panel,plant}=kit
  switch(plot){
    case 'stupa': stupa(kit);break
    case 'wheels': gallery(kit);break
    case 'palace':case 'court':case 'tower':case 'clock':square(kit,plot);break
    case 'market':market(kit);break
    case 'arcade':
      shop(-5.97,11.81,15,1,2);shop(5.97,11.81,12,5,3)
      for(const x of [-10,-3,2,10])plant(x,.16,-.21)
      break
    case 'glass':
      for(let i=0;i<2;i++) {
        const x=i?6:-6,h=i?17.2:22.6,tint=i?0x268d99:0x35627d
        shop(x,11.81,i?10:8,2,0)
        box(x,h/2+2,-5.84,11.87,h-4,9.37,tint)
        for(let j=0;j<(i?5:7);j++) {
          const y=4.14+j*2.6
          for(let k=0;k<5;k++)panel(x+(k-2)*2.31,y+1.22,-1.12,2.19,2.26,windowTile((k+j*2+i)%4))
          box(x,y,-5.48,12,.24,9.85,cream)
          for(const s of sides)for(let k=0;k<4;k++)box(x+s*5.944,y+1.22,-2.47-k*2.21,.041,2.1,1.98,0x254659)
        }
        box(x,h+.06,-5.55,12.03,.38,10.2,cream)
        const u=x+(i?-4.8:4.8)
        box(u,9.4,-.64,.84,10.6,.97,i?red:slate)
        for(let j=0;j<12;j++)panel(u,4.88+.82*j,-.145,.71,.41,tube,i?0xff9d35:0x65c9ff)
      }
      break
    case 'farm':case 'terrace':
      box(0,-.51,-9,24,1.28,18.37,0xa0b34d)
      foothills(kit,plot==='farm'?-14:-4)
      if(plot==='farm') {
        box(-4,2.19,-7.3,8.61,4.38,5.67,0xf2bd7c)
        for(const s of sides){
          box(-4,4.97,-7.29+1.76*s,9.68,.31,3.91,0x286692,s*.38)
          panel(-4+2.8*s,2.37,-4.44,1.73,1.88,grille)
        }
        box(-4,1.56,-4.44,1.63,2.96,.24,wood)
        for(const x of [3.6,7.7]) {
          kit.volume('taper',x,1.49,-6,1.96,2.82,0xda952e)
          kit.volume('cap',x,2.75,-6,.94,.93,0xecac3e)
        }
      }
      for(const x of [-10,1,9])tree(x,-1.73,plot==='farm'?7.81:4.38)
      break
    default:river(kit,plot)
  }
}
