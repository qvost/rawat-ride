import {startX} from './road'

// Anchors describe the open path and the two streams of traffic in metres.
// A driver follows the road, independent of the player's steering or speed.
export type Anchor = {at:number; path:number; left:number; right:number; barrier?:number}
export const start: Anchor = {at:28,path:startX,left:-4.62,right:3.2}
const firstAnchorAt = 68
const spacing = 42

export function nextAnchor(row:number, random:()=>number):Anchor {
  const at=firstAnchorAt+row*spacing
  if(row===0) return {at,path:.94,left:-2.88,right:3.64}
  if(row===1) return {at,path:2.23,left:-3.68,right:4.55,barrier:0}
  const sign=random()<.5?-1:1
  const clinic=row%6===2
  const works=row%3===0
  const path=sign*(clinic?1.53:works?2.05:.32+random()*1.69)
  const edge=Math.min(4.63,Math.abs(path)+2.82+random()*.47)
  const outer=clinic?4.63:edge
  let inside=2.78+random()*1.04, barrier:number|undefined
  if(works) {
    // Leave both streams room to pass the works, even with two coaches.
    const layout=random()
    barrier=layout<.21?-sign*4.68:layout<.6?-sign*1.24:0
    inside=layout<.21?1.68:layout<.6?4.12:3.43
  }
  return {at,path,left:sign<0?-outer:-inside,right:sign>0?outer:inside,barrier}
}

export function offset(a:Anchor, b:Anchor, at:number, line:'left'|'right'|'path') {
  // Short straight approaches leave space for a long coach to clear a gate.
  const t=Math.min(1,Math.max(0,(at-a.at-6)/(b.at-a.at-12)))
  return a[line]+(b[line]-a[line])*t*t*(3-2*t)
}
