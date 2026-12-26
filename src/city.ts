import * as THREE from 'three'
import { plots, type Plot } from './city-districts'
import { buildLandmark } from './city-landmarks'
import { blind, brick, canopy, cityTexture, grille, paving, plaster, shelfTile, shops, signTile, tileFloor, tube, white, windowTile, type Tile } from './city-art'

const ochre = 0xe99541, cream = 0xffe6b5, timber = 0x623239, bronze = 0xffb833
const ink = 0x33304a, steel = 0x395066, red = 0xdb4330, clay = 0xd36945
const walls = [0xffcc71, 0xd37253, 0x6ac3be, 0xef9077, 0xffe3ab, 0xc5674b, 0xf7ac4f, 0xa1c9eb]
const foliage = [0x30784c, 0x5b963e, 0x91b83f, 0xb7cd51]
const openSquares = new Set<Plot>(['wheels', 'court', 'stupa', 'grove', 'market', 'pagoda', 'palace', 'clock', 'tower'])
const cube = new THREE.BoxGeometry()
const leaf = new THREE.DodecahedronGeometry(1, 0)
const fruit = new THREE.IcosahedronGeometry(1, 0)
// Use the same displacement on each copy of a shared corner.
const crown = leaf.attributes.position
for (let i=0;i<crown.count;i++) {
  const x=crown.getX(i), y=crown.getY(i), z=crown.getZ(i)
  const r=.9+.21*Math.sin(x*19+y*13+z*37)
  crown.setXYZ(i,x*r,y*r,z*r)
}
leaf.computeVertexNormals()
const round = new THREE.CylinderGeometry(1, 1, 1, 10)
const rounded = new THREE.SphereGeometry(1, 7, 4)
const jar = new THREE.CylinderGeometry(1, 1, 1, 6)
const taper = new THREE.CylinderGeometry(.45, 1, 1, 8)
const dome = new THREE.SphereGeometry(1, 24, 8, 0, Math.PI*2, 0, Math.PI/2)
const drum = new THREE.CylinderGeometry(1,1,1,24)
const up = new THREE.Vector3(0, 1, 0)
const color = new THREE.Color()
const transform = new THREE.Matrix4()
const normals = new THREE.Matrix3()
const point = new THREE.Vector3(), normal = new THREE.Vector3(), size = new THREE.Vector3()
const rot = new THREE.Quaternion()

type XYZ = [number, number, number]

// Each 24 m frontage has one vertex buffer. Local +Z faces the lane, local X follows the shops.
function frontage(plot: Plot) {
  const xyz: number[] = [], rgb: number[] = [], uv: number[] = [], indices: number[] = [], norm: number[] = []
  let state = 596 + (typeof plot === 'number' ? plot*77 : plot.charCodeAt(0)*109 + plot.length)
  function rand() {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
  function shape(geometry: THREE.BufferGeometry, tint: number, bottom = .77) {
    const { position, normal: n } = geometry.attributes
    const start = xyz.length / 3
    color.setHex(tint)
    transform.compose(point, rot, size)
    normals.getNormalMatrix(transform)
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(transform)
      normal.fromBufferAttribute(n, i).applyNormalMatrix(normals)
      xyz.push(point.x, point.y, point.z)
      norm.push(normal.x, normal.y, normal.z)
      if (geometry===leaf) {
        // Project along each facet's dominant axis to avoid stretching at the poles.
        const nx=Math.abs(n.getX(i)), ny=Math.abs(n.getY(i)), nz=Math.abs(n.getZ(i))
        const u=nx>Math.max(ny,nz) ? position.getZ(i) : position.getX(i)
        const v=ny>Math.max(nx,nz) ? position.getZ(i) : position.getY(i)
        uv.push((canopy[0]+128+u*99)/2048,1-(canopy[1]+64-v*51)/2048)
      } else uv.push(white[0] / 2048, 1 - white[1] / 2048)
      const shade = THREE.MathUtils.lerp(bottom, 1, THREE.MathUtils.clamp(position.getY(i)+.5,0,1))
      rgb.push(color.r * shade, color.g * shade, color.b * shade)
    }
    const order = geometry.index
    for (let i = 0; i < (order?.count ?? position.count); i++) indices.push(start + (order ? order.getX(i) : i))
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number, tilt = 0) {
    point.set(x, y, z)
    size.set(w, h, d)
    rot.set(Math.sin(tilt / 2), 0, 0, Math.cos(tilt / 2))
    shape(cube, tint)
  }
  function volume(style: 'drum'|'cap'|'taper'|'ball', x: number, y: number, z: number, radius: number, height: number, tint: number) {
    point.set(x,y,z)
    size.set(radius,height,radius)
    rot.identity()
    const cylinder = radius < .5 ? round : drum
    shape(style==='cap'?dome:style==='drum'?cylinder:style==='taper'?taper:rounded,tint)
  }
  function beam(a: XYZ, b: XYZ, width: number, tint: number, style: THREE.BufferGeometry = cube) {
    const delta = new THREE.Vector3(...b).sub(point.set(...a))
    point.addScaledVector(delta, .5)
    size.set(width, delta.length(), width)
    rot.setFromUnitVectors(up, delta.normalize())
    shape(style, tint)
  }
  function face(a: XYZ, b: XYZ, c: XYZ, d: XYZ, tint: number, [u,v,w,h] = white, bottom = .88) {
    const start = xyz.length / 3
    color.setHex(tint)
    normal.set(...b).sub(point.set(...a)).cross(size.set(...d).sub(point)).normalize()
    xyz.push(...a, ...b, ...c, ...d)
    const inset = w ? 3 : 0
    const left = (u + inset) / 2048, right = (u + w - inset) / 2048
    const top = 1 - (v + inset) / 2048, base = 1 - (v + h - inset) / 2048
    uv.push(left,base, right,base, right,top, left,top)
    for (const f of [bottom, bottom, 1, 1]) {
      rgb.push(color.r * f, color.g * f, color.b * f)
      norm.push(normal.x, normal.y, normal.z)
    }
    indices.push(start, start+1, start+2, start+2, start+3, start)
  }
  function panel(x: number, y: number, z: number, w: number, h: number, tile: Tile, tint = 0xffffff) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2
    face([l,b,z], [r,b,z], [r,t,z], [l,t,z], tint, tile)
  }
  function bush(x: number, y: number, z: number, r: number, tint: number) {
    point.set(x, y, z)
    rot.setFromAxisAngle(up, rand() * 6.28)
    size.set(r, r * (.77 + rand() * .46), r * .82)
    shape(r<.18 ? fruit : leaf, tint, .45)
  }
  function tree(x: number, z: number, h: number) {
    const y = h * .67
    box(x,.29,z,.85,.27,.84,0xc38f74)
    box(x,.45,z,.92,.08,.92,cream)
    box(x,.5,z,.8,.02,.8,0x533945)
    beam([x,.5,z], [x+.28,y,z], .18, 0x764631, taper)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + y, r = h * .194
      const dx = x + r * Math.sin(a), dz = z + r * .57 * Math.cos(a)
      const dy = y + (i - 1) * .12
      beam([x+.15,y*.54,z], [dx,dy,dz], .11, timber, taper)
      bush(dx, dy, dz, h * (.15 + rand() * .08), foliage[i % 3])
      bush(dx + .16, dy + r * .71, dz, r * .86, foliage[i % 3 + 1])
    }
    bush(x, y + h * .21, z, h * .20, 0x92b947)
  }
  function plant(x: number, y: number, z: number) {
    box(x,y+.17,z,.4,.34,.39,clay)
    box(x,y+.34,z,.46,.09,.45,ochre)
    bush(x,y+.49,z,.34,0x419845)
    bush(x+.13,y+.69,z,.2,0x8bbf3c)
  }
  function pole(x: number) {
    box(x,3.97,2,.16,7.62,.16,0x80716c)
    box(x,.77,2,.23,1.22,.23,steel)
    for (const y of [.77,1.13,1.85]) box(x,y,2,.24,.16,.24,0xffb933)
    for (const y of [7,7.6]) {
      box(x,y-.16,2,1.34,.09,.13,steel)
      for (const s of [-1,0,1]) box(x+s*.55,y,2,.14,.26,.14,ink)
    }
    box(x,4.9,2,.53,.86,.58,0x586780)
    for (let i=0;i<4;i++) box(x,4.68+i*.15,2.3,.38,.055,.06,0x374865)
  }

  function shopkeeper(x: number, z: number, shirt: number) {
    const skin=0xbb7451, hair=0x281d25
    function oval(y: number, d: number, w: number, h: number, depth: number, tint: number) {
      point.set(x,y,z+d)
      size.set(w,h,depth)
      rot.setFromAxisAngle(up,0)
      shape(rounded,tint)
    }
    for(const s of [-1,1]) {
      box(x+s*.093,.87,z,.16,.85,.22,ink)
      const elbow:XYZ=[x+s*.227,1.586,z+.07]
      beam([x+s*.158,1.82,z],elbow,.122,shirt)
      beam(elbow,[x+s*.14,1.416,z+.337],.084,skin)
      box(x+s*.044,1.997,z+.217,.043,.026,.024,hair)
    }
    oval(1.546,0,.229,.367,.164,shirt)
    oval(1.909,.034,.081,.129,.09,skin)
    oval(2.012,.096,.126,.154,.128,skin)
    oval(2.087,.055,.137,.118,.146,hair)
    oval(2.099,.155,.123,.064,.07,hair)
    box(x,1.97,z+.222,.034,.04,.029,skin)
  }

  function temple(x: number) {
    const z = -5.99
    for (let i = 0; i < 5; i++) {
      const w = 10.9 - i * .48
      box(x,.3+i*.29,z,w,.28,w,0xb05e48)
      box(x,.44+i*.29,z,w+.035,.055,w+.035,0xfec381)
    }
    // A hip roof has a steep upper pitch, then flattens at the overhanging eave.
    const corner = (s: number, t: number, r: number, y: number): XYZ => [x+s*r,y,z+t*r]
    for (let i = 0; i < 3; i++) {
      const y = 1.62 + i * 4.05, r = 3.43 - .87 * i, e = r + 1.58 - .18*i
      const hip = r - .6, rim = y + 2.7
      box(x,y+1.415,z,r*2,2.83,r*2,clay)
      box(x,y+.1,z,r*2+.45,.26,r*2+.45,timber)
      box(x,y+2.4,z,r*2+.28,.4,r*2+.28,0x8d3927)
      for (const s of [-1,1]) {
        for (const t of [-1,1]) {
          const f = (v: number, d: number, h: number): XYZ => [x+s*d+t*v,h,z+t*d-s*v]
          const a = (m: number, h: number) => corner(s, t, m, h)
          const b = (m: number, h: number) => corner(t, -s, m, h)
          face(a(e,rim),b(e,rim),b(e-.85,rim+.21),a(e-.85,rim+.21),0xb7422c)
          face(a(e-.85,rim+.21),b(e-.85,rim+.21),b(hip,rim+1.46),a(hip,rim+1.46),0xd56134)
          face(a(e,rim-.22),b(e,rim-.22),b(e,rim),a(e,rim),0x953327)
          face(b(e,rim-.22),a(e,rim-.22),a(r,rim-.3),b(r,rim-.3),timber)
          beam(a(e+.06,rim),b(e+.06,rim),.075,bronze)
          beam(a(e,rim+.03),a(e-.85,rim+.26),.16,0xf19a42)
          beam(a(e-.85,rim+.26),a(hip,rim+1.5),.16,ochre)
          beam(a(e,rim+.03),a(e+.2,rim+.43),.13,bronze)
          // Coordinates along each exterior wall.
          const wall = (u: number, d: number, h: number) => f(u / 2 + d / 2, d / 2 - u / 2, h)
          for (let k = -2; k <= 2; k++) {
            const u = k * r * .46
            beam(wall(u,r+.1,y+1.48), wall(u,e-.37,rim-.2), .155, timber)
            beam(wall(u,r+.1,y+.17), wall(u,r+.1,y+2.32), .15, timber)
          }
          const dw = i ? r*.65 : 1.11
          face(wall(-dw,r+.035,y+.22),wall(dw,r+.035,y+.22),wall(dw,r+.035,y+2.2),wall(-dw,r+.035,y+2.2),0xffffff,grille)
          beam(wall(-dw,r+.16,y+2.16),wall(dw,r+.16,y+2.16),.14,bronze)
        }
      }
    }
    box(x,13.86,z,2.4,.4,2.4,timber)
    beam([x,14.04,z],[x,14.99,z],1.5,bronze,taper)
    for (let i=0;i<5;i++) beam([x,14.95+i*.25,z],[x,15.2+i*.25,z],.69-i*.12,bronze,taper)
    beam([x,16.1,z],[x,16.95,z],.09,bronze,taper)
  }

  function shop(x: number, w: number, id: number, palette: number, floors: number) {
    const facade = walls[palette % walls.length]
    const old = facade === walls[1] || facade === walls[5]
    const trim = old ? timber : cream
    const accent = shops[id][2], z = -1 - .45 * rand(), h = 4 + floors * 2.78
    const left = x - w / 2, right = x + w / 2
    const back = z-2.28, floor = .445
    const goods = [0,1,1,2,3,1,2,1,2,2,1,2,1,1,1,3][id]
    const lamp = goods === 0 ? 0xb4fff5 : goods === 3 ? 0xffedd2 : 0xffc073
    const counter = !id ? 0x246165 : goods === 3 ? steel : timber
    // The upper floors overhang an open shop. The space behind the middle
    // bay runs deeper than the stock on either side of the entrance.
    box(x,(h+2.79)/2,z-4.75,w,h-2.79,9.5,facade)
    panel(x,(h+3.91)/2,z+.006,w,h-3.91,old ? brick : plaster,facade)
    // A low neighbouring market or plaza exposes the end walls of this row.
    for(const s of [-1,1]) {
      if(Math.abs(x+s*w/2)<9)continue
      const end=x+s*(w/2+.015)
      const endFace=(d:number,y:number,width:number,height:number,tile:Tile,tint=0xffffff,out=0)=>{
        const a=d+s*width/2,b=d-s*width/2,u=end+s*out
        face([u,y,a],[u,y,b],[u,y+height,b],[u,y+height,a],tint,tile)
      }
      endFace(z-4.75,2.79,9.5,h-2.79,old?brick:plaster,facade)
      endFace(z-3.1,3.02,5.36,.94,signTile(id),0xffffff,.017)
      for(let j=0;j<floors;j++) {
        const y=4.57+j*2.78
        for(const d of [z-2.49,z-6.77]) {
          endFace(d,y,2.09,1.61,old?grille:windowTile((id+j)%4),0xffffff,.021)
          box(end,y-.05,d,.11,.11,2.34,trim)
        }
      }
      box(end,1.5,z-4.72,.08,2.72,9.24,facade)
    }
    box(x,1.45,back-4.02,w,2.88,6.4,0x21202e)
    box(x,.29,z-1.4,w+.06,.30,3.58,0x986f5a)
    box(x,.23,z+.51,w-.11,.15,.32,0xc99875)
    box(x,.414,z+.32,w+.12,.073,.24,0xe5c299)
    const span = (w-.56) / 3
    for (let i = 0; i < 3; i++) {
      const px = x + (i-1)*span
      const shut = i === 0 && id % 3 === 2
      const l=px-span*.5, r=px+span*.5
      box(l,1.62,z+.035,.12,2.35,.21,old ? timber : facade)
      if (shut) {
        panel(px,1.62,z+.07,span-.09,2.34,blind,0x768494)
        continue
      }
      face([l,floor,z+.2],[r,floor,z+.2],[r,floor,back-.8],[l,floor,back-.8],lamp,tileFloor,1)
      box(px,2.767,z-.93,span,.12,2.34,0x402a2c)
      const front = z-.32
      box(px,2.61,front,span*.62,.18,.19,steel)
      panel(px,2.566,front+.1,span*.57,.074,tube,lamp)
      if (i === 1) {
        for (const s of [-1,1]) {
          box(px+span*.36*s,1.57,back,span*.28,2.29,.24,counter)
          box(px+span*.22*s,1.49,back+.12,.07,2.12,.09,0xbd996f)
        }
        panel(px,1.55,back-.79,span*.55,2.16,shelfTile(goods),0x858599)
        box(px,2.61,back,span,.32,.3,counter)
        continue
      }
      const s = i===0 ? 1 : -1
      const wall = px-s*span*.5+.01*s
      const a = s===1 ? z : back, b = s===1 ? back : z
      box(wall-.14*s,1.54,z-1.55,.26,2.77,3.1,facade)
      face([wall,floor,a],[wall,floor,b],[wall,2.74,b],[wall,2.74,a],goods ? 0xc8a278 : 0xc5dedd,shelfTile(goods))
      panel(px,1.56,back,span,2.28,shelfTile(goods))
      for (const y of [1.22,1.92]) box(px,y,back+.075,span,.054,.21,counter)

      const u = px+s*span*.048, width=span*.84
      box(u,.864,z-.51,width,.85,.67,counter)
      box(u,1.28,z-.51,width+.12,.085,.77,goods===0?0xc8efe4:0xd99d61)
      const display = shelfTile(goods)
      display[1]+=68
      display[3]=92
      panel(u,.91,z-.169,width-.12,.57,display,0xd7d2cc)
      panel(u,1.196,z-.165,width-.11,.036,tube,lamp)
      if (i===0) {
        if (!id || id===6 || id===10) shopkeeper(u-.55,z-1.09,id ? accent : 0xe8f5f0)
        box(u,1.35,z-.53,.38,.06,.26,steel)
        box(u,1.515,z-.52,.42,.3,.08,ink,-.23)
      } else if (goods<=1) {
        for (let j=0;j<3;j++) {
          const dx = u+(j-1)*.24, h=1.56+.072*j
          beam([dx,1.32,z-.48],[dx,h,z-.48],.089,goods?0xb96124:0xddf7ec,jar)
          beam([dx,h,z-.48],[dx,h+.054,z-.48],.072,goods?bronze:accent,jar)
        }
      } else {
        for (let j=0;j<3;j++) {
          const dx = u+(j-1)*.23, h = .22 + .076*((id+j)%3)
          box(dx,1.32+h*.5,z-.46,.174,h,.15,[0xffdda1,0xd15942,0xc6dcc9][j])
          box(dx,1.32+h*.57,z-.378,.176,.061,.02,accent)
        }
      }
    }
    for (const u of [left+.115,right-.115]) box(u,1.75,z+.12,.23,3.2,.27,trim)
    const signWidth = Math.min(w-.29,5.6)
    box(x,3.32,z+.17,w+.04,1.08,.37,trim)
    box(x,3.32,z+.38,signWidth+.09,1.03,.16,accent)
    panel(x,3.32,z+.465,signWidth,.99,signTile(id + (id % 3 === 1 ? 16 : 0)))
    if (id % 4 !== 2) {
      const count = Math.ceil(w/.6) | 1
      const aw = (w-.27)/count
      for (let i=0;i<count;i++) {
        const px = x + aw * (i - (count-1)/2)
        const paint = i%2 ? 0xffe7bc : id%4===0 ? red : accent
        const a=px-aw*.5, b=px+aw*.5
        face([a,2.49,z+1.59],[b,2.49,z+1.59],[b,2.85,z+.2],[a,2.85,z+.2],paint)
        face([a,2.31,z+1.59],[b,2.31,z+1.59],[b,2.49,z+1.59],[a,2.49,z+1.59],paint)
      }
      box(x,2.60,z+.88,w-.28,.076,1.4,timber,.253)
      box(x,2.38,z+1.52,w-.28,.14,.089,timber)
      if (!id || id%3===1) panel(x,2.308,z+1.584,w-.48,.036,tube,lamp)
      for (const px of [left+.3,right-.3]) beam([px,2.07,z+.2],[px,2.45,z+1.51],.055,timber)
    } else {
      box(x,2.77,z+.49,w+.01,.13,.98,accent)
    }
    if (id === 3 || id === 6 || id === 11) {
      for (let j=0;j<3;j++) {
        const center = left+.82+j*.94
        box(center,.59,z+.89,.91,.86,.7,0x985035)
        box(center,.97,z+.89,.95,.2,.8,0xd38c47)
        for (let i=0;i<4;i++) bush(center-.3+i*.2,1.1,z+.91,.17,[0xffba29,0xf64523,0x95d732][j])
      }
    } else plant(right-.57,.18,z+.86)

    const bays = Math.floor((w-.25)/2.05)
    const bw = (w-.38)/bays
    for (let floor=0;floor<floors;floor++) {
      const y = 4 + 2.78 * floor
      const balcony = !old && (floor + id) % 3 === 0
      box(x,y,z+.08,w+.11,.195,.51,trim)
      for (let j=0;j<bays;j++) {
        const u = x + (j-(bays-1)/2)*bw
        const ww = Math.min(1.92,bw*.66)
        const hh = balcony ? 2.08 : 1.54
        const mid = y + (balcony ? 1.17 : 1.34)
        const out = old && floor === floors - 1 ? .44 : .18
        box(u,mid,z+out*.5,ww+.19,hh+.23,out,trim)
        panel(u,mid,z+out+.009,ww,hh,old ? grille : windowTile((j+floor+id)%4))
        if (old) {
          for (const k of [-1,1]) box(u+k*.28*ww,mid,z+out+.03,.119,hh+.04,.12,timber)
          box(u,mid+hh*.5+.18,z+out*.5,ww+.56,.2,out+.55,0x8c4026,.15)
        }
        box(u,mid-hh*.5-.115,z+out*.48,ww+.42,.12,out+.33,old ? timber : 0xf5bc82)
      }
      if (balcony) {
        box(x,y,z+.54,w-.1,.18,1.28,cream)
        for (const dy of [.31,.99]) box(x,y+dy,z+1.127,w-.18,.1,.1,steel)
        const rails = Math.ceil(w/.47)
        for (let k=0;k<=rails;k++) box(x+(k/rails-.5)*(w-.25),y+.54,z+1.125,.056,.95,.067,steel)
        for (const u of [left+.125,right-.125]) box(u,y+.99,z+.62,.09,.1,1.06,steel)
        plant(left+.58,y+.08,z+.66)
      }
    }
    if (old) {
      box(x,h+.01,z-.61,w+.37,.21,3.74,timber,.34)
      box(x,h+.14,z-.61,w+.42,.14,3.85,0xd8522a,.34)
      for(let j=0;j<bays*2;j++) {
        const px = left+.28+(w-.56)*j/(bays*2-1)
        beam([px,h-1.09,z+.11],[px,h-.49,z+1],.14,timber)
      }
    } else {
      box(x,h,z-4.48,w+.21,.25,10.45,cream)
      box(x,h+.35,z-.17,w,.53,.3,facade)
      box(x,h+.64,z-.17,w+.11,.12,.43,cream)
      if (id % 2 === 0) {
        const tank = x+w*.18
        box(tank,h+.37,z-1.8,1.66,.67,1.67,steel)
        beam([tank,h+.7,z-1.8],[tank,h+2.23,z-1.8],.74,ink,round)
        for (const dy of [.92,1.92]) beam([tank,h+dy,z-1.8],[tank,h+dy+.08,z-1.8],.77,steel,round)
        beam([tank,h+2.22,z-1.8],[tank,h+2.39,z-1.8],.45,steel,round)
      } else {
        box(x-w*.16,h+1,z-2.53,w*.55,1.92,3.29,facade)
        box(x-w*.16,h+2,z-2.53,w*.58,.19,3.63,trim)
        panel(x-w*.16,h+1.1,z-.87,1.25,1.18,windowTile(0))
        box(x+w*.3,h+1.42,z-2,.054,2.79,.054,steel)
        for (const dy of [2.35,2.65]) box(x+w*.3,h+dy,z-2,.88,.045,.05,steel)
      }
    }
    // Projecting signs can be read when riding parallel to a shop.
    if (id % 2 === 0 || id === 3) {
      const u = left+.26
      box(u,4.31,z+.94,.085,.09,1.9,timber)
      box(u,3.77,z+1.14,.21,id ? .58 : .88,1.32,accent)
      box(u,4.17,z+1.51,.07,.28,.07,timber)
      for (const s of [-1,1]) {
        const d = u + s*.11
        if (id === 0) {
          box(d,3.77,z+1.14,.035,.64,.22,0xffffff)
          box(d,3.77,z+1.14,.035,.22,.65,0xffffff)
        } else {
          const a = z+1.14+s*.644, b = z+1.14-s*.644
          face([d,3.49,a],[d,3.49,b],[d,4.05,b],[d,4.05,a],0xffffff,signTile(id + 16))
        }
      }
    }
  }

  const kinds = [1,3,2,1,4,3,1,2,3,1,4,2,1,3,2,2]
  if (plot === 'pagoda') {
    temple(-6)
    box(0,1.97,-9.98,24,3.9,.9,0xbe6341)
    box(0,3.95,-9.98,24,.25,1.5,timber)
    box(0,4.16,-9.98,24,.23,1.65,clay)
    for (const pos of [1,9.6]) tree(pos,-7.75,9.2)
    shop(6,6.89,0,2,2)
    tree(.54,-.31,5.45)
    tree(10.63,-.41,7.4)
  } else if (plot === 'grove') {
    box(0,.83,-3.14,23.98,1.34,5.8,0xb24c32)
    box(0,1.58,-.48,24,.23,.94,0xe8bc82)
    box(0,1.76,-.48,24,.21,1.14,timber)
    for (let j=0;j<7;j++) tree(j*3.41-10, -2.4-rand()*1.2, 6+rand()*4)
    for (let j=0;j<14;j++) bush(j*1.64-10.6,.71,-.23,.75,foliage[j%3])
  } else if(typeof plot==='number') {
    const n = plot % 3 === 0 ? 2 : 3
    const span = 24/n
    for (let j = 0; j < n; j++) {
      const center = (j+.5)*span - 12
      const id = (plot*7 + j*3) % 16
      const floors = kinds[(plot*5 + j*3) % kinds.length]
      shop(center,span-.17,id,(plot*5+j*3)%8,floors)
    }
    tree(-4, -.31, 4.8 + rand()*.74)
    if (plot%2) tree(10,-.3,4.67)
  } else buildLandmark(plot, {box,beam,volume,face,panel,tree,bush,shop,shopkeeper,plant,rand})
  // Low courtyards reveal the next row of houses behind the street.
  if(openSquares.has(plot)) {
    box(0,-.38,-12,24,.92,24,0xaa7b5c)
    for(let i=0;i<3;i++) {
      const x=(i-1)*8, z=-21-rand()*3, h=4.6+rand()*6.5
      box(x,h*.5,z-3,7.95,h,6,walls[Math.floor(rand()*walls.length)])
      box(x,h,z-3,8.03,.22,6.14,cream)
      if(i===1)beam([x+1,h,z-2],[x+1,h+1.56,z-2],.65,steel,round)
      for(let j=0;j<3;j++)for(let y=h-1.45;y>1;y-=2.45) {
        panel(x+2.24*(j-1),y,z+.016,1.3,1.39,windowTile((i+j)%4))
      }
    }
  }
  pole(0)
  for (let i=0;i<10;i++) {
    const a=i*2.4-12, b=a+2.4
    face([a,.161,2.39],[b,.161,2.39],[b,.161,-.16],[a,.161,-.16],0xd1b396,paving,1)
  }
  const geom = new THREE.BufferGeometry()
  geom.name = String(plot)
  geom.setIndex(indices)
  geom.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3))
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(norm,3))
  geom.setAttribute('color', new THREE.Float32BufferAttribute(rgb,3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2))
  geom.computeBoundingSphere()
  return geom
}

export function createCity() {
  const root = new THREE.Group()
  const material = new THREE.MeshLambertMaterial({ map: cityTexture(), vertexColors: true })
  // Each block reuses the same two meshes. Change their shared buffers only
  // when the block wraps behind the camera into the fog ahead of the rider.
  const buffers = new Map<Plot,THREE.BufferGeometry>()
  function geometry(plot: Plot) {
    let shared = buffers.get(plot)
    if (!shared) {
      shared=frontage(plot)
      buffers.set(plot,shared)
    }
    return shared
  }
  const blocks = Array.from({length: 8}, (_, i) => {
    const sides = [-1,1].map((side,j)=>{
      const mesh = new THREE.Mesh(geometry(plots[i][j]), material)
      mesh.rotation.y = -side * Math.PI / 2
      mesh.position.x = side * 8.8
      root.add(mesh)
      return mesh
    })
    return { sides, index:i }
  })
  function update(distance: number) {
    const first = Math.floor((distance-18)/24)
    for (let cell=first; cell<first+blocks.length; cell++) {
      const block=blocks[THREE.MathUtils.euclideanModulo(cell,blocks.length)]
      if(block.index!==cell){
        const pair=plots[THREE.MathUtils.euclideanModulo(cell,plots.length)]
        block.sides[0].geometry=geometry(pair[0])
        block.sides[1].geometry=geometry(pair[1])
        block.index=cell
      }
      block.sides[0].position.z=block.sides[1].position.z=distance-cell*24-12
    }
  }
  update(0)
  return { root, update }
}
