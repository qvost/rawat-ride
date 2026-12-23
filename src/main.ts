import {GameAudio} from './audio'
import {pickLine, type VoiceId} from './lines'
import {createSoundboard} from './soundboard'
import {paints, Progress, trialPaint} from './progress'
import {Ride, maxCharge, boostSeconds, trialDrops, type Course, type EventName, type Item} from './ride'
import {createWorld} from './world'

const el=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
const text=(id:string,value:string|number)=>{
  const node=document.getElementById(id)!
  if(node.textContent!==String(value))node.textContent=String(value)
}
const listen=(selector:string,onClick:()=>void)=>{
  document.querySelectorAll<HTMLButtonElement>(selector).forEach(button=>button.addEventListener('click',onClick))
}
const number=new Intl.NumberFormat('en-US').format
const seconds=(ms:number)=>(ms/1000).toFixed(2)+'s'
const save=new Progress()
const audio=new GameAudio()
const board=createSoundboard(audio,save)
const canvas=el<HTMLCanvasElement>('#track')
const touch=matchMedia('(pointer:coarse), (max-width:800px), (max-aspect-ratio:92/100)')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const panel={about:el<HTMLDialogElement>('#about'),help:el<HTMLDialogElement>('#how'),soundboard:el<HTMLDialogElement>('#voices'),pause:el<HTMLDialogElement>('#break'),end:el<HTMLDialogElement>('#results')}
type Mode='menu'|'garage'|'play'|keyof typeof panel
let mode:Mode='menu', previous:'menu'|'garage'='menu'
let ride=new Ride()
let gesture:{x:number,y:number,id:number}|null=null
let turn=0, goal=0, selection=0, last=0, targetTime=0, nextQuip=0
let closeUp=false, zoom=0
let world:ReturnType<typeof createWorld>
const prompt=el('#prompt'), impact=el('#impact'), boost=el<HTMLButtonElement>('#power')
const life=el('.health'), horn=el('#horn')
const scoreboard=el('.scoreboard'), mult=el('#mult'), fill=el('#fill')
const paintMenu=el('.paint-menu')
const logo=el('#home h1'), actions=el('#home .actions')
life.append(life.children[0].cloneNode(true),life.children[0].cloneNode(true))
const formatHealth=()=>{
  for(let i=0;i<3;i++) life.children[i].classList.toggle('lost',i>=ride.hearts)
  life.setAttribute('aria-label',ride.hearts+' hearts')
}
function announce(message:string, tone='good', seconds=1.25) {
  targetTime=ride.time+seconds
  prompt.dataset.tone=tone
  prompt.textContent=message
  prompt.hidden=false
  if(!reduced.matches) for(const a of prompt.getAnimations()){ a.currentTime=0;a.play() }
}
function syncHud() {
  const live=ride.boost>0
  const trial=ride.course==='trial'
  text('points',trial?Math.ceil(ride.remaining)+'s':number(ride.score))
  scoreboard.classList.toggle('urgent',trial && ride.remaining<=10)
  text('coins',ride.coins)
  text('drops',trial?ride.deliveries+'/'+trialDrops:ride.deliveries)
  text('km',Math.round(3.6*ride.speed))
  const hideMult=trial||ride.streak===0
  if(mult.hidden!==hideMult)mult.hidden=hideMult
  text('mult','×'+ride.multiplier)
  horn.classList.toggle('on',audio.speaking===save.horn)
  const disabled=!ride.ready
  if(boost.disabled!==disabled)boost.disabled=disabled
  boost.classList.toggle('live',live)
  boost.classList.toggle('kakro',ride.kakroPower)
  text('powerText',ride.kakroPower?'Kakro!':live ? 'Rush!' : ride.ready ? touch.matches ? 'Boost!' : 'Shift' : 'Boost')
  fill.style.scale=String(live ? ride.boost/boostSeconds : ride.charge/maxCharge)+' 1'
  if(!prompt.hidden && ride.time>=targetTime)prompt.hidden=true
}
function setSound(muted:boolean) {
  save.muted=muted
  audio.setMuted(muted)
  const node=el('#sound')
  node.classList.toggle('muted',muted)
  node.title=muted?'Unmute':'Mute'
  node.setAttribute('aria-label',node.title)
}
function toggleSound() {
  setSound(!save.muted)
  audio.resume()
  audio.sfx('click')
  save.save()
}
function show(to:Mode) {
  const active=el<HTMLDialogElement>('dialog[open]')
  if(active)active.close()
  if(mode==='soundboard')audio.setMuted(save.muted)
  if(to==='soundboard')previous=mode==='garage'?'garage':'menu'
  if(mode!==to)requestFrame()
  mode=to
  last=performance.now()
  document.body.dataset.mode=mode
  const base=mode==='soundboard'?previous:mode==='help'||mode==='about'?'menu':mode
  el('#home').hidden=base!=='menu'
  el('#paintShop').hidden=base!=='garage'
  el('#hud').hidden=base!=='play'
  el('.options').hidden=mode==='pause'||mode==='end'
  audio.mode(mode==='play'||mode==='pause'||mode==='end'||mode==='soundboard'?mode:'menu')
  if(mode==='soundboard')board.open()
  if(mode==='menu') {
    turn=goal=0
    world.rider.setPaint(paints[save.paint].color)
    text('best',number(save.best))
  }
  if(mode==='garage') selectPaint(selection)
  if(mode!=='play'&&mode!=='garage'&&mode!=='menu')panel[mode].showModal()
}
function cancelGesture() {
  if(gesture && canvas.hasPointerCapture(gesture.id))canvas.releasePointerCapture(gesture.id)
  gesture=null
}
function start(course:Course='endless') {
  if(graphicsLost)return
  cancelGesture()
  if(mode==='pause')save.collect(ride)
  world.reset()
  ride=new Ride(feedback,undefined,course)
  document.body.dataset.course=course
  nextQuip=0
  targetTime=0
  impact.hidden=true
  world.rider.setPaint(paints[save.paint].color)
  formatHealth()
  syncHud()
  show('play')
  audio.resume()
  audio.sfx('start')
  audio.voice(course==='trial'||save.runs%2===0?'test-ride':'start',true)
  if(course==='trial')announce(save.bestTimeMs?'5 drops · Beat '+seconds(save.bestTimeMs):'5 deliveries in 60s!', 'good',2.45)
  else if(!save.runs)announce(touch.matches?'Swipe to steer':'Steer with ← and →','',2.25)
}
function pause() {
  if(mode!=='play')return
  cancelGesture()
  el('#trialInfo').hidden=ride.course!=='trial'
  text('trialInfo',ride.deliveries+' of '+trialDrops+' delivered, '+Math.ceil(ride.remaining)+'s left'+(save.bestTimeMs?' · Best '+seconds(save.bestTimeMs):''))
  show('pause')
}
function resume() {
  if(mode!=='pause'||graphicsLost)return
  show('play')
  audio.resume()
}
function exit() {
  if(mode==='pause')save.collect(ride)
  show('menu')
}
function finish() {
  const best=ride.score>save.best
  const trial=ride.course==='trial'
  const firstWin=ride.won&&!save.bestTimeMs
  const faster=firstWin||Math.round(ride.time*1000)<save.bestTimeMs
  save.collect(ride)
  show('end')
  audio.sfx('finish')
  audio.voice(ride.won?'finally':save.runs%2?'bye':'love',true)
  text('endTitle',ride.won?'Back in time!':trial&&ride.hearts?"Time's up!":'Bye, tata gang!')
  text('distance',number(Math.floor(ride.meters))+' m')
  text('earned',ride.coins)
  text('delivered',ride.deliveries)
  if(trial){
    text('score',ride.won?seconds(Math.round(ride.time*1000)):ride.deliveries+'/'+trialDrops)
    text('recordScore',ride.won&&faster?'New best time!':save.bestTimeMs?'Best '+seconds(save.bestTimeMs):'Deliveries in 60 seconds')
    text('recap',firstWin?'You unlocked Test ride violet in the garage.':ride.won?'Sir, I even brought it back early.':ride.hearts?'Sir, can I keep the bike for one more minute?':'Sir, it came like that.')
    return
  }
  text('score',number(ride.score))
  text('recordScore',best?'New best!':'Best '+number(save.best))
  const plural=(n:number,word:string)=>n+' '+word+(n===1?'':'s')
  text('recap',ride.smashes && ride.kakros ? plural(ride.kakros,'kakro')+' eaten. '+plural(ride.smashes,'vehicle')+' sent into orbit.' : ride.smashes ? plural(ride.smashes,'vehicle')+' sent into orbit.' : ride.stunts ? plural(ride.stunts,'backflip')+'. Still no brakes.' : ride.deliveries ? 'Deliveries done. Bike chai khai?' : 'Sir, can I get one more test ride?')
}
const lastLine=new Map<VoiceId,VoiceId>()
function quip(ids:VoiceId[], priority=false) {
  if(save.muted || (!priority && (ride.time<nextQuip || audio.requestedVoice)))return
  const line=pickLine(ids,lastLine.get(ids[0]))
  lastLine.set(ids[0],line)
  audio.voice(line,priority)
  nextQuip=ride.time+3
}
function feedback(name:EventName,item?:Item) {
  world.event(name,ride,item)
  switch(name) {
    case 'coin': audio.sfx('coin');break
    case 'jump': audio.sfx('jump');break
    case 'flip':
      quip(['hold','surprise'])
      if(prompt.hidden)announce('Backflip!', 'good',.75)
      break
    case 'ready':
      announce(touch.matches ? 'Tap boost!' : 'Shift to boost!', 'good',1.5)
      audio.sfx('shield')
      break
    case 'boost':
      announce('Pickup ta babal!', 'rush')
      audio.sfx('boost')
      quip(['pickup','boost'],true)
      break
    case 'kakra':
      announce('Kakro rockets!', 'rush',1.5)
      audio.sfx('boost')
      quip(['kakra-original'],true)
      break
    case 'delivery': {
      if(ride.won)break
      const best=save.splitsMs[ride.deliveries-1]
      const gap=ride.splitsMs[ride.deliveries-1]-best
      const delta=!best?'delivered!':gap===0?'level':seconds(Math.abs(gap))+(gap<0?' ahead':' behind')
      announce(ride.course==='trial'?ride.deliveries+'/'+trialDrops+' '+delta:'Delivered!  ×'+ride.multiplier,'rush',1.45)
      audio.sfx('delivery')
      formatHealth()
      if(ride.course==='trial' && ride.deliveries===trialDrops-1)quip(['almost'],true)
      else quip(['delivery','finish','caught'])
      break
    }
    case 'miss':
      announce('Missed the clinic', 'bad',1)
      quip(['impossible','shame','why'])
      break
    case 'near':
    case 'clear': {
      const trick=ride.flipDuration && name==='clear'
      const message=trick?'Backflip!':name==='near'?'Too close!':'Clean jump!'
      announce(ride.course==='trial'?message:message+' +'+(trick?150:50)*ride.multiplier,'good',.93)
      audio.sfx('near')
      if(name==='near' && item?.kind==='taxi')quip(['taxi','oi'])
      else quip(name==='clear'?['near','start','hold']:['para','near','surprise'])
      break
    }
    case 'smash':
      if(prompt.hidden)announce(ride.kakroPower?'Kakro airlines!':ride.course==='trial'?'Side, please!':'Side, please! +'+60*ride.multiplier,'good',.85)
      audio.sfx('hit')
      break
    case 'hit':
      formatHealth()
      audio.sfx('hit')
      if(ride.hearts) {
        announce(ride.hearts===1?'Last heart!':'Brake chhaina!', 'bad')
        quip(ride.hearts===2?['para','condition','shame']:['brake','hit','impossible'],true)
        if(!reduced.matches){impact.hidden=false;for(const a of impact.getAnimations()){a.currentTime=0;a.play()}}
      }
      break
    case 'finish':finish();break
  }
}

const swatches=paints.map((p,i)=>{
  const button=document.createElement('button')
  button.style.backgroundColor='#'+p.color.toString(16).padStart(6,'0')
  button.setAttribute('aria-label',p.name)
  button.addEventListener('click',()=>selectPaint(i))
  el('.swatches').append(button)
  return button
})
function selectPaint(index:number) {
  selection=index
  const chosen=paints[index]
  world.rider.setPaint(chosen.color)
  text('wallet',number(save.coins))
  text('paintName',chosen.name)
  swatches.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(i===index))
    b.textContent=i===index?'✓':''
  })
  const equipped=index===save.paint
  const price=save.owned.has(index)?0:chosen.price
  const equip=el<HTMLButtonElement>('#equip')
  if(index===trialPaint&&!save.owned.has(index)) {
    equip.disabled=true
    equip.innerHTML='<span>Win the 60s test ride</span>'
    return
  }
  equip.disabled=equipped || price>save.coins
  equip.innerHTML=equipped?'<span>Equipped</span>':price?'<span>Unlock <i class="coin-art"></i> '+price+'</span>':'<span>Equip</span>'
}
function garage() {
  selection=save.paint
  turn=goal=0
  closeUp=false
  zoom=0
  el('#zoom').setAttribute('aria-pressed','false')
  show('garage')
}
function selectRider(natural:boolean){
  world.rider.setNatural(natural)
  el('#natural').setAttribute('aria-pressed',String(natural))
  el('#arcade').setAttribute('aria-pressed',String(!natural))
  if(save.natural!==natural){
    save.natural=natural
    save.save()
  }
}
function dismiss() {
  if(mode==='pause')resume()
  else if(mode==='soundboard')show(previous)
  else exit()
}
function wireControls(){
  document.addEventListener('click',event=>{
    audio.resume()
    // A tap on the sound button must not capture the next Space jump.
    if(event.detail && event.target instanceof Element)event.target.closest('button')?.blur()
    if(event.target instanceof Element && event.target.closest('button') && mode!=='play' && mode!=='soundboard')audio.sfx('click')
  },true)
  listen('#play,#startRide',()=>start())
  listen('#trial',()=>start('trial'))
  listen('#again,#restart',()=>start(ride.course))
  listen('#pause',pause)
  listen('#resume',resume)
  listen('.exit,#back',exit)
  listen('#garage,#customize',garage)
  listen('#natural',()=>selectRider(true))
  listen('#arcade',()=>selectRider(false))
  listen('#equip',()=>{save.equip(selection);selectPaint(selection);audio.sfx('shield')})
  listen('#spin',()=>{goal+=Math.PI*.5})
  listen('#zoom',()=>{
    closeUp=!closeUp
    el('#zoom').setAttribute('aria-pressed',String(closeUp))
    const next=closeUp?.39:0
    goal+=Math.atan2(Math.sin(next-goal),Math.cos(next-goal))
  })
  listen('#sound',toggleSound)
  listen('#help',()=>show('help'))
  listen('#byline',()=>show('about'))
  listen('#board',()=>show('soundboard'))
  listen('.close',dismiss)
  for(const dialog of Object.values(panel)){
    dialog.addEventListener('cancel',event=>{ event.preventDefault();dismiss() })
    dialog.addEventListener('click',event=>{
      if(event.target!==dialog)return
      const box=dialog.getBoundingClientRect()
      if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dismiss()
    })
  }
  const full=el('#fullscreen')
  full.hidden=!document.fullscreenEnabled
  listen('#fullscreen',()=>{
    const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
    void action.catch(()=>{full.hidden=true})
  })
  document.addEventListener('fullscreenchange',()=>{
    full.title=document.fullscreenElement?'Exit full screen':'Full screen'
    full.setAttribute('aria-label',full.title)
  })
  const handle=(key:string)=>{
    if(mode!=='play')return
    switch(key){
      case 'ArrowLeft':case 'KeyA':ride.turn(-1);break
      case 'ArrowRight':case 'KeyD':ride.turn(1);break
      case 'ArrowUp':case 'KeyW':case 'Space':ride.jump();break
      case 'ArrowDown':case 'KeyS':case 'ShiftLeft':case 'ShiftRight':ride.rush();break
      case 'KeyH':
        if(save.muted){announce('Sound off','',.8);break}
        audio.voice(save.horn,true)
        nextQuip=ride.time+3
        break
      case 'Escape':case 'KeyP':pause();break
    }
  }
  for(const [selector,key] of Object.entries({'#horn':'KeyH','#jump':'Space','#left':'ArrowLeft','#right':'ArrowRight','#power':'ShiftLeft'})) {
    el(selector).onpointerdown=e=>{if(e.button===0)handle(key)}
    el(selector).onclick=e=>{if(!e.detail)handle(key)}
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.altKey || e.metaKey)return
    if(e.code==='KeyM' && !e.repeat){toggleSound();return}
    if(mode==='play'){
      if(e.code==='Space'&&document.activeElement?.matches('button:focus-visible'))return
      if(e.code!=='Tab' && e.code!=='Enter')e.preventDefault()
      if(!e.repeat)handle(e.key==='Shift'?'ShiftLeft':e.code||e.key)
    } else if(mode==='pause' && e.code==='KeyP' && !e.repeat)resume()
    else if(mode==='menu' && (e.code==='Enter'||e.code==='Space') && !e.repeat && !document.activeElement?.matches('button')){e.preventDefault();start()}
    else if(mode==='garage'){
      if(e.code==='Escape')exit()
      if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
        goal+=e.code==='ArrowRight'?1:-1
        invalidate()
      }
    }
  })
  const move=(e:PointerEvent)=>{
    if(!gesture||gesture.id!==e.pointerId)return
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
    if(mode==='garage'){
      turn=goal=goal+dx*5/Math.min(660,innerWidth)
      gesture.x=e.clientX
      invalidate()
    }else if(mode==='play' && Math.max(Math.abs(dx),Math.abs(dy))>22){
      handle(Math.abs(dx)>Math.abs(dy)?dx>0?'ArrowRight':'ArrowLeft':dy<0?'ArrowUp':'ArrowDown')
      gesture=null
    }
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=move
  canvas.onpointerup=e=>{
    move(e)
    if(gesture?.id!==e.pointerId)return
    if(mode==='menu'){audio.resume();audio.voice('test-ride',true)}
    if(mode==='play')ride.jump()
    gesture=null
  }
  canvas.onpointercancel=()=>{gesture=null}
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    pause()
    graphicsLost=true
    el('#resume').setAttribute('disabled','')
    el('#restart').setAttribute('disabled','')
    el('#pauseTitle').textContent='Restoring graphics...'
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    graphicsLost=false
    invalidate()
    el('#resume').removeAttribute('disabled')
    el('#restart').removeAttribute('disabled')
    el('#pauseTitle').textContent='Paused'
  })
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)pause()
    audio.setMuted(document.hidden||save.muted)
    last=performance.now()
    if(!document.hidden)invalidate()
  })
}

let rendered:Mode|undefined
let angleTime=0, graphicsLost=false
let framePending=false
function requestFrame() {
  if(framePending||graphicsLost)return
  framePending=true
  requestAnimationFrame(frame)
}
function invalidate() {
  rendered=undefined
  requestFrame()
}
function frame(now:number) {
  if(graphicsLost){framePending=false;return}
  const dt=Math.max(0,Math.min((now-last)*.001,.11))
  last=now
  if(mode==='play') {
    ride.advance(dt)
    audio.update(ride.speed,ride.boost>0)
    syncHud()
  } else if(mode==='soundboard') {
    board.update()
  }
  if(mode==='garage'){
    const blend=reduced.matches?1:1-Math.exp(-dt*10)
    turn+=(goal-turn)*blend
    zoom+=(Number(closeUp)-zoom)*blend
  }
  const menu=mode==='menu'||mode==='garage'||mode==='help'||mode==='about'||mode==='soundboard'
  const animatedMenu=!reduced.matches&&(mode==='menu'||mode==='garage')
  const rotating=mode==='garage'&&(Math.abs(goal-turn)>.0001||Math.abs(Number(closeUp)-zoom)>.0001)
  if(rendered!==mode||mode==='play'||rotating||(animatedMenu&&now-angleTime>=30)){
    const fitting=mode==='garage'||(mode==='soundboard'&&previous==='garage')
    if(menu&&!fitting&&rendered!==mode){
      world.fitHome(logo.getBoundingClientRect().bottom,actions.getBoundingClientRect().top)
    }
    world.render(ride,menu,now/1000,turn,fitting?paintMenu.getBoundingClientRect().top:undefined,save.natural,fitting?zoom:0)
    rendered=mode
    angleTime=now
  }
  // advance() can open results during this frame. Coalesce that request until after the draw.
  framePending=false
  if(mode==='play'||animatedMenu||(mode==='soundboard'&&audio.requestedVoice))requestFrame()
}
function startupFailed(error:unknown,message:string) {
  console.error(error)
  el('#loading span').textContent=message
}
async function init(){
  try {
    await document.fonts.load('700 28px "Noto Sans Devanagari"','काठमाडौं')
  } catch(error) {
    return startupFailed(error,'Font failed to load. Reload to retry.')
  }
  world=createWorld(canvas)
  try {
    await world.portraitReady
  } catch(error) {
    return startupFailed(error,'Portrait failed to load. Reload to retry.')
  }
  wireControls()
  setSound(save.muted)
  selectRider(save.natural)
  window.addEventListener('resize',invalidate)
  reduced.addEventListener('change',invalidate)
  document.addEventListener('click',invalidate)
  show('menu')
  frame(performance.now())
  el('#loading').hidden=true
}
void init().catch(error=>{
  startupFailed(error,canvas.getContext('webgl2')
    ? 'Game failed to start. Reload to retry.'
    : 'Enable WebGL 2 and reload to play.')
})
