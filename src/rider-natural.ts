import * as T from 'three'
import { Parts, type Point, surface, vec } from './rider-geometry'

const coat=0xf4f6fd, seam=0xd2d8e7, fold=0xe3e8f3, tee=0x181924, strap=0x19233a
const skin=0xc98260, wool=0x686973, canvas=0xb79a79, sole=0xe7dac3

function jacket(material:T.Material) {
  const m=new Parts()
  m.loft(coat,[[-.046,.217,.164],[.006,.235,.174],[.065,.223,.17],[.11,.216,.16],
    [.13,.219,.166],[.149,.208,.162],[.24,.21,.173],[.365,.241,.167],[.47,.255,.157],
    [.523,.251,.145],[.566,.187,.127],[.609,.097,.085],[.613,0,0]])
  m.loft(skin,[[.5,.093,.089],[.623,.073,.073],[.744,.077,.08],[.814,.088,.084]])
  m.loft(tee,[[.573,.112,.128],[.613,.095,.091],[.617,.073,.072]])
  // The black shirt and rolled, notched lapels sit on the curved chest panel.
  m.put(surface(12,16,(u,v)=>[(.5-u)*.181*v,.258+.337*v+.015*(2*u-1)**2*v,-.176+.07*v**8+.023*(2*u-1)**2*v]),tee)
  for(const s of [-1,1]) {
    const notch=[[.175,.001,.001,-.168],[.266,.014,.043,-.179],[.43,.065,.123,-.17],
      [.492,.084,.144,-.162],[.51,.088,.116,-.153],[.535,.093,.135,-.142],
      [.576,.091,.12,-.103],[.61,.077,.103,-.061],[.625,.075,.098,.013]]
    m.put(surface(8,notch.length-1,(u,v)=>{
      const [y,start,end,z]=notch[Math.round(v*(notch.length-1))]
      const a=s===1?1-u:u
      return [s*T.MathUtils.lerp(start,end,a),y,z+.008*a-.01*Math.sin(a*Math.PI)]
    }),fold)
    m.rod(strap,[s*.165,.265,-.114],[s*.18,.534,-.116],.025,.034,12)
    m.rod(strap,[s*.165,.265,-.114],[s*.219,.15,-.024],.025,.024,12)
    m.rod(strap,[s*.219,.15,-.024],[s*.196,.122,.173],.024,.023,12)
    m.oval(strap,[s*.177,.53,.023],[.035,.052,.186])
    m.box(0x8190ab,[s*.168,.367,-.145],[.072,.042,.012],.005)
    m.box(strap,[s*.168,.368,-.153],[.049,.021,.008],.003)
  }
  m.box(seam,[.005,.11,-.166],[.01,.22,.01],.003)
  for(const y of [.056,.181]) m.oval(0xe0decb,[.004,y,-.17],[.011,.011,.006])
  m.box(fold,[.118,.282,-.147],[.102,.109,.011],.004,[0,-.24,0])
  m.box(seam,[.118,.336,-.148],[.106,.012,.015],.003,[0,-.24,0])
  for(const x of [.099,.119]) m.rod(x<.1?0x255aac:0x2b3146,[x,.334,-.153],[x,.381,-.154],.005)
  return m.build('Lab coat',material)
}

// Sweep the pinstripes in one continuous bend from thigh to ankle.
function trousers(material:T.Material) {
  const m=new Parts()
  m.oval(coat,[0,1.016,.204],[.241,.13,.196])
  for(const s of [-1,1]) {
    const sections=[
      [.119,1.018,.227,.127],[.187,.991,.103,.134],[.269,.941,-.011,.122],
      [.322,.889,-.104,.111],[.342,.854,-.151,.109],[.352,.833,-.184,.112],
      [.357,.803,-.193,.105],[.36,.768,-.177,.097],[.363,.734,-.132,.104],
      [.365,.698,-.069,.095],[.364,.63,.009,.088],[.366,.593,.077,.081],
      [.366,.575,.102,.087],[.366,.554,.121,.082],[.366,.55,.128,.073]
    ]
    const centers=sections.map(([x,y,z])=>new T.Vector3(x*s,y,z))
    const rows=centers.map((center,i)=>{
      const tangent=(centers[i+1]??center).clone().sub(centers[i-1]??center).normalize()
      const front=tangent.clone().cross(new T.Vector3(s,0,0)).normalize()
      const outer=front.clone().cross(tangent)
      return (a:number,extra=0):Point=>{
        const radius=sections[i][3]+extra+.002*Math.cos(9*a+i*.36)
        return center.clone().addScaledVector(outer,Math.cos(a)*radius).addScaledVector(front,Math.sin(a)*radius).toArray()
      }
    })
    m.put(surface(40,rows.length-1,(u,v)=>rows[Math.round(v*(rows.length-1))](u*Math.PI*2),true),wool)
    for(let i=0;i<30;i++) {
      m.put(surface(1,rows.length-1,(u,v)=>rows[Math.round(v*(rows.length-1))]((i+u*.14)*Math.PI/15,.001)),0xc2c0c0)
    }
    // Tails of the coat drape over each thigh, with a stitched lower hem.
    for(const hem of [false,true]) {
      m.put(surface(24,4,(u,v)=>{
        const i=hem?3+v*.1:v*3
        const angle=(u-.5)*3.94-s*.53
        const a=rows[Math.floor(i)](angle,.012), b=rows[Math.ceil(i)](angle,.012)
        return vec(a).lerp(vec(b),i%1).toArray()
      }),hem?seam:coat)
    }
    const x=.367*s
    m.box(sole,[x,.437,.064],[.145,.042,.338],.019)
    m.box(0xcfba9d,[x,.455,.064],[.148,.018,.338],.008)
    m.box(canvas,[x,.491,.068],[.145,.078,.325],.032)
    m.oval(0xe2cfb0,[x,.496,-.042],[.067,.035,.063])
    m.oval(canvas,[x,.526,.142],[.075,.068,.093])
    m.box(sole,[x,.529,.023],[.089,.022,.125],.01,[-.38,0,0])
    m.box(sole,[x+s*.071,.5,.107],[.008,.032,.132],.003,[-.32,0,0])
    m.box(0x9a775d,[x,.518,.226],[.091,.042,.022],.009)
    for(let i=0;i<4;i++) m.rod(0xfff9de,[x-.044,.534+.009*i,-.017+.023*i],[x+.044,.534+.009*i,-.017+.023*i],.004)
  }
  return m.build('Seated legs and high tops',material)
}

function sleeves(s:number,material:T.Material) {
  const upper=new Parts(), lower=new Parts(), hand=new Parts()
  upper.loft(coat,[[-.235,0,0],[-.2,.045,.044],[-.11,.084,.081],[0,.098,.093],
    [.177,.096,.096],[.34,.086,.092],[.615,.082,.083],[.686,.086,.087],
    [.73,.08,.081],[.786,.084,.084],[.838,.075,.076],[.96,.075,.072],[1,.07,.065]])
  lower.oval(fold,[0,0,0],[.077,.194,.075])
  lower.loft(coat,[[0,.072,.071],[.12,.08,.082],[.174,.074,.078],[.212,.078,.082],
    [.27,.071,.074],[.33,.075,.073],[.698,.059,.061],[.733,.063,.064],[.83,.055,.055]])
  lower.loft(fold,[[.764,.061,.06],[.835,.06,.057],[.84,.043,.04]])
  lower.rod(skin,[0,.82,0],[0,1,0],.044,.043,16)
  hand.oval(skin,[0,.028,.009],[.072,.045,.064])
  hand.oval(skin,[-s*.041,-.006,.032],[.026,.037,.05],[-.35,0,0])
  for(let i=0;i<4;i++) {
    const x=s*(i-1.5)*.031, z=.23*s*x, top=.044-.005*Math.abs(i-1)
    hand.oval(skin,[x,top,z-.026],[.018,.024,.031],[-.46,0,0])
    hand.oval(skin,[x,.008,z-.045],[.016,.04,.019],[-.1,0,0])
    hand.oval(0xd79876,[x,-.019,z-.057],[.009,.011,.005],[.3,0,0])
  }
  return {sleeve:upper.build('Sleeve',material),forearm:lower.build('Cuff',material),hand:hand.build('Hand',material)}
}

export function naturalOutfit(material:T.Material) {
  return {jacket:jacket(material),trousers:trousers(material),arms:[sleeves(-1,material),sleeves(1,material)]}
}
