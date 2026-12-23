import {boards, clips, pickLine, type VoiceId} from './lines'
import type {GameAudio} from './audio'
import type {Progress} from './progress'

// Use the same decoded samples for the waveform and the sound that the player hears.
function waveform(canvas: HTMLCanvasElement, buffer: AudioBuffer) {
  const ctx=canvas.getContext('2d')!
  const data=buffer.getChannelData(0)
  const count=42, step=data.length/count
  const bars=Array.from({length:count},(_,i)=>{
    let sum=0
    for(let j=Math.floor(i*step);j<Math.floor((i+1)*step);j++)sum+=data[j]*data[j]
    return Math.sqrt(sum/step)
  })
  const peak=Math.max(.0001,...bars)
  ctx.fillStyle='white'
  bars.forEach((level,i)=>{
    const height=4+Math.round(Math.sqrt(level/peak)*30)
    ctx.beginPath()
    ctx.roundRect(i*8,(36-height)/2,5,height,2.5)
    ctx.fill()
  })
}

export function createSoundboard(audio:GameAudio,save:Progress) {
  const banks=document.querySelector<HTMLElement>('#banks')!
  const pads=document.querySelector<HTMLElement>('#clips')!
  const setHorn=document.querySelector<HTMLButtonElement>('#setHorn')!
  const hint=document.querySelector<HTMLElement>('#hornHint')!
  const horn=document.querySelector<HTMLButtonElement>('#horn')!
  const names=boards.flatMap(board=>board.ids)
  const buttons=new Map<VoiceId,HTMLButtonElement>()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let selected=save.horn
  let active:VoiceId|null=null
  let bank=0

  function updateHorn() {
    const label=clips[save.horn]
    horn.title='Horn (H) · '+label
    horn.setAttribute('aria-label','Horn, '+label)
    hint.textContent='Tap the horn or press H to play "'+label+'"'
    setHorn.disabled=selected===save.horn
    setHorn.firstElementChild!.textContent=setHorn.disabled?'Horn set':'Set as horn'
  }
  function loadWaveform(id:VoiceId) {
    const pad=buttons.get(id)!
    if(pad.querySelector('i'))return
    void audio.buffer(id)?.then(data=>{
      if(pad.querySelector('i'))return
      pad.removeAttribute('title')
      const wave=document.createElement('canvas')
      wave.width=336
      wave.height=36
      waveform(wave,data)
      const bars=document.createElement('i')
      bars.style.maskImage='url('+wave.toDataURL()+')'
      bars.setAttribute('aria-hidden','true')
      pad.append(bars)
    }).catch(()=>{pad.title='Recording unavailable'})
  }
  function showBoard(index:number) {
    bank=index
    audio.stopVoice()
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(index===i)))
    const ids:VoiceId[]=boards[index].ids
    if(!ids.includes(selected))selected=ids.includes(save.horn)?save.horn:ids[0]
    pads.replaceChildren(...ids.map(id=>buttons.get(id)!))
    for(const id of ids){
      const pad=buttons.get(id)!
      pad.setAttribute('aria-pressed',String(selected===id))
      loadWaveform(id)
    }
    updateHorn()
  }
  function play(id:VoiceId) {
    buttons.get(selected)!.setAttribute('aria-pressed','false')
    selected=id
    buttons.get(id)!.setAttribute('aria-pressed','true')
    if(audio.requestedVoice===id)audio.stopVoice()
    else {
      audio.setMuted(false)
      audio.resume()
      loadWaveform(id)
      audio.voice(id,true)
    }
    updateHorn()
  }
  const tabs=boards.map(({name},index)=>{
    const tab=document.createElement('button')
    tab.textContent=name
    tab.onclick=()=>{if(index!==bank)showBoard(index)}
    banks.append(tab)
    return tab
  })
  for(const id of names){
    const pad=document.createElement('button')
    pad.textContent=clips[id]
    pad.dataset.clip=id
    pad.onclick=()=>play(id)
    buttons.set(id,pad)
  }
  document.querySelector<HTMLButtonElement>('#randomClip')!.onclick=()=>{
    const id=pickLine(names,selected)
    const index=boards.findIndex(board=>board.ids.some(key=>key===id))
    if(index!==bank)showBoard(index)
    play(id)
  }
  setHorn.onclick=()=>{save.horn=selected;save.save();updateHorn()}
  updateHorn()
  return {
    open() {
      selected=save.horn
      audio.resume(true)
      showBoard(boards.findIndex(board=>board.ids.some(key=>key===selected)))
    },
    update() {
      if(active!==audio.speaking) {
        if(active)buttons.get(active)!.classList.remove('on')
        active=audio.speaking
        if(active)buttons.get(active)!.classList.add('on')
      }
      if(active&&!reduced.matches)buttons.get(active)!.style.setProperty('--played',audio.position*100+'%')
    },
  }
}
