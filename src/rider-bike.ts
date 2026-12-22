import * as T from 'three'
import { Parts, type Point, surface } from './rider-geometry'

const pi = Math.PI
const black = 0x111827, rubber = 0x222335, steel = 0x8b9cac, chrome = 0xe9edf6, red = 0xff3015
const gold = 0xffb512, yellow = 0xffda31, maroon = 0x930f20, slate = 0x42516a
const across: Point = [0,0,-pi/2]
const axle = .828
const hub = .397
export const forkPivot: Point = [0,1.08,-.601]
export const grip = (side: number): Point => [side*.438,1.204,-.556]

function wheel(front: boolean, material: T.Material) {
  const m = new Parts()
  const half = front ? .118 : .151
  const point = (angle: number, radius: number, x=0): Point => [x,Math.cos(angle)*radius,Math.sin(angle)*radius]
  m.loft(rubber,[[.242,.62],[.272,.89],[.31,1],[.347,.936],[.379,.66],[.394,.31],[hub,0],
    [.394,-.31],[.379,-.66],[.347,-.936],[.31,-1],[.272,-.89],[.242,-.62]].reverse()
    .map(([r,x])=>[x!*half,r!,r!]), [0,0,0],across,44)
  m.ring(black,[0,0,0],.248,.032)
  for (const s of [-1,1]) {
    const x = half*.72*s
    m.ring(black,[x,0,0],.253,.024)
    m.ring(gold,[x+s*.022,0,0],.252,.008)
    m.ring(slate,[x*1.374,0,0],.32,.003)
    m.ring(black,[x*1.34,0,0],.303,.006)
    for (let i=0;i<23;i++) {
      const a = i*pi*2/23 + (s<0 ? .077 : 0)
      m.rod(black,point(a,.396,.008*s),point(a+.1,.38,half*.68*s),.005,.008,5)
      m.rod(black,point(a+.1,.38,half*.68*s),point(a+.109,.344,half*.938*s),.008,.004,5)
    }
    for (let i=0;i<6;i++) {
      const a=i*pi/3
      m.rod(slate,point(a,.054,x*.45),point(a+.24,.232,x*.83),.033,.023,6)
      m.rod(black,point(a+.105,.126,x*.6),point(a-.11,.242,x*.84),.016,.013,6)
    }
  }
  m.rod(black,[-.122,0,0],[.122,0,0],.082,.082,20)
  const offset = front ? -.119 : -.15
  m.ring(steel,[offset,0,0],.157,.023)
  m.ring(chrome,[offset,0,0],.18,.006)
  for (let i=0;i<18;i++) {
    const a = i*pi/9
    m.rod(black,point(a,.156,offset-.023),point(a,.156,offset-.025),.008,.008,7)
    if(i%3===0) m.rod(steel,point(a,.054,offset+.018),point(a+.18,.152,offset),.022,.014,6)
  }
  const mesh = m.build(front ? 'Front wheel' : 'Rear wheel',material)
  mesh.position.set(0,hub,front ? -axle : axle)
  return mesh
}

export function motorcycle(body: T.Material, gloss: T.Material, lit: T.Material) {
  const chassis = new T.Group(), fork = new T.Group()
  fork.position.set(...forkPivot)
  fork.name = 'Steering'
  chassis.name = 'Suspension'
  const front = wheel(true,body), rear = wheel(false,body)
  front.position.sub(fork.position)
  const f = new Parts(forkPivot), lamp = new Parts(forkPivot), m = new Parts(), tail = new Parts()
  const forkPoint = (side:number,h:number):Point => [.18*side,h,-axle+(h-hub)*.333]
  for(const s of [-1,1]) {
    // Inverted forks, front brake, controls and swept mirrors.
    f.rod(steel,forkPoint(s,.39),forkPoint(s,.88),.042)
    f.rod(gold,forkPoint(s,.65),forkPoint(s,1.14),.055)
    f.rod(black,forkPoint(s,.636),forkPoint(s,.682),.061)
    f.rod(black,forkPoint(s,.34),forkPoint(s,.534),.059,.052)
    f.rod(slate,[s*.118,hub,-axle],[s*.244,hub,-axle],.059)
    f.rod(chrome,[s*.242,hub,-axle],[s*.25,hub,-axle],.035,.035,6)
    f.rod(black,[s*.075,1.09,-.595],[s*.27,1.205,-.604],.028)
    f.rod(steel,[s*.25,1.205,-.608],[s*.576,1.203,-.534],.023)
    f.rod(black,[s*.318,1.205,-.585],[s*.574,1.203,-.532],.038)
    f.rod(gold,[s*.55,1.203,-.535],[s*.582,1.203,-.528],.041)
    f.rod(black,[s*.293,1.21,-.602],[s*.484,1.394,-.65],.014)
    f.rod(black,[s*.479,1.39,-.65],[s*.591,1.426,-.64],.014)
    f.oval(black,[s*.608,1.431,-.639],[.122,.065,.039],[0,-s*.28,s*.225])
    f.oval(0x93d4ef,[s*.602,1.431,-.623],[.111,.055,.028],[0,-s*.28,s*.225])
    f.rod(chrome,[s*.305,1.184,-.65],[s*.53,1.159,-.641],.011)
    f.oval(chrome,[s*.53,1.159,-.641],[.019,.019,.019])
    f.rod(black,[s*.163,1.017,-.66],[s*.31,1.014,-.674],.021)
    f.oval(black,[s*.313,1.014,-.68],[.078,.047,.043])
    lamp.oval(0xff9819,[s*.314,1.014,-.701],[.061,.035,.038])
    // Twin rear swing arms and coil springs.
    m.rod(slate,[s*.18,.455,.126],[s*.187,hub,axle],.059,.052,6)
    m.rod(black,[s*.173,.462,.201],[s*.18,.565,.612],.032)
    m.rod(black,[s*.18,.565,.612],[s*.18,.421,.828],.032)
    m.rod(steel,[s*.18,hub,axle],[s*.255,hub,axle],.039,.035,6)
    const shock = (v:number): Point => [s*.218,.433+v*.443,.76-v*.203]
    m.rod(steel,shock(0),shock(1),.029)
    for(let i=0;i<7;i++) m.rod(gold,shock(.245+i*.083),shock(.291+i*.083),.059)
    m.rod(black,shock(.755),shock(1.04),.057)
    m.rod(black,[.15*s,.48,.15],[.15*s,.79,.67],.049)
    m.rod(maroon,[.135*s,.479,.134],[.176*s,.82,-.45],.046)
    m.rod(steel,[.132*s,.38,.125],[.414*s,.38,.125],.033)
    m.rod(black,[.27*s,.38,.125],[.428*s,.38,.125],.04)
    m.rod(black,[.184*s,.83,.34],[.213*s,.918,.949],.024)
    // Exhaust manifold, upswept silencers and double-walled tips.
    m.rod(steel,[s*.1,.547,-.345],[s*.157,.257,-.264],.051)
    m.rod(steel,[s*.157,.257,-.264],[s*.262,.256,.356],.05)
    const pipe = (v:number):Point => [s*(.256+.059*v),.25+.248*v,.30+.739*v]
    m.rod(steel,pipe(0),pipe(.36),.047,.068)
    m.rod(slate,pipe(.21),pipe(.93),.087,.112,12)
    m.rod(chrome,pipe(.25),pipe(.3),.093,.094,12)
    m.rod(chrome,pipe(.818),pipe(.89),.113,.116,12)
    m.rod(black,pipe(.91),pipe(1.015),.115,.083,12)
    m.rod(steel,pipe(1.01),pipe(1.024),.078,.078,12)
    m.rod(0x090d19,pipe(1.022),pipe(1.026),.059,.059,12)
  }
  f.box(red,[-.15,.478,-.681],[.085,.126,.082],.02,[.36,0,0])
  f.box(slate,[0,1.09,-.602],[.454,.079,.127],.023)
  f.box(black,[0,.889,-.666],[.445,.054,.128],.013)
  // Wrap the mudguard around the front wheel, including its rolled edge.
  f.put(surface(20,14,(u,v)=>{
    const a = (v-.5)*1.9-.211, b = (.5-u)*2.69
    const r = .362 + Math.cos(b)*.098
    return [.154*Math.sin(b),hub+Math.cos(a)*r,-axle+Math.sin(a)*r]
  }),red)
  for (const s of [-1,1]) {
    f.rod(red,[s*.165,.597,-.775],[s*.13,.789,-.895],.032,.026)
    f.rod(steel,[s*.159,.642,-.789],[s*.123,.736,-1.039],.016)
    f.put(surface(3,16,(u,v)=>{
      const a=(v-.5)*1.89-.211, b=s*.69+(.5-u)*.182
      const r=.364+Math.cos(b)*.098
      return [.154*Math.sin(b),hub+Math.cos(a)*r,-axle+Math.sin(a)*r]
    }),yellow)
  }
  const headlight = (d:number):Point => [0,1.028+.22*d,-.697-d]
  f.rod(red,headlight(-.09),headlight(.111),.14,.202,36)
  f.rod(black,headlight(.102),headlight(.162),.205,.2,36)
  f.rod(chrome,headlight(.16),headlight(.187),.198,.193,36)
  f.rod(slate,headlight(.185),headlight(.193),.175,.17,36)
  lamp.rod(0xffedaa,headlight(.192),headlight(.198),.163,.157,36)
  lamp.oval(0xfffce5,headlight(.197),[.135,.135,.032],[.22,0,0])
  f.oval(black,[0,1.225,-.657],[.14,.085,.08],[.22,0,0])
  f.oval(0x2d87a6,[0,1.24,-.624],[.116,.059,.066],[.22,0,0])
  // Sculpted tank, stitched saddle, rear bodywork and lamps.
  m.loft(red,[[.6,.115,.161],[.725,.213,.308],[.932,.273,.327],[1.018,.262,.304],[1.103,.198,.217],[1.129,.104,.116],[1.134,0,0]], [0,0,-.275])
  m.loft(yellow,[[.857,.256,.327],[.935,.276,.331],[.953,.275,.327]],[0,0,-.275])
  m.loft(black,[[.726,.108,.256],[.786,.219,.458],[.858,.215,.467],[.899,.203,.425],[.924,.133,.398],[.929,0,0]],[0,0,.405],[-.089,0,0])
  m.loft(red,[[.79,.147,.238],[.868,.237,.432],[.932,.241,.457],[.971,.219,.391],[.979,0,0]],[0,0,.599],[-.112,0,0])
  m.box(black,[0,.967,.94],[.393,.156,.251],.045,[-.14,0,0])
  tail.box(0xff2018,[0,.984,1.072],[.35,.095,.049],.022,[-.14,0,0])
  tail.box(0xff9479,[0,1.003,1.097],[.239,.018,.006])
  for (const s of [-1,1]) {
    m.rod(black,[s*.108,.914,.935],[s*.314,.86,.982],.019)
    tail.oval(0xff9213,[s*.31,.86,.982],[.074,.044,.042])
  }
  m.box(black,[0,.533,-.047],[.448,.479,.55],.062)
  for (let i=0;i<6;i++) m.box(slate,[0,.523+.043*i,-.184],[.48,.023,.399],.008)
  for(const s of [-1,1]) {
    m.rod(slate,[s*.209,.457,-.039],[s*.248,.457,-.039],.158,.149,20)
    m.rod(steel,[s*.247,.457,-.039],[s*.257,.457,-.039],.106,.098,20)
    m.rod(black,[s*.255,.457,-.039],[s*.263,.457,-.039],.083,.079,20)
    m.rod(gold,[s*.261,.457,-.039],[s*.268,.457,-.039],.043,.041,6)
  }
  fork.add(front,f.build('Forks and bars',gloss),lamp.build('Headlight',lit))
  chassis.add(m.build('Frame and engine',body),tail.build('Tail light',lit))
  return { chassis, fork, front, rear, hub }
}
