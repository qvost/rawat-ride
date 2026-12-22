import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = [number, number, number]
export const up = new T.Vector3(0, 1, 0)
export const vec = (p: Point) => new T.Vector3(...p)
const pi = Math.PI

// Parts are drawn in bike coordinates and baked relative to their joint. Small
// details on the same joint cost one draw call regardless of their colour.
export class Parts {
  private pieces: T.BufferGeometry[] = []
  constructor(private readonly origin: Point = [0,0,0]) {}

  put(g: T.BufferGeometry, color: number, at: Point = [0,0,0], rotation?: Point | T.Quaternion) {
    if (rotation instanceof T.Quaternion) g.applyQuaternion(rotation)
    else if (rotation) g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
    const [x,y,z] = this.origin
    g.translate(at[0]-x, at[1]-y, at[2]-z)
    g.deleteAttribute('uv')
    if (!g.hasAttribute('color')) {
      const c = new T.Color(color)
      const rgb = new Float32Array(g.getAttribute('position').count * 3)
      for (let i=0;i<rgb.length;i+=3) c.toArray(rgb,i)
      g.setAttribute('color',new T.BufferAttribute(rgb,3))
    }
    if (!g.index) g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i))
    this.pieces.push(g)
  }

  box(c: number, at: Point, dims: Point, bevel = 0, rotation?: Point) {
    this.put(bevel ? new RoundedBoxGeometry(...dims,1,bevel) : new T.BoxGeometry(...dims), c, at, rotation)
  }

  oval(c: number, at: Point, radii: Point, rotation?: Point) {
    this.put(new T.SphereGeometry(1,16,10).scale(...radii),c,at,rotation)
  }

  rod(c: number, a: Point, b: Point, r: number, tip = r, sides = 10) {
    const axis = vec(b).sub(vec(a))
    const g = new T.CylinderGeometry(tip,r,axis.length(),sides)
    this.put(g,c,vec(a).lerp(vec(b),.5).toArray(), new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
  }

  ring(c: number, at: Point, radius: number, thickness: number, rotation: Point = [0,pi/2,0]) {
    this.put(new T.TorusGeometry(radius,thickness,6,36),c,at,rotation)
  }

  // Smooth tapered clothing, body panels and stepped rubber profiles.
  // Each station gives height along the local Y axis, radii and fore/aft offset.
  loft(c: number, rows: [number,number,number,number?][], at: Point = [0,0,0], rotation?: Point, count=24) {
    const g = surface(count,rows.length-1,(u,v) => {
      const [height,w,d,offset=0] = rows[Math.round(v*(rows.length-1))]!
      return [Math.sin(u*pi*2)*w,height,offset+Math.cos(u*pi*2)*d]
    },true)
    this.put(g,c,at,rotation)
  }

  build(name: string, material: T.Material) {
    const joined = mergeGeometries(this.pieces)
    const mesh = new T.Mesh(joined,material)
    this.pieces.length = 0
    mesh.name = name
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }
}

export function surface(cols: number, rows: number, sample:(u:number,v:number)=>Point, wrap=false, tint?:(u:number,v:number)=>T.Color) {
  const vertices: number[] = [], faces: number[] = [], colours: number[] = []
  const stride = wrap ? cols : cols+1
  for (let j=0;j<=rows;j++) for (let i=0;i<stride;i++) {
    vertices.push(...sample(i/cols,j/rows))
    if (tint) colours.push(...tint(i/cols,j/rows).toArray())
    if (j<rows && i<cols) {
      const a = j*stride+i, b = j*stride+(i+1)%stride
      faces.push(a,b,a+stride,b,b+stride,a+stride)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  if (tint) g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
