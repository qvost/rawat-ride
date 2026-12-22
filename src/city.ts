import * as THREE from 'three'
import { blind, brick, cityTexture, grille, shops, signTile, white, windowTile, type Tile } from './city-art'

const ochre = 0xe99541, cream = 0xffe6b5, timber = 0x623239, bronze = 0xffb833
const ink = 0x33304a, steel = 0x395066, red = 0xdb4330, clay = 0xd36945
const walls = [0xffcc71, 0xd37253, 0x6ac3be, 0xef9077, 0xffe3ab, 0xc5674b, 0xf7ac4f, 0xa1c9eb]
const foliage = [0x308450, 0x52a034, 0x77b732, 0xa8cd42]
const cube = new THREE.BoxGeometry()
const leaf = new THREE.DodecahedronGeometry(1, 0)
const round = new THREE.CylinderGeometry(1, 1, 1, 10)
const taper = new THREE.CylinderGeometry(.45, 1, 1, 8)
const up = new THREE.Vector3(0, 1, 0)
const color = new THREE.Color()
const transform = new THREE.Matrix4()
const normals = new THREE.Matrix3()
const point = new THREE.Vector3(), normal = new THREE.Vector3(), size = new THREE.Vector3()
const rot = new THREE.Quaternion()

type XYZ = [number, number, number]

// Each 24 m frontage has one vertex buffer. Local +Z faces the lane, local X follows the shops.
function frontage(index: number, side: number) {
  const xyz: number[] = [], rgb: number[] = [], uv: number[] = [], indices: number[] = [], norm: number[] = []
  let state = 596 + index * 77 + side * 109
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
      uv.push(white[0] / 2048, 1 - white[1] / 2048)
      const shade = THREE.MathUtils.lerp(bottom, 1, Math.min(1, position.getY(i) + .5))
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
    shape(leaf, tint, .51)
  }
  function tree(x: number, z: number, h: number) {
    const y = h * .67
    box(x,.29,z,.85,.27,.84,0xc38f74)
    box(x,.45,z,.92,.08,.92,cream)
    box(x,.5,z,.8,.02,.8,0x533945)
    beam([x,.5,z], [x+.28,y,z], .18, 0x764631, taper)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, r = h * .17
      const dx = x + r * Math.sin(a), dz = z + r * .57 * Math.cos(a)
      const dy = y + (i - 1) * .12
      beam([x+.15,y*.54,z], [dx,dy,dz], .11, timber, taper)
      bush(dx, dy, dz, h * (.17 + rand() * .08), foliage[i % 3])
      bush(dx + .16, dy + r * .71, dz, r * .86, foliage[i % 3 + 1])
    }
    bush(x, y + h * .21, z, h * .22, 0x8bbf35)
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

  function temple(x: number) {
    const z = -4.35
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
    const accent = shops[id][2], z = -.45 * rand(), h = 4 + floors * 2.78
    const left = x - w / 2, right = x + w / 2
    box(x,h/2,z-4.75,w,h,9.5,facade)
    if (old) panel(x,h/2,z+.01,w,h,brick,facade)
    box(x,.34,z,w+.13,.37,.83,0xa66956)
    box(x,.56,z,w+.15,.08,.9,0xf3c797)
    box(x,1.73,z+.03,w-.3,2.39,.13,ink)
    const span = (w-.56) / 3
    for (let i = 0; i < 3; i++) {
      const px = x + (i-1)*span
      const shut = i === 0 && id % 3 === 2
      panel(px,1.65,z+.11,span-.09,2.14,shut ? blind : windowTile(i === 1 ? 0 : 4 + id % 4),shut ? 0x8e9ead : 0xffffff)
      box(px-span*.5,1.68,z+.13,.13,2.31,.25,old ? timber : facade)
      if (i === 1) box(px+span*.31,1.48,z+.17,.055,.44,.085,bronze)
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
        box(px,2.63,z+.89,aw,.09,1.4,paint,.25)
        box(px,2.36,z+1.55,aw,.24,.08,paint)
      }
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

  const plot = index + (side === 1 ? 0 : 8)
  const kinds = [1,3,2,1,4,3,1,2,3,1,4,2,1,3,2,2]
  if (plot === 0 || plot === 12) {
    temple(-6*side)
    box(0,1.97,-9.98,24,3.9,.9,0xbe6341)
    box(0,3.95,-9.98,24,.25,1.5,timber)
    box(0,4.16,-9.98,24,.23,1.65,clay)
    for (const pos of [1,9.6]) tree(pos*side,-7.75,9.2)
    shop(6*side,6.89,0,2,2)
    tree(.54*side,.51,5.45)
    tree(10.63*side,-.41,7.4)
  } else if (plot === 5 || plot === 10) {
    box(0,.83,-3.14,23.98,1.34,5.8,0xb24c32)
    box(0,1.58,-.48,24,.23,.94,0xe8bc82)
    box(0,1.76,-.48,24,.21,1.14,timber)
    for (let j=0;j<7;j++) tree(j*3.41-10, -2.4-rand()*1.2, 6+rand()*4)
    for (let j=0;j<14;j++) bush(j*1.64-10.6,.71,.55,.75,foliage[j%3])
  } else {
    const n = plot % 3 === 0 ? 2 : 3
    const span = 24/n
    for (let j = 0; j < n; j++) {
      const center = (j+.5)*span - 12
      const id = (plot*7 + j*3) % 16
      const floors = kinds[(plot*5 + j*3) % kinds.length]
      shop(center,span-.17,id,(plot*5+j*3)%8,floors)
    }
    tree(-4*side, .67, 4.8 + rand()*.74)
    if (plot%2) tree(10*side,.72,4.67)
  }
  pole(4 * side)
  const geom = new THREE.BufferGeometry()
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
  const blocks = Array.from({length: 8}, (_, i) => {
    const block = new THREE.Group()
    for (const side of [-1,1]) {
      const mesh = new THREE.Mesh(frontage(i, side), material)
      mesh.rotation.y = -side * Math.PI / 2
      mesh.position.x = side * 8
      block.add(mesh)
    }
    root.add(block)
    return block
  })
  function update(distance: number) {
    for (let i = 0; i < blocks.length; i++) {
      blocks[i].position.z = THREE.MathUtils.euclideanModulo(distance - i*24 + 151, 192) - 163
    }
  }
  update(0)
  return { root, update }
}
