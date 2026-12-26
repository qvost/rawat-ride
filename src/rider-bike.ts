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

const modelIds = [0,1,2,3,4,5] as const
type Model = typeof modelIds[number]
const mint=0x5de5c4, cream=0xfff2ca, leather=0x733b29
const scooterRadius=.293, cruiserFront=1.003
const point = (angle: number, radius: number, x=0): Point => [x,Math.cos(angle)*radius,Math.sin(angle)*radius]

function roadWheel(m:Parts, front:boolean) {
  const half = front ? .118 : .151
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
}

function wheel(front:boolean, material:T.Material, model:Model) {
  const m = new Parts()
  if(model===0) roadWheel(m,front)
  else if(model===3 || model===5) vintageWheel(m,front,model===3)
  else racingWheel(m,front,model===4?1:model)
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
  if(model===3) mesh.geometry.scale(.85,scooterRadius/hub,scooterRadius/hub)
  mesh.position.set(0,model===3?scooterRadius:hub,front ? (model===5?-cruiserFront:-axle) : axle)
  return mesh
}

function bikeMeshes(body:T.Material, gloss:T.Material, lit:T.Material, model:Model) {
  const front = wheel(true,body,model), rear = wheel(false,body,model)
  front.position.sub(new T.Vector3(...forkPivot))
  const f = new Parts(forkPivot), lamp = new Parts(forkPivot), m = new Parts(), tail = new Parts()
  if(model===3) scooty(f,lamp,m,tail)
  else if(model===5) cruiser(f,lamp,m,tail)
  else standardFrame(f,lamp,m,tail,model)
  return [front,rear,f.build('Forks and bars',gloss),lamp.build('Headlight',lit),m.build('Frame and engine',body),tail.build('Tail light',lit)] as const
}

function standardFrame(f:Parts,lamp:Parts,m:Parts,tail:Parts,model:0|1|2|4) {
  const forkPoint = (side:number,h:number):Point => [.18*side,h,-axle+(h-hub)*.333]
  for(const s of [-1,1]) {
    // Inverted forks, front brake and controls.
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
    f.rod(chrome,[s*.305,1.184,-.65],[s*.53,1.159,-.641],.011)
    f.oval(chrome,[s*.53,1.159,-.641],[.019,.019,.019])
    // Rear swing arms, frame and foot pegs.
    m.rod(slate,[s*.18,.455,.126],[s*.187,hub,axle],.059,.052,6)
    m.rod(black,[s*.173,.462,.201],[s*.18,.565,.612],.032)
    m.rod(black,[s*.18,.565,.612],[s*.18,.421,.828],.032)
    m.rod(steel,[s*.18,hub,axle],[s*.255,hub,axle],.039,.035,6)
    m.rod(black,[.15*s,.48,.15],[.15*s,.79,.67],.049)
    m.rod(maroon,[.135*s,.479,.134],[.176*s,.82,-.45],.046)
    m.rod(steel,[.132*s,.38,.125],[.414*s,.38,.125],.033)
    m.rod(black,[.27*s,.38,.125],[.428*s,.38,.125],.04)
    // Exhaust manifold, upswept silencers and double-walled tips.
    m.rod(steel,[s*.1,.547,-.345],[s*.157,.257,-.264],.051)
    m.rod(steel,[s*.157,.257,-.264],[s*.262,.256,.356],.05)
    const pipe = (v:number):Point => [s*(.256+.059*v),.25+.248*v,.30+.739*v]
    m.rod(steel,pipe(0),pipe(.36),.047,.068)
    if(model===1) {
      m.rod(chrome,pipe(.31),pipe(.95),.062,.081,10)
      m.rod(black,pipe(.87),pipe(1.024),.082,.056,10)
      m.rod(steel,pipe(.895),pipe(.95),.085,.083,10)
      continue
    }
    m.rod(model===2?black:slate,pipe(.21),pipe(.93),.087,.112,12)
    m.rod(chrome,pipe(.25),pipe(.3),.093,.094,12)
    m.rod(chrome,pipe(.818),pipe(.89),.113,.116,12)
    m.rod(black,pipe(.91),pipe(1.015),.115,.083,12)
    m.rod(steel,pipe(1.01),pipe(1.024),.078,.078,12)
    m.rod(0x090d19,pipe(1.022),pipe(1.026),.059,.059,12)
  }
  f.box(red,[-.15,.478,-.681],[.085,.126,.082],.02,[.36,0,0])
  f.box(slate,[0,1.09,-.602],[.454,.079,.127],.023)
  f.box(black,[0,.889,-.666],[.445,.054,.128],.013)
  m.box(black,[0,.533,-.047],[.448,.479,.55],.062)
  for (let i=0;i<6;i++) m.box(slate,[0,.523+.043*i,-.184],[.48,.023,.399],.008)
  for(const s of [-1,1]) {
    m.rod(slate,[s*.209,.457,-.039],[s*.248,.457,-.039],.158,.149,20)
    m.rod(steel,[s*.247,.457,-.039],[s*.257,.457,-.039],.106,.098,20)
    m.rod(black,[s*.255,.457,-.039],[s*.263,.457,-.039],.083,.079,20)
    m.rod(gold,[s*.261,.457,-.039],[s*.268,.457,-.039],.043,.041,6)
  }
  if(model===0) roadster(f,lamp,m,tail)
  else if(model===1) dirt(f,lamp,m,tail)
  else if(model===4) rally(f,lamp,m,tail)
  else sport(f,lamp,m,tail)
}

function roadster(f:Parts,lamp:Parts,m:Parts,tail:Parts) {
  for(const s of [-1,1]) {
    f.rod(black,[s*.293,1.21,-.602],[s*.484,1.394,-.65],.014)
    f.rod(black,[s*.479,1.39,-.65],[s*.591,1.426,-.64],.014)
    f.oval(black,[s*.608,1.431,-.639],[.122,.065,.039],[0,-s*.28,s*.225])
    f.oval(0x93d4ef,[s*.602,1.431,-.623],[.111,.055,.028],[0,-s*.28,s*.225])
    f.rod(black,[s*.163,1.017,-.66],[s*.31,1.014,-.674],.021)
    f.oval(black,[s*.313,1.014,-.68],[.078,.047,.043])
    lamp.oval(0xff9819,[s*.314,1.014,-.701],[.061,.035,.038])
    const shock = (v:number): Point => [s*.218,.433+v*.443,.76-v*.203]
    m.rod(steel,shock(0),shock(1),.029)
    for(let i=0;i<7;i++) m.rod(gold,shock(.245+i*.083),shock(.291+i*.083),.059)
    m.rod(black,shock(.755),shock(1.04),.057)
    m.rod(black,[.184*s,.83,.34],[.213*s,.918,.949],.024)
  }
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
}

export function motorcycle(body:T.Material,gloss:T.Material,lit:T.Material) {
  const chassis=new T.Group(), fork=new T.Group()
  fork.position.set(...forkPivot)
  fork.name='Steering'
  chassis.name='Suspension'
  const meshes=bikeMeshes(body,gloss,lit,0)
  const [front,rear,bars,lamp,frame,tail]=meshes
  fork.add(front,bars,lamp)
  chassis.add(frame,tail)

  // Build each model once. Only the six attached meshes take part in rendering or exports.
  const original=new T.Color(red)
  function variant(parts:typeof meshes) {
    const shapes=parts.map(part=>part.geometry)
    const panels=shapes.map(shape=>{
      const colors=shape.getAttribute('color'), indices:number[]=[]
      for(let i=0;i<colors.count;i++) {
        if(colors.getX(i)>.999 && Math.abs(colors.getY(i)-original.g)<.0001 && Math.abs(colors.getZ(i)-original.b)<.0001) indices.push(i)
      }
      return {colors,indices}
    }).filter(panel=>panel.indices.length)
    return {shapes,panels,paint:red,frontAt:parts[0].position.clone(),rearAt:parts[1].position.clone()}
  }
  const models=[variant(meshes)]
  let active=models[0], color=red
  function setPaint(hex:number) {
    color=hex
    if(active.paint===hex)return
    active.paint=hex
    const c=new T.Color(hex)
    for(const {colors,indices} of active.panels) {
      for(const i of indices) colors.setXYZ(i,c.r,c.g,c.b)
      colors.needsUpdate=true
    }
  }
  function setBike(index:number) {
    const model=modelIds[index]
    if(model===undefined) return
    const next=models[model]??=variant(bikeMeshes(body,gloss,lit,model))
    if(active===next) return
    active=next
    meshes.forEach((mesh,i)=>{mesh.geometry=next.shapes[i]})
    front.position.copy(next.frontAt)
    rear.position.copy(next.rearAt)
    setPaint(color)
  }
  return {chassis,fork,front,rear,setBike,setPaint}
}

function racingWheel(m:Parts,front:boolean,model:1|2) {
  const offRoad=model===1
  const half=offRoad ? (front ? .084 : .109) : (front ? .125 : .182)
  const radius=offRoad ? .364 : hub
  m.loft(rubber,[[-.7,.257],[-1,.309],[-.92,radius-.025],[-.56,radius-.006],[0,radius],
    [.56,radius-.006],[.92,radius-.025],[1,.309],[.7,.257]].map(([x,r])=>[x*half,r,r]),[0,0,0],across,48)
  m.loft(black,[[-half*.7,.261,.261],[half*.7,.261,.261]],[0,0,0],across,40)
  for(const s of [-1,1]) {
    const x=s*half*.74
    m.ring(black,[x,0,0],.261,.024)
    m.ring(offRoad?gold:red,[x+s*.018,0,0],.263,.014)
    if(offRoad) {
      for(let i=0;i<20;i++) {
        const a=i*pi/10+s*.075
        m.rod(chrome,point(a,.054,x),point(a+(i%2?.38:-.38),.254,x*.37),.006,.005,5)
        // Shoulder blocks alternate with the centre tread, all on the spinning mesh.
        m.box(black,point(a,.356,x),[half*.69,.043,.067],0,[a,0,-s*.35])
        m.box(black,point(a,.374),[half,.046,.048],0,[a,0,0])
      }
    } else {
      for(let i=0;i<5;i++) {
        const a=i*pi*.4
        m.rod(gold,point(a,.038,x*.35),point(a+.18,.145,x*.51),.04,.028,6)
        for(const b of [-.04,.46]) m.rod(gold,point(a+.18,.135,x*.5),point(a+b,.252,x*.76),.023,.014,6)
      }
    }
  }
}

// Cross sections along the bike, from front to back. Flatten the top of each moulded panel.
type Section=[z:number,y:number,halfWidth:number,halfHeight:number]
function cowl(parts:Parts,color:number,sections:Section[],stripe?:'single'|'twin') {
  const rounded=(x:number)=>Math.sign(x)*Math.abs(x)**.63
  const sample=(u:number,v:number):Point=>{
    const [z,y,w,h]=sections[Math.round(v*(sections.length-1))], a=u*pi*2
    return [w*rounded(Math.sin(a)),y-h*rounded(Math.cos(a)),z]
  }
  parts.put(surface(24,sections.length-1,sample,true),color)
  if(stripe) {
    // Follow the panel triangles so the stripes stay flush along the taper.
    for(const column of stripe==='single'?[11,12]:[10,13]) {
      const band=surface(1,sections.length-1,(u,v)=>sample((column+u)/24,v))
      parts.put(band.translate(0,.003,0),chrome)
    }
  }
}

function dirt(f:Parts,lamp:Parts,m:Parts,tail:Parts) {
  // High beak, rally mask and recessed rectangular lamp.
  cowl(f,red,[[-1.39,.91,0,0],[-1.36,.927,.113,.021],[-1.19,.964,.14,.039],[-.88,.948,.171,.05],[-.66,.917,.162,.052],[-.53,.85,.106,.01],[-.51,.85,0,0]],'single')
  f.box(red,[0,1.148,-.736],[.461,.405,.153],.061,[.23,0,0])
  f.box(chrome,[0,1.155,-.786],[.406,.341,.089],.043,[.23,0,0])
  f.box(black,[0,1.122,-.836],[.341,.195,.067],.035,[.23,0,0])
  lamp.box(0xffdda0,[0,1.12,-.861],[.291,.138,.054],.023,[.23,0,0])
  lamp.box(0xfffeea,[0,1.119,-.872],[.246,.102,.049],.018,[.23,0,0])
  f.box(black,[0,1.296,-.777],[.43,.044,.172],.019,[.12,0,0])
  for(const s of [-1,1]) {
    f.box(chrome,[s*.18,.571,-.811],[.108,.338,.104],.023,[.316,0,0])
    f.box(red,[s*.18,.586,-.855],[.111,.145,.034],.012,[.316,0,0])
    f.rod(black,[s*.567,1.205,-.529],[s*.659,1.219,-.639],.018)
    f.box(red,[s*.508,1.208,-.696],[.404,.169,.093],.042,[.04,-s*.334,s*.17])
    f.box(chrome,[s*.513,1.194,-.741],[.309,.048,.016],.006,[.04,-s*.334,s*.17])
    m.rod(steel,[s*.124,.475,.149],[s*.136,.832,.636],.034)
    m.rod(gold,[s*.205,.447,.56],[s*.192,.816,.386],.043)
    m.box(chrome,[s*.186,.805,.565],[.074,.221,.56],.035,[-.272,0,0])
    for(let i=0;i<3;i++)m.box(black,[s*.225,.812+.022*i,.53+.085*i],[.012,.127,.043],0,[.34,0,0])
    m.box(red,[s*.202,.835,-.393],[.123,.351,.36],.051,[.469,-s*.13,0])
    m.box(chrome,[s*.26,.877,-.415],[.021,.063,.304],.008,[.469,-s*.13,0])
  }
  cowl(m,red,[[-.639,.875,0,0],[-.492,.875,.211,.219],[-.304,.855,.224,.213],[-.054,.812,.164,.117],[.237,.788,.146,.081],[.33,.805,0,0]])
  cowl(m,black,[[-.341,1.059,0,0],[-.273,1.021,.14,.058],[-.054,.914,.158,.062],[.255,.877,.158,.051],[.716,.931,.171,.066],[.897,.993,.147,.052],[.917,.97,0,0]])
  cowl(m,red,[[.35,.774,0,0],[.51,.822,.185,.079],[.836,.932,.202,.066],[1.179,1.029,.164,.052],[1.33,1.059,.135,.023],[1.354,1.058,0,0]],'single')
  m.box(black,[0,.964,1.204],[.256,.114,.11],.024,[-.282,0,0])
  tail.box(0xff2316,[0,.976,1.255],[.222,.07,.046],.019,[-.282,0,0])
}

function sport(f:Parts,lamp:Parts,m:Parts,tail:Parts) {
  // Low wheel hugger under the nose and swept screen.
  f.put(surface(18,20,(u,v)=>{
    const a=(v-.5)*1.91-.19, b=(.5-u)*2.88, r=.34+.101*Math.cos(b)
    return [.169*Math.sin(b),hub+r*Math.cos(a),-axle+r*Math.sin(a)]
  }),red)
  cowl(f,red,[[-1.176,.932,0,0],[-1.148,.973,.167,.055],[-1.055,1.014,.291,.109],[-.898,1.04,.368,.184],[-.735,1.015,.368,.148],[-.51,.918,.286,.125],[-.319,.847,0,0]])
  cowl(f,0x16375b,[[-1.101,1.047,0,0],[-.959,1.153,.183,.055],[-.814,1.25,.225,.084],[-.652,1.354,.218,.072],[-.565,1.411,.164,.036],[-.554,1.417,0,0]])
  cowl(m,red,[[-.7,.935,0,0],[-.517,.925,.243,.179],[-.33,.957,.276,.208],[-.189,.937,.241,.212],[.031,.863,.182,.082],[.16,.828,0,0]])
  cowl(m,black,[[-.1,.832,0,0],[.004,.848,.18,.072],[.317,.857,.213,.074],[.602,.939,.248,.093],[.722,.973,0,0]])
  cowl(m,red,[[.264,.729,0,0],[.452,.821,.227,.084],[.726,.933,.327,.131],[.981,1.043,.311,.131],[1.165,1.091,.258,.077],[1.201,1.088,0,0]],'twin')
  cowl(m,black,[[.691,.872,0,0],[.947,.961,.28,.067],[1.176,1.055,.244,.071],[1.197,1.056,0,0]])
  cowl(m,black,[[-.45,.39,0,0],[-.369,.33,.288,.125],[.092,.285,.303,.107],[.347,.328,.213,.05],[.403,.36,0,0]])
  for(const s of [-1,1]) {
    f.box(black,[s*.153,.634,-.811],[.075,.333,.119],.032,[.05,0,0])
    f.rod(black,[s*.272,1.128,-.861],[s*.533,1.296,-.858],.023)
    f.oval(black,[s*.555,1.298,-.861],[.126,.05,.054],[0,-s*.28,s*.166])
    f.oval(0x82bbde,[s*.559,1.304,-.841],[.11,.038,.044],[0,-s*.28,s*.166])
    // Each intake and LED strip follows the rake of the nose.
    const rake:Point=[.1,-s*.49,s*.354]
    f.box(black,[s*.218,1.03,-1.079],[.323,.136,.098],.043,rake)
    lamp.box(0x68d4ff,[s*.218,1.046,-1.124],[.266,.062,.038],.017,rake)
    lamp.box(0xeeffff,[s*.216,1.055,-1.137],[.249,.026,.019],.008,rake)
    m.box(red,[s*.285,.713,-.503],[.174,.707,.376],.061,[.376,-s*.097,-s*.06])
    m.box(black,[s*.362,.73,-.513],[.061,.34,.273],.025,[.376,-s*.097,-s*.06])
    for(let i=0;i<3;i++)m.box(slate,[s*.395,.646+i*.078,-.475-i*.031],[.017,.022,.198],0,[.376,-s*.097,-s*.06])
    m.box(red,[s*.25,.392,-.173],[.143,.292,.665],.054,[.215,0,-s*.21])
    m.box(chrome,[s*.324,.397,-.221],[.021,.074,.591],.009,[.238,0,-s*.21])
    f.box(black,[s*.407,.937,-.826],[.311,.043,.22],.013,[-.156,-s*.37,-s*.134])
    f.box(red,[s*.547,.947,-.779],[.038,.098,.211],.015,[-.156,-s*.37,-s*.134])
    m.box(black,[s*.157,1.07,1.167],[.314,.129,.09],.037,[-.054,-s*.27,s*.273])
    tail.box(0xff182b,[s*.154,1.073,1.211],[.284,.069,.044],.021,[-.054,-s*.27,s*.273])
    tail.box(0xffae88,[s*.154,1.081,1.233],[.246,.018,.016],.004,[-.054,-s*.27,s*.273])
  }
}

// The scooter uses the same whitewall profile as the cruiser, scaled at the hub.
function vintageWheel(m:Parts,front:boolean,disc:boolean) {
  const half=front?.119:.158
  m.loft(rubber,[[-.7,.222],[-1,.27],[-1,.325],[-.78,.365],[-.42,.389],[0,hub],
    [.42,.389],[.78,.365],[1,.325],[1,.27],[.7,.222]].map(([x,r])=>[half*x,r,r]),[0,0,0],across,40)
  m.rod(disc?mint:black,[-half*.7,0,0],[half*.7,0,0],.231,.231,36)
  for(const s of [-1,1]) {
    const x=s*half
    m.loft(cream,[[-.005,.329],[.003,.314],[.003,.284],[-.003,.271],[-.024,.251]]
      .map(([offset,r])=>[half+offset,r,r]),[0,0,0],[0,0,-s*pi/2],40)
    m.ring(chrome,[x*.77,0,0],.227,.018)
    const n=disc?8:18
    for(let i=0;i<n;i++) {
      const a=i*2*pi/n
      if(disc) m.rod(slate,point(a,.166,x*.69),point(a,.166,x*.717),.029,.026,8)
      else m.rod(chrome,point(a,.052,x*.93),point(a+(i%2?.37:-.37),.23,x*.78),.007,.005,5)
      m.box(black,point(a,.373,x*.51),[half*.72,.015,.032],0,[a,s*.21,-s*.29])
    }
  }
}

function mudguard(f:Parts,color:number,z:number,r:number,width:number,sweep:number) {
  const sample=(u:number,v:number):Point=>{
    const a=(v-.5)*sweep, b=(.5-u)*2.91, radius=r-.086+.13*Math.cos(b)
    return [width*Math.sin(b),r+radius*Math.cos(a),z+radius*Math.sin(a)]
  }
  f.put(surface(14,26,sample),color)
  for(const u of [0,1]) {
    for(let i=0;i<13;i++)f.rod(chrome,sample(u,i/13),sample(u,(i+1)/13),.01,.01,5)
  }
}

function roundLamp(f:Parts,lamp:Parts,x:number,y:number,z:number,r:number,color:number,light:number) {
  f.rod(color,[x,y,z+r*1.36],[x,y,z+.19*r],r*.63,r,24)
  f.rod(chrome,[x,y,z+.2*r],[x,y,z],r,r*.986,24)
  f.rod(black,[x,y,z],[x,y,z-.07*r],r*.9,r*.86,24)
  lamp.oval(light,[x,y,z-.05*r],[r*.816,r*.816,r*.21])
  lamp.oval(0xffffeb,[x,y+.16*r,z-.187*r],[r*.65,r*.52,r*.106])
}

function classicBars(f:Parts,s:number,round:boolean) {
  f.rod(chrome,[0,1.15,-.62],[.295*s,1.205,-.608],.032)
  f.rod(chrome,[.288*s,1.205,-.608],[.59*s,1.203,-.526],.028)
  f.rod(black,[.327*s,1.205,-.586],[.573*s,1.203,-.532],.041)
  f.rod(chrome,[.308*s,1.196,-.625],[.528*s,1.155,-.646],.012)
  f.rod(chrome,[.28*s,1.203,-.622],[.49*s,1.395,-.651],.012)
  const dims:Point=round?[.084,.084,.029]:[.122,.064,.032]
  f.oval(chrome,[.523*s,1.427,-.658],dims,[0,-s*.31,0])
  f.oval(0x639dbf,[.515*s,1.427,-.645],[dims[0]*.88,dims[1]*.88,.025],[0,-s*.31,0])
}

function scooty(f:Parts,lamp:Parts,m:Parts,tail:Parts) {
  mudguard(f,mint,-axle,scooterRadius,.153,2.67)
  roundLamp(f,lamp,0,1.219,-.82,.131,mint,0xffe390)
  f.oval(mint,[0,1.187,-.643],[.357,.105,.114])
  f.oval(slate,[0,1.243,-.56],[.122,.058,.056])
  f.rod(mint,[0,.448,-.728],[0,1.207,-.626],.081)
  // The leg shield curves back into the floorboards, leaving the centre open.
  m.loft(mint,[[.288,0,0,-.26],[.327,.391,.203,-.285],[.413,.442,.137,-.375],
    [.6,.424,.123,-.461],[.878,.396,.139,-.543],[1.023,.365,.132,-.571],[1.106,.215,.107,-.586],[1.12,0,0,-.587]])
  m.loft(cream,[[.341,.17,.022,-.438],[.532,.21,.053,-.542],[.886,.228,.066,-.63],[1.057,.193,.059,-.63],[1.106,0,0,-.65]])
  m.rod(cream,[0,.553,-.761],[0,1.117,-.692],.063,.071)
  for(let i=0;i<3;i++)m.box(slate,[0,.739+.041*i,-.799+.005*i],[.074,.017,.015],.005,[.123,0,0])
  m.rod(red,[0,.946,-.724],[0,.946,-.79],.053,.053,6)
  m.box(cream,[0,.946,-.79],[.068,.024,.006])
  m.box(cream,[0,.946,-.79],[.024,.068,.007])
  m.box(mint,[0,.351,-.021],[.921,.086,.786],.042)
  m.box(cream,[0,.331,-.013],[.937,.026,.732],.011)
  m.loft(mint,[[.263,.164,.156],[.45,.208,.204],[.68,.217,.245],[.822,.223,.264],[.853,0,0]],[0,0,.299])
  cowl(m,mint,[[.212,.586,0,0],[.306,.566,.249,.182],[.485,.564,.353,.267],[.796,.575,.372,.269],
    [.958,.606,.341,.24],[1.101,.616,.252,.195],[1.19,.604,.141,.133],[1.215,.601,0,0]])
  cowl(m,leather,[[-.022,.84,0,0],[.049,.852,.168,.065],[.248,.86,.234,.067],[.507,.888,.249,.083],
    [.866,.904,.241,.076],[.975,.888,.184,.064],[1.018,.877,0,0]])
  for(const s of [-1,1]) {
    classicBars(f,s,true)
    f.rod(steel,[s*.129,scooterRadius,-axle],[s*.129,.659,-.729],.037)
    f.rod(mint,[s*.137,.421,-.79],[s*.128,.604,-.741],.056)
    f.rod(chrome,[s*.119,scooterRadius,-axle],[s*.173,scooterRadius,-axle],.059,.048)
    m.rod(steel,[s*.149,scooterRadius,axle],[s*.155,.37,.286],.061)
    m.oval(black,[s*.308,.393,.018],[.146,.023,.339])
    const outward:Point=[0,0,-s*pi/2]
    m.loft(cream,[[.244,.121,.33],[.359,.14,.317],[.39,.119,.293],[.395,.089,.267],[.395,0,0]],[0,.581,.724],outward)
    m.loft(red,[[.391,.1,.278],[.403,.087,.252],[.403,0,0]],[0,.581,.724],outward)
    for(let i=0;i<3;i++)m.box(chrome,[s*.404,.581,.74+i*.044],[.011,.096,.015],0,[-.37,0,0])
    m.oval(red,[s*.275,.873,-.625],[.049,.118,.036],[.22,0,0])
    m.rod(chrome,[s*.189,.793,.843],[s*.202,.921,1.057],.021)
    m.rod(chrome,[s*.202,.921,1.057],[s*.202,.921,1.173],.021)
    m.oval(steel,[s*.255,.647,1.075],[.076,.056,.041])
    tail.oval(0xff9a0b,[s*.255,.647,1.092],[.064,.048,.042])
  }
  for(let i=0;i<3;i++)m.rod(chrome,[-.211,.921,1.054+i*.06],[.211,.921,1.054+i*.06],.016)
  m.box(cream,[0,.626,1.174],[.299,.241,.088],.042)
  tail.box(0xff2512,[0,.668,1.22],[.252,.119,.062],.027)
  tail.box(0xffa688,[0,.689,1.252],[.164,.019,.004])
  m.rod(steel,[-.205,.246,.475],[-.241,.235,1.03],.064,.077)
  m.rod(black,[-.241,.235,1.031],[-.245,.235,1.052],.051)
}

function rally(f:Parts,lamp:Parts,m:Parts,tail:Parts) {
  // Split fairing, tall smoke screen, beak and a pair of auxiliary fog lamps.
  cowl(f,red,[[-1.32,.882,0,0],[-1.282,.909,.164,.033],[-1.07,.938,.244,.065],[-.854,.956,.253,.071],[-.593,.897,.147,.031],[-.566,.89,0,0]],'twin')
  f.box(black,[0,1.136,-.839],[.561,.412,.238],.078,[.276,0,0])
  cowl(f,0x1f4260,[[-1.038,1.213,0,0],[-.992,1.272,.232,.053],[-.833,1.497,.225,.065],[-.696,1.627,.214,.027],[-.678,1.634,0,0]])
  f.rod(steel,[-.217,1.629,-.702],[.217,1.629,-.702],.011)
  f.box(slate,[0,1.09,-.981],[.511,.184,.073],.032,[.227,0,0])
  cowl(m,red,[[-.64,.931,0,0],[-.533,.924,.269,.182],[-.381,.937,.299,.228],[-.263,.919,.241,.2],[-.037,.832,.171,.122],[.201,.781,0,0]])
  cowl(m,black,[[-.221,1.046,0,0],[-.142,.939,.148,.087],[.1,.85,.169,.077],[.387,.866,.193,.064],[.552,.938,.204,.081],[.936,.968,.223,.061],[1.079,.945,0,0]])
  m.box(red,[0,.883,.792],[.44,.12,.782],.046,[-.087,0,0])
  m.box(black,[0,.887,1.105],[.431,.169,.179],.036)
  tail.box(0xff1b13,[0,.891,1.194],[.358,.1,.041],.018)
  tail.box(0xff875a,[0,.909,1.215],[.286,.024,.008])
  // A rolled sleeping mat is lashed to the rear carrier.
  m.box(slate,[0,1.005,1.019],[.692,.047,.355],.021)
  m.rod(0xf8a914,[-.336,1.14,1.014],[.336,1.14,1.014],.122,.122,16)
  for(const s of [-1,1]) {
    f.box(red,[s*.299,1.137,-.814],[.119,.339,.264],.039,[.331,s*.12,s*.055])
    lamp.box(0xe9fcff,[s*.131,1.102,-1.018],[.2,.088,.042],.017,[.227,0,s*.115])
    roundLamp(f,lamp,s*.372,.997,-.928,.084,black,gold)
    f.rod(steel,[s*.148,.942,-.751],[s*.394,.983,-.831],.024)
    f.rod(black,[s*.564,1.206,-.531],[s*.659,1.209,-.642],.027)
    f.box(red,[s*.514,1.214,-.711],[.387,.158,.104],.045,[0,-s*.325,s*.173])
    f.box(black,[s*.555,1.159,-.744],[.257,.062,.038],.016,[0,-s*.325,s*.173])
    f.rod(black,[s*.295,1.209,-.601],[s*.546,1.392,-.637],.017)
    f.box(black,[s*.568,1.408,-.639],[.19,.102,.062],.028,[0,-s*.285,s*.25])
    f.box(0x91c4dd,[s*.561,1.408,-.614],[.157,.08,.029],.013,[0,-s*.285,s*.25])
    const rake: Point=[.324,-s*.139,0]
    m.box(cream,[s*.272,.795,-.442],[.161,.454,.292],.055,rake)
    m.box(red,[s*.34,.933,-.451],[.063,.173,.31],.027,rake)
    for(let i=0;i<3;i++)m.box(black,[s*.359,.693+.054*i,-.452-.023*i],[.023,.022,.188],0,rake)
    m.rod(steel,[s*.194,.286,-.272],[s*.402,.472,-.433],.026)
    m.rod(steel,[s*.402,.472,-.433],[s*.401,.876,-.502],.026)
    m.rod(steel,[s*.401,.876,-.502],[s*.23,.917,-.331],.026)
    m.rod(black,[s*.17,.835,.458],[s*.352,.828,.867],.036)
    // Each aluminium pannier has corner guards, a painted inset and reflectors.
    const x=s*.384
    m.box(black,[x,.778,.805],[.302,.421,.632],.038)
    m.box(steel,[x,.781,.805],[.316,.342,.645],.031)
    m.box(red,[x+s*.154,.766,.805],[.027,.246,.536],.013)
    m.box(black,[x+s*.17,.885,.805],[.026,.137,.093],.012)
    m.box(chrome,[x+s*.187,.853,.805],[.011,.032,.058])
    // Snowcap decals face out on both cases.
    for(const peak of [-1,1]) {
      m.put(surface(1,1,(u,v)=>[x+s*.171,.663+v*(peak>0?.14:.099),.805+.095*peak+s*(.5-u)*(1-v)*.265]),cream)
    }
    m.box(black,[x,.976,.805],[.332,.082,.675],.024)
    for(const end of [-1,1]) {
      m.box(slate,[x+s*.15,.756,.805+end*.264],[.052,.382,.067],.012)
      m.box(slate,[x,.99,.805+end*.197],[.341,.07,.061],.011)
    }
    m.box(black,[x,.795,1.128],[.222,.195,.021],.01)
    tail.box(0xff5317,[x,.815,1.143],[.182,.082,.019],.008)
    m.rod(black,[s*.184,1.14,1.014],[s*.231,1.14,1.014],.128,.128,16)
    m.ring(0xc55d0b,[s*.337,1.14,1.014],.079,.011)
  }
}

function cruiser(f:Parts,lamp:Parts,m:Parts,tail:Parts) {
  mudguard(f,red,-cruiserFront,hub,.163,2.52)
  mudguard(m,red,axle,hub,.211,3.29)
  roundLamp(f,lamp,0,1.034,-.961,.188,black,0xffda72)
  f.rod(chrome,[-.221,1.086,-.6],[.221,1.086,-.6],.043)
  f.rod(slate,[0,1.03,-.598],[0,1.166,-.621],.079)
  m.loft(red,[[.7,0,0],[.745,.133,.209],[.837,.26,.348],[.972,.282,.363],
    [1.061,.232,.298],[1.104,.117,.152],[1.111,0,0]],[0,0,-.315],[-.083,0,0])
  m.rod(chrome,[0,1.077,-.449],[0,1.116,-.449],.067)
  cowl(m,leather,[[-.041,.938,0,0],[.031,.88,.169,.061],[.245,.837,.224,.069],[.457,.855,.246,.075],
    [.591,.924,.254,.087],[.892,.925,.216,.09],[.997,.907,0,0]])
  m.box(leather,[0,1.102,.99],[.417,.294,.127],.061,[.167,0,0])
  m.box(black,[0,1.082,1.037],[.364,.243,.062],.026,[.167,0,0])
  m.rod(black,[0,.888,.913],[0,.807,1.133],.07)
  m.rod(black,[0,.792,1.101],[0,.792,1.196],.081,.115,20)
  m.rod(chrome,[0,.792,1.192],[0,.792,1.228],.118,.117,20)
  tail.oval(0xff2611,[0,.792,1.226],[.099,.099,.057])
  tail.oval(0xff9f61,[0,.824,1.261],[.066,.022,.025])
  m.rod(slate,[-.227,.452,-.011],[.227,.452,-.011],.201,.201,24)
  for(const s of [-1,1]) {
    classicBars(f,s,false)
    const forkAt=(v:number):Point=>[s*.182,hub+.726*v,-cruiserFront+.424*v]
    f.rod(chrome,forkAt(-.03),forkAt(1.02),.043)
    f.rod(slate,forkAt(-.056),forkAt(.375),.057)
    f.rod(chrome,forkAt(.323),forkAt(.389),.061)
    f.rod(black,forkAt(.633),forkAt(.97),.063)
    f.rod(steel,[s*.11,hub,-cruiserFront],[s*.253,hub,-cruiserFront],.052)
    f.rod(chrome,forkAt(.837),[s*.322,1.007,-.754],.018)
    roundLamp(f,lamp,s*.316,1.007,-.828,.067,chrome,0xff970a)
    m.rod(black,[s*.167,.386,.118],[s*.174,.409,.824],.05)
    m.rod(chrome,[s*.203,.405,.805],[s*.204,.87,.597],.044)
    for(let i=0;i<6;i++)m.rod(black,[s*.203,.47+i*.05,.776-i*.022],[s*.203,.499+i*.05,.763-i*.022],.061)
    m.rod(black,[s*.158,.263,.207],[s*.146,.827,.617],.046)
    m.rod(black,[s*.161,.237,-.332],[s*.144,.879,-.54],.046)
    m.rod(black,[s*.161,.237,-.332],[s*.162,.248,.255],.048)
    m.rod(chrome,[s*.178,.374,.11],[s*.431,.374,.11],.042)
    m.oval(cream,[s*.235,.931,-.381],[.054,.096,.178],[-.125,0,0])
    m.oval(gold,[s*.28,.928,-.391],[.017,.048,.105],[-.125,0,0])
    m.rod(chrome,[s*.186,.458,-.05],[s*.253,.458,-.05],.139,.139,24)
    m.rod(black,[s*.253,.458,-.05],[s*.26,.458,-.05],.091,.091,20)
    m.rod(chrome,[s*.26,.458,-.05],[s*.265,.458,-.05],.041,.041,6)
    // Low twin pipes and the rear luggage rail stay visible in chase view.
    m.rod(chrome,[s*.124,.656,-.246],[s*.213,.58,-.327],.052)
    m.rod(chrome,[s*.213,.582,-.327],[s*.23,.261,-.337],.052)
    m.rod(chrome,[s*.23,.261,-.337],[s*.297,.256,.356],.054)
    m.rod(chrome,[s*.297,.256,.345],[s*.318,.34,1.157],.088,.112,16)
    m.rod(slate,[s*.298,.26,.372],[s*.298,.264,.409],.091,.094,16)
    m.rod(slate,[s*.315,.329,1.059],[s*.317,.332,1.097],.113,.114,16)
    m.rod(black,[s*.318,.34,1.157],[s*.318,.342,1.163],.087,.087,16)
    m.rod(chrome,[s*.214,.728,.765],[s*.213,1.136,1.011],.021)
    m.rod(chrome,[s*.213,1.136,1.011],[s*.181,1.232,1.031],.021)
    m.rod(chrome,[s*.168,.799,.926],[s*.322,.779,1.03],.022)
    tail.oval(0xff9310,[s*.313,.779,1.044],[.069,.052,.068])
    // The finned cylinders fan forward and backward around the crankshaft.
    const barrel=(v:number):Point=>[0,.456+v,-.08+s*.59*v]
    m.rod(black,barrel(.034),barrel(.345),.155,.177,10)
    for(let i=0;i<5;i++)m.rod(steel,barrel(.143+i*.035),barrel(.157+i*.035),.188,.188,10)
    m.rod(chrome,barrel(.31),barrel(.36),.186,.186,10)
  }
  m.rod(chrome,[-.188,1.232,1.031],[.188,1.232,1.031],.021)
}
