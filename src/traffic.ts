import * as T from 'three'
import {Parts,surface,type Point} from './rider-geometry'
import {fleet,type VehicleSpec} from './fleet'
import {Shell,paintSheet,type Sign} from './fleet-mesh'

const ink=0x111828,steel=0x8997a5,rubber=0x1d2029,chrome=0xd9e1e0,cream=0xfff9e6
const saffron=0xffb716,orange=0xff661a,red=0xff2b22,wine=0x801529,green=0x008568,blue=0x185db1
const sides=[-1,1] as const

class Vehicle extends Shell {
  readonly w:number
  readonly l:number
  constructor(readonly spec:VehicleSpec,readonly color:number) {
    super()
    this.w=spec.width*.46;this.l=spec.length*.49
  }

  wheel(x:number,z:number,r:number,wide=false) {
    const width=wide?.31:.21
    this.drum(rubber,0,x,r,z,r,width,16)
    for(const s of sides) {
      if(s*x<0)continue
      const a=x+s*width*.5
      this.drum(ink,0,a,r,z,r*.79,.025,16)
      this.drum(chrome,0,a+s*.022,r,z,r*.60,.023)
      this.drum(ink,0,a+s*.041,r,z,r*.39,.018,8)
      this.drum(steel,0,a+s*.056,r,z,r*.19,.018,6)
    }
  }

  axles(r:number,front:number,rear:number,tandem=false,tempo=false) {
    const {w,l}=this
    this.box(ink,0,r+.058,0,1.61*w,.19,1.87*l)
    if(tempo)this.wheel(0,front,r)
    for(const s of sides) {
      const x=s*(w-(r>.39?.136:.094))
      if(!tempo)this.wheel(x,front,r,r>.39)
      this.wheel(x,rear,r,r>.39)
      if(tandem)this.wheel(x,rear-2*r-.08,r,true)
    }
  }

  lights(y:number,plate:Sign='plate',round=false) {
    const {w,l}=this
    for(const s of sides) {
      this.box(ink,0,y-.219,l*s,w*1.9,.161,.121)
      this.box(chrome,0,y-.154,(l+.038)*s,w*1.88,.035,.064)
      this.end(plate,s,0,y-.267,(l+.067)*s,.47,.138)
      const x=s*w*.682
      this.box(wine,x,y,l+.005,w*.454,.194,.062)
      this.box(red,x,y+.034,l+.039,w*.396,.085,.012)
      this.box(cream,x,y-.04,l+.039,w*.215,.033,.012)
      this.box(ink,x,y,-l-.006,w*.46,.193,.061)
      if(round)this.drum(cream,2,x,y,-l-.05,.101,.04)
      else this.box(0xfffddd,x,y,-l-.045,w*.396,.129,.018)
      this.box(orange,s*w*.858,y,-l-.058,.049,.119,.014)
    }
    this.box(ink,0,y,-l-.012,w*.89,.196,.043)
    for(const dy of [-.044,.034])this.box(steel,0,y+dy,-l-.039,w*.82,.022,.014)
  }

  // Fit the side windows and both screens to the same shoulder and roof ring.
  cabin(y:number,roof:number,f:number,b:number,nose:number,tail:number,panes:number,roofColor=this.color) {
    const {w}=this,lo=w*.967,hi=w*(roof-y>.8?.91:.848),h=roof-y-.095
    this.hull(ink,[[y,lo,f,b],[y+h,hi,nose,tail]])
    this.end('glass',-1,0,y,f-.012,lo*2-.21,h,lo-hi,nose-f)
    this.end('glass',1,0,y,b+.012,lo*2-.21,h,lo-hi,tail-b)
    this.hull(roofColor,[[y+h-.012,hi+.032,nose-.061,tail+.062],[roof,hi-.041,nose+.026,tail-.027]])
    for(const s of sides){
      for(let i=0;i<panes;i++){
        const edge=(j:number,a:number,z:number)=>a+(z-a)*j/panes
        this.side('glass',s,lo+.007,y+.004,edge(i,f,b)+.073,edge(i+1,f,b)-.072,h-.014,hi+.008,edge(i,nose,tail)+.069,edge(i+1,nose,tail)-.068)
        this.box(ink,s*w,y-.089,edge(i+1,f,b)-.27,.026,.039,.164)
      }
      this.box(ink,s*(w+.024),y+.09,f+.29,.164,.114,.149)
      this.box(roofColor,s*(w+.028),y+.125,f+.245,.18,.071,.114)
    }
  }

  rack(y:number,f:number,b:number,bags:number) {
    const {w}=this
    for(const s of sides) {
      this.box(ink,s*w*.72,y+.089,(f+b)/2,.04,.051,b-f+.044)
      for(const z of [f,b])this.box(steel,s*w*.72,y+.044,z,.042,.135,.044)
    }
    for(const z of [f,b])this.box(ink,0,y+.086,z,w*1.5,.051,.05)
    const cols=Math.ceil(bags/2),len=(b-f)/cols
    for(let i=0;i<bags;i++) {
      const x=w*(i%2?.35:-.35),z=f+len*(Math.floor(i/2)+.5),h=.272+.075*(i%3)
      this.box([orange,blue,0xe52d55,green,0x793e98,saffron][i%6],x,y+.055+h/2,z,.644*w,h,len*.948)
      for(const s of sides)this.box(ink,x,y+.062+h/2,z+len*.228*s,.659*w,h+.021,.045)
    }
  }
}

type Id=VehicleSpec['id']
const paint:Record<Id,number>={
  meter:cream,electric:0xebf6ff,hatch:0xff5642,saloon:0x892442,rally:0x2455ec,jeep:0xe5a641,trek:0xb5c896,
  scooter:0xec4279,courier:0xfa4427,bullet:0x23584e,safa:cream,auto:green,micro:0xf4f2e5,tour:0x14b6c6,
  parcel:0xffaa17,medic:cream,fruit:0x13aaa2,dairy:0xdbeefd,gas:0x195db7,utility:0xef8522,green:0x3fbd63,
  school:0xffb712,deluxe:0x31389c,local:0x009fbd,hills:0xc62b42,freight:0x00978d,tipper:0xdf3424,
  tanker:0x2681ba,brick:0x258457,cold:0xe0f3de,
}

function car(m:Vehicle) {
  const {w,l,color,spec:{id}}=m
  const jeep=id==='jeep'||id==='trek',cab=id==='meter'||id==='electric',sedan=id==='saloon'||id==='rally'
  const r=jeep?.394:sedan?.32:.29, y=jeep?1.14:id==='electric'?.987:.91
  const f=jeep?-.28*l:sedan?-.60*l:-.53*l, b=jeep?.88*l:sedan?.69*l:.96*l
  const nose=jeep?f+.23:f+.57, tail=jeep?b-.12:sedan?b-.67:b-(id==='hatch'?.25:.36)
  const roof=id==='jeep'?1.91:id==='trek'?1.96:id==='electric'?1.62:sedan?1.44:1.49
  m.axles(r,-l*.647,l*(jeep?.582:.641))
  m.hull(color,[[r*.92,w*.94,-l+.05,l-.05],[r+.15,w,-l,l],[y-.128,w,-l,l],[y,w*.96,-l+.142,l-.068]],.106)
  for(const s of sides) {
    for(const z of [-l*.647,l*(jeep?.582:.641)]) {
      for(let i=0;i<8;i++) {
        const arc=(j:number,d:number):Point=>[s*(w+.004),r+Math.sin(j*Math.PI/8)*d,z+Math.cos(j*Math.PI/8)*d]
        const j=s>0?i:8-i
        m.panel(jeep?ink:rubber,arc(j,r*.99),arc(j+s,r*.99),arc(j+s,r+(jeep?.083:.026)),arc(j,r+(jeep?.083:.026)))
      }
    }
    m.box(jeep?steel:ink,s*w,r+.069,0,.052,.074,1.19*l-2*r)
    if(cab) {
      m.box(id==='meter'?saffron:green,s*w,y-.179,0,.023,.132,l*1.87)
      if(id==='meter')for(let i=0;i<12;i++)m.box(ink,s*(w+.018),y-.21+.064*(i%2),-.59+i*.102,.012,.063,.102)
    }
    if(id==='rally') {
      m.box(saffron,s*.234,y+.007,(f-l+.14)/2,.145,.012,l+f-.14)
      m.box(ink,s*w*.66,y+.11,l-.19,.059,.29,.099)
      m.box(saffron,s*w,.57,0,.053,.12,l*.77)
    }
  }
  m.cabin(y,roof,f,b,nose,tail,jeep?3:2,id==='jeep'||id==='electric'?ink:color)
  m.lights(y-.258,cab?'plate':'redPlate',jeep||id==='hatch')
  if(id==='electric'||id==='saloon') {
    m.box(wine,0,y-.224,l+.019,w*1.26,.089,.027)
    m.box(red,0,y-.215,l+.038,w*1.25,.037,.013)
  }
  if(id==='electric') {
    m.box(ink,0,y-.251,-l-.056,w*.923,.195,.052)
    m.box(cream,0,y-.217,-l-.091,w*1.476,.036,.022)
    m.drum(green,2,0,y-.241,-l-.104,.079,.039,10)
  }
  if(!sedan&&id!=='jeep') {
    const blade=tail-b
    m.link(ink,[-.373,y+.089,b+.029+blade*.089/(roof-y-.095)],[.118,y+.182,b+.029+blade*.182/(roof-y-.095)],.016)
  }
  m.box(red,0,roof-.087,tail+.072,.43,.04,.019)
  if(cab) {
    m.box(id==='meter'?saffron:green,0,roof+.085,.113,.66,.17,.252)
    for(const s of sides)m.end(id,s,0,roof+.008,.113+s*.13,.634,.15)
  }
  if(id==='rally')m.box(ink,0,y+.245,l-.189,1.94*w,.059,.214)
  if(id==='jeep') {
    m.drum(rubber,2,-.219,1.1,l+.132,.386,.26,16)
    m.drum(steel,2,-.219,1.1,l+.272,.238,.029)
    m.drum(ink,2,-.219,1.1,l+.296,.113,.036)
    for(let i=-3;i<=3;i++)m.box(ink,i*.104,.872,-l-.043,.056,.344,.036)
  }
  if(id==='trek')m.rack(roof,nose+.19,tail-.13,4)
}

function bike(m:Vehicle) {
  const {color,spec:{id}}=m, scooter=id==='scooter',tour=id==='bullet',r=scooter?.245:.329,axle=m.l-r
  for(const s of sides){
    m.wheel(0,s*axle,r)
    m.box(chrome,s*.114,.6,-axle,.043,.652,.06)
    m.box(ink,s*.12,.367,axle/2,.035,.091,axle)
    m.box(scooter?color:steel,s*.128,r+.083,axle,.069,.319,.063)
    m.box(ink,s*.318,1.134,-.53,.026,.234,.028)
    m.box(steel,s*.325,1.258,-.53,.138,.078,.039)
    if(tour)m.box(0x853e23,s*.26,.61,.63,.237,.38,.469)
  }
  m.box(ink,0,.367,0,.35,.135,1.13)
  m.hull(color,[[.427,.15,.054,axle+.09],[.688,.23,-.071,axle+.207],[.788,.181,.04,axle+.16]])
  m.box(ink,0,.777,.319,.46,.106,.81)
  m.drum(steel,2,.226,.304,.45,.069,.81)
  if(scooter)m.hull(color,[[.314,.166,-axle-.066,-.259],[.845,.25,-axle-.121,-.44],[1.034,.176,-axle-.029,-.454]])
  else {
    m.drum(steel,0,0,.509,-.097,.21,.401)
    m.hull(color,[[.69,.157,-.5,-.012],[.877,.218,-.44,.094],[.941,.121,-.335,-.038]])
  }
  m.box(ink,0,1.039,-.51,.858,.064,.082)
  m.drum(ink,2,0,1.013,-axle,.151,.173)
  m.drum(cream,2,0,1.013,-axle-.09,.117,.045)
  m.box(red,0,.685,axle+.21,.237,.086,.037)
  m.end('redPlate',1,0,.468,axle+.249,.298,.111)
  if(id==='courier') {
    m.box(red,0,1.078,.624,.661,.554,.6)
    m.box(saffron,0,1.326,.624,.705,.095,.64)
    m.end('momo',1,0,1.006,.932,.55,.185)
  }
  const jacket=tour?0x533927:scooter?0x7241b4:0xfa7119
  m.hull(jacket,[[.775,.165,-.129,.221],[1.285,.228,-.294,.105],[1.394,.146,-.246,.068]])
  m.drum(ink,1,0,1.421,-.081,.117,.151)
  const shell=tour?saffron:cream
  m.drum(shell,1,0,1.528,-.098,.162,.146,12,.21)
  m.drum(shell,1,0,1.666,-.098,.21,.134,12,.191)
  m.drum(shell,1,0,1.777,-.098,.191,.089,12,.133)
  m.drum(shell,1,0,1.839,-.098,.133,.036,12,.04)
  m.drum(ink,1,0,1.632,-.144,.212,.135,12,.191)
  m.drum(tour?ink:color,1,0,1.538,-.098,.197,.035,12,.207)
  m.drum(ink,1,0,1.471,-.098,.178,.035)
  m.box(chrome,0,1.239,.117,.301,.029,.028)
  m.box(ink,0,1.195,.114,.305,.044,.022)
  for(const s of sides){
    const elbow:Point=[s*.31,1.027,-.229],knee:Point=[s*.233,.719,-.251]
    m.link(jacket,[s*.173,1.271,-.077],elbow,.112,.083)
    m.link(jacket,elbow,[s*.334,1.07,-.508],.086,.064)
    m.drum(ink,0,s*.334,1.047,-.523,.081,.139,8)
    m.link(0x23385a,[s*.136,.864,.083],knee,.122,.097)
    m.link(0x23385a,knee,[s*.214,.428,-.11],.095,.069)
    m.box(ink,s*.21,.445,-.168,.142,.104,.281)
    m.box(cream,s*.21,.401,-.167,.143,.028,.285)
  }
}

function tempo(m:Vehicle) {
  const {w,l,color,spec:{id}}=m,auto=id==='auto',roof=auto?1.84:2.13,y=.96
  m.axles(.274,-l+.33,l*.589,false,true)
  m.hull(color,[[.34,w*.88,-l+.483,l],[.627,w,-l+.146,l],[y,w,-l,l]],.16)
  m.hull(auto?ink:cream,[[roof-.167,w,-l+.276,l],[roof,w-.089,-l+.377,l-.126]])
  m.box(color,0,.528,-l+.265,.391,.095,.51)
  m.box(ink,0,.715,.71,w*1.75,.127,.374)
  m.box(ink,0,1.017,.89,w*1.79,.47,.13)
  const seat=-.344
  m.box(ink,0,.782,seat,.421,.65,.144)
  m.drum(auto?orange:blue,1,0,1.101,seat-.142,.181,.514,10,.214)
  m.drum(0xaa6242,1,0,1.444,seat-.149,.117,.222,10)
  m.drum(ink,1,0,1.534,seat-.149,.127,.09,10,.099)
  m.hull(ink,[[y,w,-l,-l+.36],[roof-.138,w,-l+.297,-l+.37]],.149)
  m.end('glass',-1,0,y,-l-.017,w*1.72,roof-y-.17,.03,.271)
  m.end(id==='auto'?'auto':'safa',-1,0,roof-.297,-l+.177,.737,.157)
  for(const s of sides) {
    m.box(saffron,s*.29,.718,-l+.056,.178,.168,.14)
    m.drum(cream,2,s*.293,.718,-l-.027,.069,.04,10)
    m.box(ink,s*w*.82,1.274,-l+.282,.055,.663,.062)
    m.box(auto?ink:green,s*(w-.054),(roof+.666)/2,l-.059,.116,roof-.696,.113)
    m.link(auto?orange:blue,[s*.147,1.293,seat-.164],[s*.227,1.118,-l+.327],.074,.059)
    m.box(auto?saffron:green,s*w,y-.085,0,.053,.146,1.829*l)
    if(!auto) {
      for(let j=0;j<3;j++) {
        const z=-l*.492+j*l*.49
        m.box(cream,s*(w-.057),1.456,z,.077,1.054,.059)
        m.side('glass',s,w-.064,1.11,z+.029,z+l*.49-.035,.677)
      }
      for(let j=0;j<2;j++)m.box(steel,s*w,1.11+j*.14,.22,.032,.027,l*1.605)
    }
    m.box(red,s*w*.741,.613,l+.018,.139,.164,.035)
  }
  if(auto) {
    m.box(ink,0,1.321,l-.039,w*1.93,.787,.079)
    m.box(ink,0,1.049,.636,1.157,.167,.423)
    m.box(0x6e3024,0,1.186,.846,1.131,.381,.096)
    for(const s of sides) {
      m.box(saffron,s*w*.934,1.142,.544,.051,.053,.743)
      m.box(ink,s*w*.926,1.267,.856,.061,.732,.065)
    }
    m.end('glass',1,0,1.202,l+.008,w*1.347,.326)
  } else {
    m.box(steel,0,.289,l+.14,1.133,.07,.42)
    m.end('safa',1,0,.752,l+.014,1.121,.187)
    for(const s of sides) {
      m.box(green,s*.426,1.112,.457,.309,.145,1.365)
      m.box(ink,s*.431,1.426,.031,.041,.098,1.812)
      m.box(chrome,s*.527,1.336,l+.011,.049,.657,.048)
    }
  }
  m.end('plate',1,0,.471,l+.014,.42,.137)
}

function van(m:Vehicle) {
  const {w,l,color,spec:{id}}=m,tour=id==='tour',medic=id==='medic',parcel=id==='parcel'
  const roof=tour?2.26:medic?2.33:m.spec.height,y=1.112, stripe=medic?red:tour?cream:parcel?orange:blue
  m.axles(.345,-l*.647,l*.637)
  m.hull(color,[[.335,w-.071,-l+.082,l-.094],[.56,w,-l,l],[y,w,-l,l],[roof-.102,w-.049,-l+.473,l-.024],[roof,w-.143,-l+.566,l-.127]])
  m.lights(.724)
  const h=roof-y-.208
  m.end('glass',-1,0,y,-l-.011,w*1.727,h,.054,h*.473/(h+.106))
  const slope=.473/(roof-.102-y)
  m.end(medic?'medic':parcel?'parcel':tour?'tour':'micro',-1,0,roof-.319,-l-.024+slope*(roof-.319-y),1.052,.228,0,.228*slope)
  if(!parcel) {
    for(const s of sides)m.end('glass',1,s*w*.416,y+.073,l+.011,w*.76,h-.07)
  } else m.end('parcel',1,0,y+.29,l+.037,1.27,.354)
  for(const s of sides) {
    m.box(stripe,s*w,1.025,0,.027,.108,1.923*l)
    m.box(tour?orange:ink,s*w,.922,0,.034,.048,1.923*l)
    m.box(steel,s*(w+.054),1.18,-l+.496,.179,.127,.181)
    const panes=parcel?1:tour?5:4
    for(let i=0;i<panes;i++) {
      const front=-l+.557+i*(2*l-.75)/Math.max(panes,4),rear=front+(2*l-.75)/Math.max(panes,4)-.061
      m.side('glass',s,w+.011,y+.045,front,rear,h-.056,w-.021)
    }
    if(parcel)m.side('parcel',s,w-.002,y+.06,-.758,1.521,.721)
    if(medic) {
      m.box(red,s*w*.426,1.515,l+.036,.391,.106,.032)
      m.box(red,s*w*.426,1.515,l+.036,.118,.388,.033)
      m.box(s>0?blue:red,s*.302,roof+.085,-l*.406,.597,.169,.223)
    }
  }
  m.box(stripe,0,1.019,l+.003,w*1.865,.108,.036)
  m.box(steel,0,1.31,l+.014,.04,1.469,.025)
  m.box(ink,0,.946,l+.041,.261,.055,.045)
  m.box(red,0,roof-.085,l-.011,.386,.043,.035)
  if(tour)m.rack(roof,-l+.88,l-.28,6)
}

function coach(m:Vehicle) {
  const {w,l,color,spec:{id}}=m
  const local=id==='local'||id==='hills', greenBus=id==='green', deluxe=id==='deluxe', school=id==='school'
  const roof=local?2.953:greenBus?2.932:m.spec.height, sill=deluxe?1.776:greenBus?1.221:1.474
  const stripe=school?ink:deluxe?saffron:greenBus?0x076346:orange, accent=school?ink:greenBus?0x085131:cream
  m.axles(.416,-l*.636,l*.612)
  m.hull(color,[[.303,w-.115,-l+.043,l-.057],[.595,w,-l,l],[roof-.214,w,-l+.024,l],[roof,w-.141,-l+.146,l-.135]],.128)
  m.lights(.782,'plate',local)
  const top=roof-.268, nose=deluxe?.945:greenBus?.991:1.248
  m.end('glass',-1,0,nose,-l-.025,1.83*w,top-nose)
  m.end('glass',1,0,sill,l+.014,1.79*w,top-sill)
  const route=id==='school'||id==='deluxe'||id==='local'||id==='hills'?id:'green'
  m.end(route,-1,0,top-.315,-l-.038,1.492,.29)
  m.end(route,1,0,top-.322,l+.026,1.264,.277)
  for(const s of sides) {
    const x=s*w*.813
    m.box(ink,x,.911,l+.017,.185,.617,.056)
    for(const [j,c] of [cream,red,orange].entries())m.drum(c,2,x,.734+j*.166,l+.059,.069,.056,8)
    m.link(ink,[s*.268,nose+.052,-l-.039],[s*.704,nose+.139,-l-.039],.019)
    if(deluxe||greenBus) {
      m.box(ink,x,.741,-l-.068,.188,.322,.076)
      for(const dy of [-.074,.074])m.box(cream,x,.741+dy,-l-.112,.117,.064,.033)
    }
  }
  m.box(red,0,roof-.167,l+.055,.542,.046,.026)
  if(id==='hills') {
    m.hull(0x8b273d,[[.351,w*.835,-l-.506,-l+.075],[.745,w*.903,-l-.508,-l+.043],[1.158,w*.716,-l-.373,-l+.012]])
    m.box(ink,0,.736,-l-.513,1.052,.632,.091)
    for(let i=-4;i<=4;i++)m.box(steel,i*.101,.749,-l-.571,.041,.566,.021)
    for(const s of sides) {
      m.drum(ink,2,s*.781,.782,-l-.51,.157,.129)
      m.drum(cream,2,s*.781,.782,-l-.586,.115,.041)
    }
    m.box(ink,0,.448,-l-.599,1.956,.17,.214)
    m.end('plate',-1,0,.386,-l-.709,.504,.129)
  }
  if(local) {
    m.box(ink,0,1.796,-l-.042,.066,1.138,.038)
    m.end('peaks',1,0,1.106,l+.037,1.555,.319)
    m.rack(roof,-l+.563,l-.311,id==='hills'?6:3)
    for(const s of sides)m.box(chrome,.666+.14*s,1.791,l+.069,.033,2.5,.042)
    for(let j=0;j<10;j++)m.box(chrome,.666,.586+j*.266,l+.096,.318,.039,.046)
    if(id==='local')for(const [j,c] of [orange,cream,color,saffron].entries())m.drum(c,2,0,.933,-l-.051-j*.016,.17-j*.038,.027,12)
  } else if(greenBus) {
    m.box(cream,0,roof+.093,.26,1.672,.19,4.21)
    for(const z of [-.777,1.234])m.drum(steel,1,0,roof+.197,z,.491,.044,12)
  } else if(deluxe)m.end('peaks',1,0,1.088,l+.037,1.796,.539)
  else m.end('safe',1,0,1.044,l+.037,1.436,.312)
  for(const s of sides) {
    m.box(stripe,0,roof-.19,l*s,1.831*w,.105,.08)
    m.box(red,s*w*.828,roof-.246,l+.044,.174,.104,.058)
    m.box(ink,s*w,1.806,-l+.144,.171,.387,.176)
    m.box(accent,s*w*.872,roof-.056,0,.118,.113,1.93*l)
    const count=deluxe?6:school?7:greenBus?8:6
    for(let i=0;i<count;i++) {
      const a=-l+.157,span=(-a*2)/count,f=a+i*span,b=f+span-.063
      if(s<0&&(i===0||greenBus&&i===5)) {
        m.box(ink,s*w,1.466,(f+b)/2,.013,2.275,b-f)
        m.side('glass',s,w+.014,.57,f+.049,b-.049,top-.615)
        m.box(chrome,s*(w+.021),1.445,(f+b)/2,.031,2.015,.036)
      } else {
        m.side('glass',s,w+.012,sill,f,b,top-sill)
        if(school||local)m.box(ink,s*(w+.016),sill+.28,(f+b)/2,.036,.04,b-f)
      }
    }
    for(const [i,c] of [stripe,accent,local?red:stripe].entries()) {
      const y=sill-.079-i*.126,x=s*(w+.024),kick=deluxe?.69:0
      if(s>0||!greenBus)m.panel(c,[x,y-.074-(s>0?kick:0),s*(l-.18)],[x,y-.074-(s<0?kick:0),-s*(l-.184)],[x,y+.042-(s<0?kick:0),-s*(l-.184)],[x,y+.042-(s>0?kick:0),s*(l-.18)])
    }
  }
}

function freight(m:Vehicle) {
  const {w,l,color,spec:{id,kind}}=m,heavy=kind==='bus',bed=heavy?1.046:.74
  const cab=-l+(heavy?2.138:id==='utility'?2.513:1.68),roof=heavy?2.781:id==='dairy'?1.90:2.037
  const bottom=heavy?1.562:1.117, trim=heavy?saffron:cream
  const front=cab+.125,end=l-.052,mid=(front+end)/2,depth=end-front
  const plate=id==='fruit'||id==='dairy'||id==='gas'||id==='utility'||id==='freight'||id==='tipper'||id==='tanker'||id==='brick'||id==='cold'?id:'horn'
  m.axles(heavy?.456:.337,-l+(heavy?1.209:.702),l-(heavy?1.025:.695),id==='freight'||id==='tipper')
  m.hull(color,[[.39,w-.064,-l+.071,cab],[.659,w,-l,cab],[bottom,w,-l,cab]])
  m.cabin(bottom,roof,-l+.031,cab,-l+(heavy?.286:.433),cab-.044,id==='utility'?2:1,trim)
  m.lights(heavy?.794:.582,'plate',heavy)
  m.box(ink,0,bed-.103,mid,w*1.964,.182,depth+.116)
  m.box(color,0,bed,mid,w*1.986,.124,depth)
  m.box(heavy?orange:trim,0,bed-.176,l-.04,w*1.91,.069,.094)
  const slope=((heavy?.286:.433)-.031)/(roof-bottom-.095)
  m.end(plate,-1,0,roof-.39,-l+.006+slope*(roof-.39-bottom),1.21,.263,0,.263*slope)
  if(heavy) {
    m.box(ink,0,1.195,-l-.031,w*1.35,.35,.08)
    for(let j=0;j<4;j++)m.box(chrome,0,1.073+j*.077,-l-.075,w*1.245,.025,.013)
    m.box(color,0,roof+.044,-l+.619,w*1.925,.122,1.301)
    m.box(trim,0,1.449,-l-.009,w*1.92,.073,.029)
    m.box(cream,0,.936,-l-.034,w*1.77,.057,.048)
    for(const [j,c] of [cream,red,blue,saffron].entries())m.drum(c,2,0,1.207,-l-.105-j*.017,.152-j*.036,.021,10)
    for(const [j,c] of [cream,saffron,red,cream].entries())m.box(c,0,bed-.004+j*.047,l+.039,w*1.913,.043,.027)
    for(let j=-4;j<=4;j++)m.drum(j%2?cream:red,2,j*.244,roof+.039,-l-.05,.046,.062,8)
    for(const s of sides) {
      m.box(ink,s*w*.838,1.279,-l,.066,1.372,.101)
      m.box(orange,s*w*.852,1.444,-l-.057,.094,.605,.067)
      m.box(steel,s*(w-.291),.677,front+.61,.425,.458,1.152)
      m.box(rubber,s*w*.791,.396,l-.328,.471,.65,.051)
      m.box(ink,s*w*.86,.756,l+.028,.149,.385,.086)
      for(const [j,c] of [red,saffron].entries())m.drum(c,2,s*w*.857,.682+j*.154,l+.081,.063,.032,8)
      for(let j=0;j<6;j++)m.box(j%2?saffron:orange,s*(.12+j*.11),1.493+.02*j,-l-.023,.077,.09,.066)
    }
  }
  switch(id) {
    case 'tanker': {
      m.drum(0xbce1df,2,0,2.01,mid,.987,depth,20)
      for(let j=0;j<4;j++)m.drum(blue,2,0,2.01,front+.167+j*(depth-.334)/3,1.012,.109,20)
      m.drum(ink,1,0,3.023,mid,.364,.21)
      m.drum(blue,2,0,2.01,end+.018,.914,.037,20)
      m.end('tanker',1,0,1.863,end+.042,1.407,.379)
      m.drum(chrome,2,0,1.38,l+.028,.097,.262)
      for(const s of sides)m.side('tanker',s,1.018,1.826,mid-.72,mid+.72,.367)
      return
    }
    case 'cold': case 'freight': {
      const tarp=id==='freight',height=tarp?2.324:3.561,tone=tarp?0x2868ad:cream
      m.hull(tone,[[bed,w,front,end],[height,w,front,end],[height+.061,w-.055,front+.061,end-.061]])
      if(tarp)m.hull(0x156670,[[height,w+.032,front,end],[3.26,w+.045,front,end],[3.71,.676*w,front+.215,end-.148]],.12)
      for(let j=0;j<8;j++){
        const z=front+.086+(depth-.172)*j/7
        for(const s of sides)m.box(tarp?saffron:steel,s*(w+.019),(height+bed)/2,z,.045,height-bed,.075)
        if(tarp){
          const topZ=mid+(z-mid)*.934
          m.box(ink,0,3.722,topZ,1.391*w,.032,.063)
          for(const s of sides){
            m.box(ink,s*(w+.058),2.773,z,.042,.959,.048)
            m.link(ink,[s*(w+.058),3.249,z],[s*w*.69,3.722,topZ],.025)
          }
        }
      }
      if(!tarp){
        for(const s of sides){
          m.side('cold',s,w+.053,1.888,mid-1.425,mid+1.425,.766)
          m.box(steel,s*.714,2.297,end+.025,.048,2.329,.051)
        }
        m.box(ink,0,2.261,end+.009,.038,2.398,.03)
        m.end('cold',1,0,2.481,end+.062,1.378,.403)
      }else {
        m.end('peaks',1,0,2.425,end+.012,1.84,.669)
        for(const s of sides)m.side('peaks',s,w+.03,1.297,mid-1.863,mid+1.863,.857)
        for(const [j,c] of [orange,red,saffron,cream].entries())m.box(c,0,1.914+j*.083,end+.037,w*1.931,.082,.064)
      }
      m.end(tarp?'horn':'farewell',1,0,1.429,end+.072,1.898,.414)
      return
    }
    case 'tipper': case 'brick': {
      const tipper=id==='tipper',height=tipper?2.57:1.57,tone=tipper?0xe9a119:0xa43a1b
      m.hull(tone,[[bed,w-.143,front+.187,end-.182],[height,w,front,end]])
      m.box(tipper?0x9e8874:0xce6736,0,height+.066,mid,w*1.791,.314,depth-.18)
      if(tipper) {
        m.box(saffron,0,height+.236,front,w*2,.447,.116)
        m.box(saffron,0,height+.451,front-.319,w*2,.1,.715)
      } else {
        for(let j=0;j<4;j++) {
          const y=height+.23+j*.123,half=w*(.915-.0125*j)
          m.box(j%2?0xd36a3b:0xb74721,0,y,mid,2*half,.112,depth-.25)
          for(let k=0;k<5;k++)m.box(0x853621,(k-2+(j%2)*.5)*.324,y,end-.124,.018,.112,.013)
          for(const s of sides)for(let k=0;k<9;k++)m.box(0x853621,s*half,y,mid+(k-4-(j%2)*.5)*.375,.013,.112,.022)
        }
        for(const s of sides) {
          m.box(ink,0,height+.671,mid+s*.996,w*1.79,.031,.068)
          for(const edge of sides)m.link(ink,[edge*w,.99,mid+s*.996],[edge*w*.891,height+.682,mid+s*.996],.033)
        }
      }
      for(const s of sides){
        m.box(ink,s*w,height,mid,.082,.08,depth)
        for(let j=0;j<7;j++)m.box(tipper?orange:green,s*(w-.038),(bed+height)/2,front+.094+j*(depth-.188)/6,.143,height-bed,.118)
      }
      m.box(color,0,height-.187,end,.039+1.94*w,.413,.146)
      m.end(tipper?'safe':'brick',1,0,height-.34,end+.081,1.349,.31)
      return
    }
    case 'fruit': {
      for(let j=0;j<3;j++) for(const s of sides) {
        const x=s*w*.454,z=front+depth*(j+.5)/3,h=j===0?1.65:1.342
        m.box(j===1?green:0xb46639,x,(h+bed)*.5,z,.849*w,h-bed,.298*depth)
        for(let n=0;n<4;n++) {
          const px=x+(.158*(n%2?1:-1)),pz=z+(n<2?-.161:.161),c=[0xf83e20,0x81bc22,saffron][j]
          m.drum(c,1,px,h+.061,pz,.119,.141,7,.152)
          m.drum(c,1,px,h+.188,pz,.152,.114,7,.066)
          if(n%2===1)m.link(green,[px,h+.232,pz],[px+.029,h+.306,pz+.071],.046,.007)
        }
      }
      break
    }
    case 'gas': case 'dairy': {
      const gas=id==='gas',r=gas?.241:.204, count=gas?5:4,h=gas?.721:.664
      for(let j=0;j<count;j++)for(let k=-1;k<=1;k++){
        const x=k*w*.574,z=front+depth*(j+.5)/count,c=gas?(j%2?red:0xe34a23):chrome
        m.drum(c,1,x,bed+h/2,z,r,h,8)
        m.drum(c,1,x,bed+h+.071,z,r,.145,8,r*.57)
        m.drum(gas?wine:steel,1,x,bed+h+.195,z,r*.58,.124,8)
      }
      break
    }
    case 'utility': {
      for(const s of sides){
        m.box(steel,s*w*.811,1.442,l-.15,.062,1.925,.063)
        m.box(steel,s*w*.811,1.442,front,.062,1.925,.063)
        m.box(ink,s*.312,2.285,.12,.076,.11,2*l-.434)
      }
      for(const z of [front,l-.15])m.box(steel,0,2.208,z,w*1.728,.073,.075)
      for(let n=0;n<11;n++)m.box(chrome,0,2.304,-l+.438+n*.423,.622,.038,.073)
      m.drum(orange,0,0,1.287,mid,.482,.89,16)
      for(const s of sides)m.drum(0x8d5427,0,s*.485,1.287,mid,.531,.086,12)
    }
  }
  for(const s of sides){
    for(const z of [front,end])m.box(ink,s*w,1.133,z,.05,.797,.046)
    for(let i=0;i<3;i++)m.box(color,s*w,.925+i*.233,mid,.064,.096,depth)
  }
  m.box(color,0,1.036,end,2*w,.452,.102)
  m.end(plate,1,0,.896,end+.059,w*1.388,.291)
}

function barrier() {
  const m=new Parts()
  for (const s of sides) {
    m.box(ink,[s*.865,.067,0],[.392,.134,.496],.032)
    m.box(orange,[s*.865,.412,0],[.146,.681,.141],.021)
    m.box(ink,[s*.865,.795,0],[.159,.152,.164],.027)
    m.rod(saffron,[s*.865,.792,.08],[s*.865,.792,.097],.066,.066,12)
  }
  m.box(red,[0,.467,0],[2.45,.473,.168],.031)
  for(const s of sides)for(let i=-2;i<=2;i++){
    m.put(surface(1,1,(u,v)=>[i*.478+s*(u-.5)*.224+(v-.5)*.218,.467+(v-.5)*.43,s*.0845]),cream)
  }
  return m
}

export function createTraffic() {
  const paintwork=new T.MeshPhongMaterial({map:paintSheet(),vertexColors:true,specular:0x252633,shininess:28})
  const cache=new Map<number,T.Mesh>()
  function vehicle(index:number) {
    const previous=cache.get(index)
    if(previous)return previous
    const spec=fleet[index],m=new Vehicle(spec,paint[spec.id])
    switch(spec.id) {
      case 'scooter': case 'courier': case 'bullet': bike(m);break
      case 'safa': case 'auto': tempo(m);break
      case 'tour': case 'micro': case 'medic': case 'parcel': van(m);break
      case 'green': case 'deluxe': case 'local': case 'hills': case 'school': coach(m);break
      default: if(spec.kind==='taxi')car(m);else freight(m)
    }
    const mesh=m.build(spec,paintwork)
    cache.set(index,mesh)
    return mesh
  }
  return {vehicle,barrier:barrier().build('Roadworks',new T.MeshLambertMaterial({vertexColors:true}))}
}
