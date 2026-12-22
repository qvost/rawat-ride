import * as T from 'three'
import { Parts, type Point, surface } from './rider-geometry'

const ink=0x152039, glass=0x205075, sky=0x478aac, rubber=0x1e2030, silver=0xb2c3ce
const cream=0xfffae9, saffron=0xffbc00, orange=0xfa6212, red=0xfb1d27, wine=0x8c1430
const teal=0x0bb9be, deep=0x07516d
const sides=[-1,1]

class Vehicle extends Parts {
  constructor(readonly x:number, readonly z:number, radius:number, axle:number) {
    super()
    this.box(ink,[0,radius+.084,0],[x*1.81,.19,z*1.915],.044)
    for(const s of sides) for(const end of sides) {
      const p=(width:number): Point=>[s*(x+width),radius,end*axle]
      this.rod(rubber,p(-.24),p(.01),radius,radius,20)
      this.rod(ink,p(.01),p(.038),radius,radius*.9,18)
      this.rod(silver,p(.038),p(.046),radius*.635,radius*.63,14)
      this.rod(ink,p(.045),p(.057),radius*.406,radius*.375,10)
      this.rod(silver,p(.056),p(.071),radius*.202,radius*.202,6)
    }
  }

  bumper(h:number) {
    const {x,z}=this
    this.box(ink,[0,h,z-.041],[x*2,.197,.115],.044)
    this.box(silver,[0,h+.097,z-.03],[1.99*x,.036,.128])
    this.box(wine,[0,h+.189,z-.013],[.476,.178,.047],.011)
    for(let i=-2;i<=2;i++) this.box(cream,[i*.074,h+.185,z+.013],[i===0?.027:.047,.067,.008])
    for(const s of sides) {
      this.box(red,[x*.798*s,h,z+.013],[.158,.042,.012])
      this.box(cream,[x*.78*s,h+.207,-z+.026],[.346,.154,.064],.026)
    }
    this.box(ink,[0,h+.2,-z+.016],[x,.199,.068],.031)
    this.box(silver,[0,h+.199,-z-.02],[x*.92,.04,.015])
  }

  window(x:number,y:number,z:number,w:number,h:number,angle=0) {
    const coord=(d:number): Point=>[x+d*Math.sin(angle),y,z+d*Math.cos(angle)]
    this.box(ink,coord(0),[w,h,.055],.022,[0,angle,0])
    this.box(glass,coord(.024),[w-.075,h-.072,.032],0,[0,angle,0])
    this.box(sky,coord(.041),[w-.093,h*.299,.006],0,[0,angle,0])
    this.box(0x85c0d6,coord(.045),[w-.093,h*.037,.005],0,[0,angle,0])
  }
}

function taxi() {
  const m=new Vehicle(.95,1.816,.313,1.163)
  m.box(cream,[0,.616,0],[1.89,.623,3.619],.116)
  m.box(saffron,[0,.738,.023],[1.902,.149,3.59],.068)
  m.box(ink,[0,1.077,.216],[1.752,.584,2.756],.167)
  m.box(cream,[0,1.338,.289],[1.67,.117,2.437],.051)
  m.box(cream,[0,1.11,1.613],[1.717,.648,.19],.075,[-.35,0,0])
  m.box(glass,[0,1.124,1.702],[1.481,.423,.058],.025,[-.35,0,0])
  m.box(sky,[0,1.217,1.704],[1.452,.131,.01],0,[-.35,0,0])
  m.box(ink,[0,.985,1.795],[.697,.028,.029],0,[0,0,.107])
  m.box(glass,[0,1.13,-1.173],[1.564,.714,.056],.026,[.746,0,0])
  m.box(cream,[0,1.352,1.523],[1.643,.071,.22],.027)
  m.box(red,[0,1.337,1.63],[.47,.031,.01])
  m.bumper(.431)
  for(const s of sides) {
    m.box(cream,[s*.82,1.11,-1.177],[.088,.716,.118],.033,[.746,0,0])
    for (const z of [-.392,.861]) {
      m.box(glass,[s*.875,1.126,z],[.013,.353,1.118])
      m.box(sky,[s*.884,1.233,z],[.013,.117,1.118])
      m.box(ink,[s*.952,.84,z+.385],[.017,.046,.192])
    }
    m.box(cream,[s*.874,1.099,.236],[.038,.409,.1])
    m.box(saffron,[s*.967,.981,-.863],[.129,.111,.177],.044)
    m.box(wine,[s*.715,.752,1.79],[.423,.246,.091],.037)
    m.box(red,[s*.722,.784,1.837],[.376,.117,.023])
    m.box(cream,[s*.67,.689,1.838],[.225,.042,.024])
    for(let i=0;i<10;i++)m.box(ink,[s*.951,.699+.072*(i%2),-.678+.148*i],[.008,.075,.147])
  }
  m.box(ink,[0,.832,1.812],[.569,.049,.026])
  m.box(ink,[0,1.403,.149],[.677,.036,.282],.017)
  m.box(saffron,[0,1.481,.149],[.642,.156,.263],.029)
  // Small raised TAXI lettering stays legible without a texture atlas.
  const stroke=(x:number,y:number,w:number,h:number,a=0)=>m.box(ink,[x,1.48+y,.283],[w,h,.01],0,[0,0,a])
  stroke(-.208,.044,.116,.021); stroke(-.208,0,.024,.108)
  stroke(-.096,0,.024,.109,-.368); stroke(-.055,0,.024,.109,.368); stroke(-.076,-.013,.062,.021)
  for(const s of sides) stroke(.079,0,.026,.129,s*.638)
  stroke(.209,0,.027,.108)
  return m
}

function van() {
  const m=new Vehicle(1.027,1.961,.359,1.304)
  m.box(orange,[0,.768,0],[2.057,.749,3.917],.092)
  m.box(saffron,[0,1.524,.19],[2.051,1.732,3.519],.147)
  m.box(saffron,[0,1.056,-1.67],[2.008,.529,.526],.106)
  m.window(0,1.759,-1.575,1.856,.94,Math.PI)
  m.bumper(.506)
  m.box(orange,[0,1.55,1.95],[.037,1.51,.023])
  m.box(cream,[0,.924,1.966],[1.49,.052,.014])
  for(let i=0;i<3;i++)m.box(cream,[-.517+.112*i,1.182,1.968],[.066,.242,.012],0,[0,0,-.36])
  m.box(ink,[.123,1.209,1.965],[.163,.073,.024],.011)
  m.box(red,[0,2.293,1.944],[.436,.062,.035])
  for(const s of sides) {
    m.window(s*1.019,1.741,-1.027,.879,.846,s*Math.PI/2)
    m.window(s*.408,1.769,1.951,.711,.676)
    m.box(ink,[s*.855,.977,1.937],[.218,.634,.074],.028)
    m.box(red,[s*.855,1.084,1.977],[.168,.33,.028])
    m.box(cream,[s*.855,.875,1.977],[.168,.063,.027])
    m.box(orange,[s*.855,.767,1.977],[.168,.102,.026])
    m.box(cream,[s*1.024,1.156,.117],[.021,.165,3.319])
    m.box(orange,[s*1.022,1.737,.613],[.026,.71,1.299],.012)
    for(let i=0;i<3;i++)m.box(cream,[s*1.039,1.73,.352+.243*i],[.016,.471,.116],0,[.379,0,0])
    for(let i=0;i<2;i++)m.box(silver,[s*.781,1.345+.654*i,1.958],[.099,.086,.043])
  }
  return m
}

function bus() {
  const m=new Vehicle(1.204,3.353,.464,2.165)
  m.box(teal,[0,1.671,0],[2.396,2.534,6.69],.144)
  m.box(deep,[0,.696,0],[2.412,.411,6.629],.079)
  m.box(cream,[0,2.857,0],[2.409,.199,6.655],.084)
  m.box(orange,[0,2.743,0],[2.416,.066,6.592])
  m.bumper(.545)
  m.window(0,2.15,3.335,2.09,.96)
  m.window(0,2.056,-3.334,2.164,1.193,Math.PI)
  m.box(deep,[0,2.144,3.383],[.055,.94,.035])
  for(const s of sides) {
    for(let i=0;i<7;i++)m.window(s*1.194,2.141,-2.697+.898*i,.84,.928,s*Math.PI/2)
    for (const [color,h] of [[cream,1.462],[orange,1.344],[red,1.226],[deep,1.108]] as const) {
      m.box(color,[s*1.2,h,0],[.031,.118,6.634])
      m.box(color,[s*.576,h,3.344],[1.154,.118,.031])
    }
    m.box(ink,[s*.991,1.07,3.351],[.255,.715,.074],.034)
    for(const [i,c] of [red,cream,orange].entries()) {
      m.rod(c,[s*.99,.862+i*.204,3.38],[s*.99,.862+i*.204,3.41],.085,.081,12)
    }
    m.box(red,[s*.873,2.829,3.34],[.258,.078,.032])
    m.box(silver,[s*.734,1.73,3.399],[.036,2.53,.03])
    m.box(ink,[s*.968,3.067,0],[.042,.042,5.574])
    for(let i=0;i<5;i++)m.box(ink,[s*.968,3.01,-2.747+1.369*i],[.041,.156,.043])
  }
  for (const s of sides) {
    m.box(silver,[s*.467,1.755,3.405],[.031,2.435,.024])
    for(let i=0;i<9;i++)m.box(silver,[s*.6,.847+i*.258,3.412],[.277,.022,.024])
  }
  for (const s of sides) m.box(ink,[0,3.068,s*2.762],[1.96,.042,.043])
  for (const [i,c] of [orange,0x176199,0xe22146,0x4f3e97,saffron].entries()) {
    const x=(i%2===0?-.503:.454), z=-1.902+i*.984
    m.box(c,[x,3.135,z],[.749,.37,1.421],.108)
    for(const s of sides)m.box(ink,[x,3.135,z+s*.392],[.764,.377,.057],.023)
  }
  // Concentric painted rosette on the engine hatch.
  for(const [i,c] of [deep,cream,red,saffron,teal].entries()) {
    m.rod(c,[0,1.29,3.352+i*.008],[0,1.29,3.361+i*.008],.34-i*.06,.34-i*.06,12)
  }
  return m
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
  const material=new T.MeshLambertMaterial({vertexColors:true})
  return {
    taxi:taxi().build('Taxi',material),
    van:van().build('Delivery van',material),
    bus:bus().build('Bus',material),
    barrier:barrier().build('Roadworks',material),
  }
}
