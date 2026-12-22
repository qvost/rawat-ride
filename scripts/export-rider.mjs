// Run with node scripts/export-rider.mjs. Requires agent-browser with local Chromium.
// The temporary page bundles the exact runtime rider. No server or uploads needed.
import {execFileSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {build} from 'esbuild'

async function exportRider(T, GLTFExporter, GLTFLoader, createRider, natural) {
  const rider = createRider()
  rider.setNatural(natural)
  const {root} = rider
  const portrait = root.getObjectByName('Portrait')
  if (!portrait) throw Error('Missing portrait mesh')
  const face = portrait.material.map
  await rider.portraitReady
  await face.image.decode()
  face.name = 'Sangam Rawat portrait'
  const joints = []
  root.traverse(node=>{
    node.name=T.PropertyBinding.sanitizeNodeName(node.name)
    joints.push(node)
  })
  const original = root.clone()
  const wheelRadius = root.getObjectByName('Rear_wheel').position.y
  const animations = []
  const home = new Map(joints.map(node=>[node.name,node.quaternion.clone()]))
  const references = []
  for (const [name,seconds,revolutions] of [['Idle',3.3,0],['Ride',1.2,12],['Jump',.86,8],['Bank',2.4,24]]) {
    const frames = Math.round(seconds*60)
    const speed = revolutions*2*Math.PI*wheelRadius/seconds
    const tracks = []
    const times = []
    const poses = joints.map(()=>({position:[],quaternion:[],scale:[]}))
    for (let i=0;i<=frames;i++) {
      const u=i/frames, t=u*seconds
      const steer=name==='Bank'?Math.sin(u*Math.PI*2):0
      const lift=name==='Jump'?4*u*(1-u):0
      rider.update(t,speed,steer,lift)
      root.rotation.set((.5-u)*.65*Math.min(1,lift*4),-steer*.18,-steer*.38,'YXZ')
      root.position.y=lift*2.2
      times.push(t)
      if(i===Math.floor(frames*.25)) {
        root.updateMatrixWorld(true)
        references.push({t,matrices:joints.map(o=>o.matrixWorld.clone())})
      }
      // Avoid antipodal quaternion jumps when a spinning wheel crosses 2 pi.
      joints.forEach((node,j)=>{
        const q=node.quaternion, previous=home.get(node.name)
        if(previous.dot(q)<0) q.set(-q.x,-q.y,-q.z,-q.w)
        previous.copy(q)
        for(const key of ['position','quaternion','scale']) poses[j][key].push(...node[key].toArray())
      })
    }
    joints.forEach((node,j)=>{
      for(const [key,values] of Object.entries(poses[j])) {
        const n=key==='quaternion'?4:3
        const base=original.getObjectByName(node.name)[key].toArray()
        if (values.every((v,i)=>Math.abs(base[i%n]-v)<1e-6)) continue
        // Ease the small idle head turns and suspension noise home for looping.
        if(name!=='Jump' && !node.name.endsWith('_wheel')) {
          const settle=name==='Idle'?24:5
          for(let step=0;step<settle;step++) {
            const blend=T.MathUtils.smoothstep(step,0,settle)
            const offset=(frames-step)*n
            if(n===4) T.Quaternion.slerpFlat(values,offset,values,0,values,offset,blend)
            else for(let k=0;k<n;k++)values[offset+k]=T.MathUtils.lerp(values[k],values[offset+k],blend)
          }
        }
        const Track=n===4 ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack
        tracks.push(new Track(node.name+'.'+key,times,values))
      }
    })
    const clip=new T.AnimationClip(name,seconds,tracks).optimize()
    if (!clip.validate()) throw Error(name+' failed track validation')
    animations.push(clip)
  }
  const bytes=await new GLTFExporter().parseAsync(original,{binary:true,animations})
  const model=await new GLTFLoader().parseAsync(bytes,'')
  const faceMap=model.scene.getObjectByName('Portrait').material.map
  if (faceMap.image.width!==face.image.width || faceMap.image.height!==face.image.height) throw Error('Portrait texture did not reload')
  const mixer=new T.AnimationMixer(model.scene)
  if (model.animations.length!==animations.length) throw Error('Missing clips')
  let maxError=0
  model.animations.forEach((clip,i)=>{
    const {t,matrices}=references[i]
    mixer.stopAllAction()
    mixer.clipAction(clip).play()
    mixer.setTime(t)
    model.scene.updateMatrixWorld(true)
    joints.forEach((node,j)=>{
      const check=model.scene.getObjectByName(node.name).matrixWorld.elements
      check.forEach((v,k)=>{maxError=Math.max(maxError,Math.abs(v-matrices[j].elements[k]))})
    })
  })
  if(!(maxError<.0001))throw Error('Reloaded pose drifted by '+maxError)
  mixer.stopAllAction()
  let meshes=0, triangles=0
  model.scene.traverse(obj=>{
    if(!obj.isMesh)return
    meshes++
    triangles+=(obj.geometry.index?.count ?? obj.geometry.attributes.position.count)/3
    for(const attr of Object.values(obj.geometry.attributes))if(!attr.array.every(Number.isFinite))throw Error('Invalid mesh data')
  })
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(1920,1050)
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,640/1050,.02,40)
  const sun=new T.DirectionalLight(0xffefd9,1.8), rim=new T.DirectionalLight(0x9cdbff,1.4)
  sun.position.set(-5,6,-4)
  rim.position.set(3,5,4)
  scene.add(model.scene,sun,rim,new T.HemisphereLight(0xfafaff,0xffc9c2,1.78))
  scene.background=new T.Color(0xc1e5f8)
  renderer.setScissorTest(true)
  for(const [i,[x,y,z]] of [[-3.08,2.27,-6.22],[-7.89,2,-.45],[2.8,3.21,5.67]].entries()) {
    camera.position.set(x,y,z)
    camera.lookAt(0,1.11,0)
    renderer.setScissor(i*640,0,640,1050)
    renderer.setViewport(i*640,0,640,1050)
    renderer.render(scene,camera)
  }
  const download=(id,blob)=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.id=id
    a.download=id
    a.textContent=id
    document.body.append(a)
  }
  download('glb',new Blob([bytes],{type:'model/gltf-binary'}))
  download('jpg',await new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/jpeg',.95)))
  return {meshes,triangles,nodes:joints.length,clips:model.animations.map(clip=>clip.name),maxError,bytes:bytes.byteLength}
}

const project=fileURLToPath(new URL('../',import.meta.url))
const natural=process.argv.includes('--natural')
const suffix=natural?'-natural':''
const temp=mkdtempSync(join(tmpdir(),'rawat-export-'))
const file=join(temp,'index.html')
const cli=(...args)=>execFileSync('agent-browser',['--session','rawat-export-'+process.pid,...args],{encoding:'utf8'}).trim()
try {
  await build({stdin:{contents:[
    "import * as T from 'three'",
    "import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'",
    "import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'",
    "import {createRider} from './src/rider.ts'",
    exportRider.toString(),
    'exportRider(T,GLTFExporter,GLTFLoader,createRider,'+natural+').then(result=>window.report=result).catch(error=>window.report={error:String(error)})'
].join(String.fromCharCode(10)),resolveDir:project},bundle:true,loader:{".jpg":"dataurl"},outfile:join(temp,"export.js")})
  writeFileSync(file,'<body><script src="export.js"></script>')
  cli('--allow-file-access','--args','--enable-unsafe-swiftshader','open',pathToFileURL(file).href)
  cli('wait','--fn','!!window.report')
  const report=JSON.parse(cli('eval','window.report'))
  if(report.error) throw Error(report.error)
  cli('download','#glb',join(temp,'rawat.glb'))
  cli('download','#jpg',join(temp,'model.jpg'))
  const glb=readFileSync(join(temp,'rawat.glb'))
  if(glb.byteLength!==report.bytes || glb.toString('ascii',0,4)!=='glTF') throw Error('Incomplete binary')
  const manifest=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
  if(!manifest.images?.length || manifest.images.some(i=>i.bufferView===undefined)||manifest.buffers.some(b=>b.uri)) throw Error('Missing or external asset')
  for (const dir of ['models','checks']) mkdirSync(join(project,dir),{recursive:true})
  writeFileSync(join(project,'models/rawat'+suffix+'.glb'),glb)
  writeFileSync(join(project,'checks/model'+suffix+'.jpg'),readFileSync(join(temp,'model.jpg')))
  console.log(report)
} finally {
  cli('close')
  rmSync(temp,{recursive:true,force:true})
}
