import {GameAudio} from './audio'
import type {Reaction} from './lines'
import {createSoundboard} from './soundboard'
import {paints, Progress, trialPaint, orderPaint, ordersToUnlock} from './progress'
import {Ride, bikes, kits, powers, maxCharge, boostSeconds, glideSeconds, expressSeconds, trialDrops, type Course, type EventName, type Item} from './ride'
import {steeringLimit,districtLength,districts} from './road'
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
const steering=el<HTMLInputElement>('#steering')
steering.min=String(-steeringLimit)
steering.max=String(steeringLimit)
const held=new Set<string>()
let gesture:{x:number,y:number,id:number,drag:boolean,goal:number}|null=null
let turn=0, goal=0, selection=0, last=0, targetTime=0
let shop:'bike'|'paint'|'kit'|'rider'='bike'
let choosingTrial=false, trialBike=0
let closeUp=false, zoom=0
let world:ReturnType<typeof createWorld>
const prompt=el('#prompt'), impact=el('#impact'), boost=el<HTMLButtonElement>('#power')
const life=el('.health'), horn=el('#horn')
const scoreboard=el('.scoreboard'), mult=el('#mult'), fill=el('#fill')
const bossBar=el<HTMLProgressElement>('#bossProgress'), hud=el('#hud')
const order=el('#order'), shield=el('#shield'), glide=el('#glide'), express=el('#express')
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
  if(touch.matches && Math.abs(steering.valueAsNumber-ride.x)>.005 && !steering.matches(':active'))steering.valueAsNumber=ride.x
  const live=ride.boost>0
  const trial=ride.course==='trial'
  const fight=ride.boss
  hud.classList.toggle('fighting',!!fight)
  if(!trial){
    const count=fight?.phase==='attack'
    const label=count?'Throw '+fight.wave+'/'+fight.total:fight?'Ka Gang':'Boss '+ride.nextBoss/1000+'k'
    text('bossLabel',label)
    const value=count?(fight.wave-Number(!fight.result))/fight.total:ride.bossProgress
    const percent=Math.floor(value*1000)
    if(bossBar.value!==percent)bossBar.value=percent
  }
  text('points',trial?Math.ceil(ride.remaining)+'s':number(ride.score))
  scoreboard.classList.toggle('urgent',trial && ride.remaining<=10)
  text('cargo',Math.min(ride.cargo,ride.target)+'/'+ride.target)
  order.classList.toggle('packed',ride.packed)
  if(shield.hidden===ride.shield)shield.hidden=!ride.shield
  if(glide.hidden===!!ride.glide)glide.hidden=!ride.glide
  if(express.hidden===!!ride.express)express.hidden=!ride.express
  if(ride.glide)glide.style.setProperty('--left',String(ride.glide/glideSeconds))
  if(ride.express)express.style.setProperty('--left',String(ride.express/expressSeconds))
  text('drops',trial?ride.deliveries+'/'+trialDrops:ride.deliveries)
  text('km',Math.round(3.6*ride.speed))
  text('coins',number(ride.coins))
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
    world.rider.setBike(save.bike)
    world.rider.setPaint(paints[save.paint].color)
    text('best',number(save.best))
  }
  if(mode==='garage') preview(selection)
  if(mode!=='play'&&mode!=='garage'&&mode!=='menu')panel[mode].showModal()
}
function cancelGesture() {
  held.clear()
  ride.hold(0)
  if(gesture && canvas.hasPointerCapture(gesture.id))canvas.releasePointerCapture(gesture.id)
  gesture=null
}
function start(course:Course='endless') {
  if(graphicsLost)return
  cancelGesture()
  if(mode==='pause')save.collect(ride)
  world.reset()
  const bike=course==='trial'?trialBike:save.bike
  ride=new Ride(feedback,undefined,course,save.runs,bikes[bike],kits[save.kit])
  document.body.dataset.course=course
  targetTime=0
  impact.hidden=true
  world.rider.setBike(bike)
  world.rider.setPaint(paints[save.paint].color)
  formatHealth()
  syncHud()
  show('play')
  audio.resume()
  audio.sfx('start')
  audio.react('start')
  if(course==='trial')announce(save.bestTimeMs?'5 drops · Beat '+seconds(save.bestTimeMs):'5 deliveries in 60s!', 'good',2.45)
  else if(!save.runs)announce(touch.matches?'Drag to follow the bags':'Hold ← or → to steer','',2.25)
  else announce('Pack '+ride.target+' bags for the clinic','',1.8)
}
function pause() {
  if(mode!=='play')return
  cancelGesture()
  el('#trialInfo').hidden=ride.course!=='trial'
  text('trialInfo',ride.deliveries+' of '+trialDrops+' delivered, '+Math.ceil(ride.remaining)+'s left'+(save.bestTimeMs?' · Best '+seconds(save.bestTimeMs):''))
  text('orderInfo',ride.coins+' coins · '+ride.fullOrders+' full order'+(ride.fullOrders===1?'':'s'))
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
  cancelGesture()
  const best=ride.score>save.best
  const trial=ride.course==='trial'
  const unlockMint=!save.owned.has(orderPaint) && save.fullOrders+ride.fullOrders>=ordersToUnlock
  const firstWin=ride.won&&!save.bestTimeMs
  const faster=firstWin||Math.round(ride.time*1000)<save.bestTimeMs
  save.collect(ride)
  show('end')
  audio.sfx('finish')
  audio.react(ride.won?'win':trial&&ride.hearts?'timeout':'end')
  text('endTitle',ride.won?'Back in time!':trial&&ride.hearts?"Time's up!":'Bye, tata gang!')
  text('distance',number(Math.floor(ride.meters))+' m')
  text('earned',ride.coins)
  text('orders',unlockMint?'Bhanja mint unlocked!':save.owned.has(orderPaint)
    ? ride.fullOrders+' full order'+(ride.fullOrders===1?'':'s')+' · '+ride.bags+' bags'
    : Math.min(save.fullOrders,ordersToUnlock)+'/'+ordersToUnlock+' full orders for Bhanja mint')
  text('delivered',ride.deliveries)
  if(trial){
    text('score',ride.won?seconds(Math.round(ride.time*1000)):ride.deliveries+'/'+trialDrops)
    text('recordScore',ride.won&&faster?'New best time!':save.bestTimeMs?'Best '+seconds(save.bestTimeMs):'Deliveries in 60 seconds')
    text('recap',firstWin?'You unlocked Test ride violet in the garage.':ride.won?'Sir, I even brought it back early.':ride.hearts?'Sir, can I keep the bike for one more minute?':'Sir, it came like that.')
    return
  }
  text('score',number(ride.score))
  text('recordScore',best?'New best!':'Best '+number(save.best))
  const recap=ride.boss?'Sir, I said no extra chilli.':ride.bosses?'One doko of achar, delivered.':ride.kakros && ride.smashes?'Kakro Airlines. The landing costs extra.'
    :ride.smashes?'Sir, the road is clear now.'
    :ride.stunts?'I was just trying to turn, sir.'
    :ride.fullOrders?'Bags delivered. Has anyone seen the bike?'
    :ride.deliveries?'Next time, fill the order for a bigger tip.'
    :'Sir, can I get one more test ride?'
  text('recap',recap)
}

function react(cue:Reaction) {
  // A bag can fill the order immediately before a power pickup. Save the line for the power.
  if((cue==='packed'||cue==='ready') && ride.items.some(i=>!i.passed && Math.abs(i.x-ride.x)<1.4 &&
    -i.z<ride.speed*1.8 && powers.some(power=>power===i.kind)))return
  // Leave a gap for the last checkpoint and finish lines on the timed route.
  if(ride.course==='trial' && ride.deliveries>=trialDrops-2 && cue!=='almost' && cue!=='miss') {
    const gate=ride.items.find(i=>i.kind==='clinic' && !i.passed)
    if(gate && -gate.z < ride.speed*2.6)return
  }
  audio.react(cue)
}
function feedback(name:EventName,item?:Item) {
  world.event(name,ride,item)
  switch(name) {
    case 'incoming':audio.bossCue();break
    case 'ambush':
      audio.bossCue(true)
      announce('Dodge the chillies!', 'bad',2.32)
      break
    case 'throw':audio.sfx('throw');break
    case 'dodge':
      audio.sfx('near')
      announce(ride.boss?.close?'Extra spicy! +5 coins':'Dodged! +500','good',.6)
      break
    case 'defeated':
      audio.sfx('delivery')
      announce('Achar delivered! +'+ride.boss!.prize+' coins','rush',1.96)
      react('win')
      break
    case 'departed':prompt.hidden=true;break
    case 'bag': audio.sfx('bag');break
    case 'gold':
      announce('Gold bag! +5','good')
      audio.sfx('shield')
      break
    case 'packed':
      if(prompt.hidden)announce('Order full! Find the clinic','good',1.12)
      react('packed')
      break
    case 'warning': react('taxi');break
    case 'neutral':
    case 'express':
    case 'maya':
      announce(name==='neutral'?'Neutral glide!':name==='maya'?'Maya blocks one hit!':'Bhanja magnet! 2× coins','rush',1.55)
      formatHealth()
      audio.sfx(name)
      react(name)
      break
    case 'save':
      announce('Maya saved you!','good')
      audio.sfx('shield')
      react('save')
      break
    case 'jump': audio.sfx('jump');break
    case 'flip':
      react('flip')
      if(prompt.hidden)announce('Backflip!', 'good',.75)
      break
    case 'ready':
      react('ready')
      if(prompt.hidden)announce(touch.matches ? 'Tap boost!' : 'Shift to boost!', 'good',1.5)
      audio.sfx('shield')
      break
    case 'boost':
      if(prompt.hidden || prompt.dataset.tone!=='rush')announce('Pickup ta babal!', 'rush')
      audio.sfx('boost')
      react('boost')
      break
    case 'kakra':
      announce('Kakro rockets!', 'rush',1.5)
      audio.sfx('boost')
      react('kakra')
      break
    case 'delivery': {
      if(ride.won)break
      const best=save.splitsMs[ride.deliveries-1]
      const gap=ride.splitsMs[ride.deliveries-1]-best
      const delta=!best?'delivered!':gap===0?'level':seconds(Math.abs(gap))+(gap<0?' ahead':' behind')
      const reward=ride.orderBonus?'Full order! +'+ride.orderBonus+' coins':'Delivered!  ×'+ride.multiplier
      announce(ride.course==='trial'?ride.deliveries+'/'+trialDrops+' '+delta:reward,'rush',1.45)
      audio.sfx('delivery')
      formatHealth()
      react(ride.course==='trial' && ride.deliveries===trialDrops-1?'almost':'delivery')
      break
    }
    case 'miss':
      announce('Missed the clinic', 'bad',1)
      react('miss')
      break
    case 'near':
    case 'clear': {
      const trick=ride.flipDuration && name==='clear'
      const oncoming=name==='near' && (item?.velocity??0)<0
      const coins=(oncoming?2:0)+(ride.bike.bonus==='pass' && name==='near'?2:0)
      const message=coins?(oncoming?'Oncoming!':'Too close!')+' +'+coins+' coins':trick?'Backflip!':ride.glide?'No petrol!':name==='near'?'Too close!':'Clean jump!'
      if(prompt.hidden)announce(ride.course==='trial'||coins?message:message+' +'+(trick?150:50)*ride.multiplier,'good',.93)
      audio.sfx('near')
      react(trick?'flip':name)
      break
    }
    case 'smash':
      react('smash')
      if(prompt.hidden)announce(ride.kakroPower?'Kakro airlines!':ride.course==='trial'?'Side, please!':'Side, please! +'+60*ride.multiplier,'good',.85)
      audio.sfx('hit')
      break
    case 'hit':
      formatHealth()
      audio.sfx('hit')
      if(ride.hearts) {
        announce(ride.hearts===1?'Last heart!':ride.boss?'Piro!':'Brake chhaina!', 'bad',ride.boss?.65:1.25)
        react(ride.hearts===2?'hit':'lastHeart')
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
  button.addEventListener('click',()=>preview(i))
  el('.swatches').append(button)
  return button
})
const equip=el<HTMLButtonElement>('#equip')
function preview(index:number) {
  selection=index
  const bike=shop==='bike', paint=shop==='paint'
  const catalog=shop==='kit'?kits:bikes
  el('#bikeChoice').hidden=el('#perk').hidden=!bike&&shop!=='kit'
  el('.swatches').hidden=el('#paintName').hidden=!paint
  el('.riders').hidden=shop!=='rider'
  equip.hidden=choosingTrial||shop==='rider'
  for(const category of ['bike','paint','kit','rider'])el('#'+category+'Tab').setAttribute('aria-pressed',String(category===shop))
  text('wallet',number(save.coins))
  world.rider.setBike(bike?index:save.bike)
  world.rider.setPaint(paints[paint?index:save.paint].color)
  if(shop==='rider')return
  if(!paint){
    text('bikeName',catalog[index].name)
    text('perk',catalog[index].perk)
    el('#prevBike').setAttribute('aria-label',bike?'Previous bike':'Previous gear')
    el('#nextBike').setAttribute('aria-label',bike?'Next bike':'Next gear')
  } else {
    text('paintName',paints[index].name)
    swatches.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===index))
      b.textContent=i===index?'✓':''
    })
  }
  if(choosingTrial)return
  const owned=(bike?save.ownedBikes:paint?save.owned:save.ownedKits).has(index)
  const equipped=index===save[shop]
  const price=owned?0:(paint?paints:catalog)[index].price
  const locked=paint&&!owned&&index===trialPaint?'Win the 60s test ride'
    :paint&&!owned&&index===orderPaint?save.fullOrders+'/'+ordersToUnlock+' full orders':''
  equip.disabled=equipped||!!locked||price>save.coins
  el('#equip span').textContent=locked||(equipped?'Equipped':price?'Buy for '+price+' coins':'Equip')
}
function chooseShop(category:typeof shop) {
  shop=category
  preview(shop==='rider'?0:save[shop])
}
function garage(trial=false) {
  choosingTrial=trial
  el('#shopTabs').hidden=el('#paintShop .record').hidden=trial
  el('#trialChoice').hidden=el('#startTrial').hidden=!trial
  shop='bike'
  selection=save.bike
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
  listen('#trial',()=>garage(true))
  listen('#startTrial',()=>{
    trialBike=selection
    start('trial')
  })
  listen('#again,#restart',()=>start(ride.course))
  listen('#pause',pause)
  listen('#resume',resume)
  listen('.exit,#back',exit)
  listen('#garage,#customize',()=>garage())
  listen('#natural',()=>selectRider(true))
  listen('#arcade',()=>selectRider(false))
  listen('#bikeTab',()=>chooseShop('bike'))
  listen('#paintTab',()=>chooseShop('paint'))
  listen('#kitTab',()=>chooseShop('kit'))
  listen('#riderTab',()=>chooseShop('rider'))
  function cycle(step:number) {
    const count=shop==='kit'?kits.length:bikes.length
    preview((selection+step+count)%count)
  }
  listen('#prevBike',()=>cycle(-1))
  listen('#nextBike',()=>cycle(1))
  listen('#equip',()=>{
    if(!choosingTrial && shop!=='rider')save.equip(selection,shop)
    preview(selection)
    audio.sfx('shield')
  })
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
      case 'ArrowUp':case 'KeyW':case 'Space':ride.jump();break
      case 'ArrowDown':case 'KeyS':case 'ShiftLeft':case 'ShiftRight':ride.rush();break
      case 'KeyH':
        if(save.muted){announce('Sound off','',.8);break}
        audio.voice(save.horn,true)
        break
      case 'Escape':case 'KeyP':pause();break
    }
  }
  for(const [selector,key] of Object.entries({'#horn':'KeyH','#jump':'Space','#power':'ShiftLeft'})) {
    el(selector).onpointerdown=e=>{if(e.button===0)handle(key)}
    el(selector).onclick=e=>{if(!e.detail)handle(key)}
  }
  const steerKeys=new Set(['ArrowLeft','ArrowRight','KeyA','KeyD'])
  // Some input sources send only key. Use the same identity on press and release.
  function controlCode({code,key}:KeyboardEvent) {
    if(code && code!=='Unidentified')return code
    if(key===' ')return 'Space'
    if(key==='Shift')return 'ShiftLeft'
    return /^[a-z]$/i.test(key)?'Key'+key.toUpperCase():key
  }
  function drive() {
    const left=held.has('ArrowLeft')||held.has('KeyA')
    const right=held.has('ArrowRight')||held.has('KeyD')
    ride.hold(Number(right)-Number(left))
  }
  steering.oninput=()=>{
    if(mode==='play')ride.steerTo(steering.valueAsNumber)
  }
  window.addEventListener('keyup',e=>{
    if(held.delete(controlCode(e)))drive()
  })
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.altKey || e.metaKey)return
    const code=controlCode(e)
    if(code==='KeyM' && !e.repeat){toggleSound();return}
    if(mode==='play'){
      if(code==='Space'&&document.activeElement?.matches('button:focus-visible'))return
      if(code!=='Tab' && code!=='Enter')e.preventDefault()
      if(e.repeat)return
      if(steerKeys.has(code)) {
        held.add(code)
        drive()
      } else handle(code)
    } else if(mode==='pause' && code==='KeyP' && !e.repeat)resume()
    else if(mode==='menu' && (code==='Enter'||code==='Space') && !e.repeat && !document.activeElement?.matches('button')){e.preventDefault();start()}
    else if(mode==='garage'){
      if(code==='Escape')exit()
      if(choosingTrial && code==='Enter' && !e.repeat && !document.activeElement?.matches('button')) {
        e.preventDefault()
        el('#startTrial').click()
      }
      if(code==='ArrowLeft'||code==='ArrowRight'){
        e.preventDefault()
        const step=code==='ArrowRight'?1:-1
        if(choosingTrial)cycle(step)
        else goal+=step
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
    }else if(mode==='play'){
      if(!gesture.drag && Math.abs(dy)>Math.abs(dx)) {
        if(Math.abs(dy)>22) {
          handle(dy<0?'ArrowUp':'ArrowDown')
          gesture=null
        }
        return
      }
      if(!dx || (!gesture.drag && Math.abs(dx)<6))return
      gesture.drag=true
      const metresPerPixel=2*steeringLimit/Math.min(580,innerWidth*.61)
      gesture.goal=ride.steerTo(gesture.goal+dx*metresPerPixel)
      gesture.x=e.clientX
    }
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||gesture)return
    canvas.setPointerCapture(e.pointerId)
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false,goal:ride.x}
  }
  canvas.onpointermove=move
  canvas.onpointerup=e=>{
    move(e)
    if(gesture?.id!==e.pointerId)return
    if(mode==='menu'){audio.resume();audio.voice('test-ride',true)}
    if(mode==='play'&&!gesture.drag)ride.jump()
    gesture=null
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(gesture?.id===e.pointerId)gesture=null
  }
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
    const district=Math.floor(ride.meters/districtLength)
    ride.advance(dt)
    if(!ride.finished && !ride.boss && prompt.hidden && Math.floor(ride.meters/districtLength)!==district) {
      announce(districts[(district+1)%districts.length],'',1.5)
    }
    // Give the opening greeting and the last timed delivery room to play.
    const allowVerse=!ride.boss && ride.time>=5 && (ride.course!=='trial' || (ride.remaining>10 && ride.deliveries<trialDrops-1))
    audio.update(ride.glide && !ride.boost?0:ride.speed,ride.boost>0,dt,allowVerse)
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
