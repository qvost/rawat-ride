import ambushUrl from './assets/daya-baya.mp3?url'
import ScoreWorker from './score-worker?worker&inline'
import {renderScore} from './score'
import {hz, mix, noise, rate, sample, tau} from './samples'
import {Dialogue, type Reaction, type VoiceId} from './lines'
import {Shayari} from './shayari'

type Mode = 'menu' | 'play' | 'pause' | 'end' | 'soundboard'
type Cue = 'bag' | 'hit' | 'jump' | 'boost' | 'near' | 'start' | 'finish' | 'click' | 'delivery' | 'shield'
  | 'maya' | 'neutral' | 'express' | 'throw'

const incidental = new Set<Reaction>(['near', 'flip', 'clear', 'ready', 'packed'])
const staleAfter = 1.2

const voiceUrls = import.meta.glob<string>('./voices/*.mp3', { query: '?url', eager: true, import: 'default' })
const verses = import.meta.glob<string>('./shayari/*.mp3', { query: '?url', eager: true, import: 'default' })

async function decodeClip(ctx: AudioContext, url: string, signal?: AbortSignal) {
  const response = await fetch(url, {signal})
  if (!response.ok) throw new Error('Could not load recording')
  return ctx.decodeAudioData(await response.arrayBuffer())
}

const {sin, exp} = Math

// Prepare the loop alongside the first WebGL frame, even in the offline file.
async function score() {
  type Stereo = Awaited<ReturnType<typeof renderScore>>
  let worker: Worker | undefined
  let channels: Stereo
  try {
    const task = new ScoreWorker()
    worker = task
    channels = await new Promise<Stereo>((resolve, reject) => {
      task.onmessage = (event: MessageEvent<Stereo>) => resolve(event.data)
      task.onerror = event => { event.preventDefault(); reject(event.error) }
    })
  } catch {
    channels = await renderScore(false)
  } finally {
    worker?.terminate()
  }
  const track = new AudioBuffer({numberOfChannels: 2, length: channels.left.length, sampleRate: rate})
  track.copyToChannel(channels.left, 0)
  track.copyToChannel(channels.right, 1)
  return track
}

function mono(ctx: AudioContext, data: Float32Array) {
  const buffer = ctx.createBuffer(1, data.length, rate)
  buffer.getChannelData(0).set(data)
  return buffer
}

// A pair of uneven exhaust pulses, with a little road noise around them.
function motor() {
  let road = 0
  return sample(1, t => {
    const p = tau*44*t + .3*sin(tau*3*t) + .09*sin(tau*12*t)
    road = .9*road + .1*noise()
    return (.39*sin(p) + .24*sin(2*p) + .16*sin(3*p+.2) + .1*sin(5*p) + .23*road) * (.84+.16*sin(.5*p))
  })
}

function cueBuffer(ctx: AudioContext, cue: Cue) {
  const sounds: Float32Array[] = []
  const times: number[] = []
  const sweep = (from: number, to: number, duration: number, gain: number, delay = 0, air = 0) => {
    let wind = 0
    times.push(delay)
    sounds.push(sample(duration, t => {
      const p = tau*t*(from + (to-from)*.5*t/duration)
      wind = .75*wind + noise()*.25
      return gain * (sin(p) + .21*sin(p*2.005) + air*wind) * exp(-3.8*t/duration)
    }))
  }
  const chime = (notes: number[], interval: number, gain: number) => {
    notes.forEach((note, i) => sweep(hz(note), hz(note), .32, gain, i*interval))
  }
  switch (cue) {
    case 'bag':
      // Short paper rustle and a soft pop, even in a fast string of pickups.
      sweep(145, 74, .084, .085, 0, 2.2)
      sweep(490, 750, .12, .132, .015)
      break
    case 'maya':
      sweep(160, 85, .18, .3)
      sweep(199, 112, .22, .24, .15)
      chime([78, 86, 90], .074, .16)
      break
    case 'neutral':
      sweep(510, 114, .55, .18, 0, 1.7)
      sweep(204, 68, .14, .21, .09, 1.8)
      break
    case 'express':
      sweep(144, 1030, .38, .16, 0, 1.3)
      sweep(288, 1640, .44, .13, .1, 1.1)
      break
    case 'shield': chime([76, 81, 86, 90], .05, .18); break
    case 'delivery': chime([78, 81, 83, 86, 90], .085, .22); break
    case 'finish': chime([74, 78, 81, 86, 83, 86], .12, .26); break
    case 'start': chime([62, 69, 74], .09, .24); break
    case 'click': sweep(560, 380, .079, .15); break
    case 'hit': sweep(164, 33, .32, .34, 0, 1.3); sweep(76, 30, .52, .23, .03); break
    case 'jump': sweep(225, 710, .36, .2, 0, .28); break
    case 'boost': sweep(83, 440, .73, .2, 0, 1.6); sweep(164, 860, .59, .11, .048); break
    case 'throw':
      sweep(180, 770, .43, .13, 0, 2.1)
      sweep(880, 115, .39, .14, .28, 1.7)
      break
    case 'near': sweep(380, 94, .28, .071, 0, 4); break
  }
  const length = Math.max(...sounds.map((s, i) => s.length + Math.ceil(times[i]*rate)))
  const out = new Float32Array(length)
  sounds.forEach((s, i) => mix(out, s, times[i], 1))
  return mono(ctx, out)
}

function makeMixer(ctx: AudioContext, soundtrack: Promise<AudioBuffer>, exhaust: Promise<Float32Array>) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const loop = (buffer: Promise<AudioBuffer>) => {
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.loop = true
    source.connect(gain).connect(master)
    void buffer.then(data => {
      source.buffer = data
      source.start()
    })
    return { level: gain.gain, rate: source.playbackRate }
  }
  const shayari = new Shayari(Object.values(verses), url => decodeClip(ctx, url, AbortSignal.timeout?.(12000)))
  return {ctx, master, shayari, engine: loop(exhaust.then(data => mono(ctx, data))), music: loop(soundtrack)}
}

export class GameAudio {
  private mixer?: ReturnType<typeof makeMixer>
  private exhaust = Promise.resolve().then(motor)
  private soundtrack = typeof AudioContext !== 'undefined' ? score() : undefined
  private muted = false
  private state: Mode = 'menu'
  private revs = 0
  private boosting = false
  private lastBag = -1
  private streak = 0
  private cues = new Map<Cue, AudioBuffer>()
  private effects = new Set<AudioBufferSourceNode>()
  private decoded = new Map<VoiceId, Promise<AudioBuffer>>()
  private ambush?: Promise<AudioBuffer>
  private dialogue = new Dialogue()
  private nextReaction = 0
  private nextTaxi = 0
  private line?: { id: VoiceId | null; cue?: Reaction; source: AudioBufferSourceNode; gain: GainNode; start: number; requested: number }

  resume(preview = false) {
    if ((this.muted && !preview) || !this.soundtrack) return
    if (!this.mixer) {
      this.mixer = makeMixer(new AudioContext(), this.soundtrack, this.exhaust)
      this.refresh()
    }
    const {ctx} = this.mixer
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }

  setMuted(value: boolean) {
    this.muted = value
    if (value) this.stopVoice()
    this.refresh()
  }

  mode(value: Mode) {
    if (this.state === value) return
    this.state = value
    this.stopVoice()
    this.refresh()
  }

  // A pending clip still reserves the channel and can be cancelled.
  get requestedVoice(): VoiceId | null {
    return this.line?.id ?? null
  }

  get speaking(): VoiceId | null {
    return this.line?.source.buffer ? this.line.id : null
  }

  get position() {
    const line = this.line
    if (!line?.source.buffer) return 0
    return Math.max(0, Math.min(1, (line.source.context.currentTime - line.start) / line.source.buffer.duration))
  }

  buffer(id: VoiceId) {
    if (!this.mixer) return
    const existing = this.decoded.get(id)
    if (existing) return existing
    const pending = decodeClip(this.mixer.ctx, voiceUrls[`./voices/${id}.mp3`])
    this.decoded.set(id, pending)
    void pending.catch(() => this.decoded.delete(id))
    return pending
  }

  bossCue(play = false) {
    if (!this.mixer || this.muted || this.state !== 'play') return
    if (!this.ambush) {
      this.ambush = decodeClip(this.mixer.ctx, ambushUrl, AbortSignal.timeout?.(12000))
      void this.ambush.catch(() => { this.ambush = undefined })
    }
    if (play) this.voice(this.ambush, true)
  }

  private mixMusic() {
    if (!this.mixer) return
    const {ctx, music} = this.mixer
    const volume = this.state === 'soundboard' ? 0 : this.state === 'play' ? .8 : .39
    const speaking = !!this.line?.source.buffer
    music.level.setTargetAtTime(speaking ? volume * .22 : volume, ctx.currentTime, speaking ? .023 : .12)
  }

  stopVoice() {
    if (!this.line) return
    const {source, gain} = this.line
    this.line = undefined
    if (source.buffer) {
      const now = source.context.currentTime
      gain.gain.setTargetAtTime(0, now, .002)
      source.stop(now + .01)
      this.mixMusic()
    }
  }

  react(cue: Reaction) {
    if (!this.mixer || this.muted || (this.state !== 'play' && this.state !== 'end')) return
    const now = this.mixer.ctx.currentTime
    if (cue === 'start') this.nextTaxi = 0
    else if (this.state === 'play') {
      if (cue === 'taxi' && now < this.nextTaxi) return
      if (now < this.nextReaction + (incidental.has(cue) ? 1.5 : 0)) return
      // Never talk over the player's horn or interrupt speech with another road event.
      if (this.line) {
        if (!this.line.cue || this.line.source.buffer) return
        const upgrade = incidental.has(this.line.cue) && !incidental.has(cue)
        if (!upgrade && now - this.line.requested <= staleAfter) return
      }
    }
    this.voice(this.dialogue.pick(cue), true, cue)
  }

  voice(recording: VoiceId | AudioBuffer | Promise<AudioBuffer>, force = false, cue?: Reaction) {
    if (!this.mixer || this.muted || this.state === 'pause' || (this.line && !force)) return
    this.stopVoice()
    const {ctx, master} = this.mixer
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const id = typeof recording === 'string' ? recording : null
    const ready = typeof recording === 'string' ? this.buffer(recording)! : Promise.resolve(recording)
    const line = {id, cue, source, gain, requested: ctx.currentTime, start: 0}
    this.line = line
    void ready.then(buffer => {
      // A forced replacement or pause can arrive while a clip is decoding.
      if (this.line !== line) return
      // Compiling the first chase frame can delay the inline greeting on slower devices.
      const deadline = cue === 'start' ? 3 : staleAfter
      if ((cue || id === null) && this.state === 'play' && ctx.currentTime - line.requested > deadline) {
        this.stopVoice()
        return
      }
      source.buffer = buffer
      source.connect(gain).connect(master)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
        if (this.line !== line) return
        this.line = undefined
        if (id === null) this.nextReaction = ctx.currentTime + .65
        this.mixMusic()
      }
      line.start = ctx.currentTime + .012
      source.start(line.start)
      if (id !== null && (this.state === 'play' || this.state === 'end')) {
        this.dialogue.heard(id, cue)
        if (cue === 'taxi') this.nextTaxi = line.start + 10
        this.nextReaction = line.start + Math.max(2.5, buffer.duration + (cue ? .55 : 1))
      }
      this.mixMusic()
    }).catch(() => {
      if (this.line === line) this.stopVoice()
    })
  }

  private refresh() {
    if (!this.mixer) return
    const {ctx, music, master, engine} = this.mixer
    const now = ctx.currentTime
    const quiet = this.muted || this.state === 'pause'
    const driving = this.state === 'play'
    master.gain.setTargetAtTime(quiet ? 0 : .7, now, .009)
    this.mixMusic()
    music.rate.cancelScheduledValues(now)
    music.rate.setValueAtTime(quiet ? 0 : 1, quiet ? now + .045 : now)
    engine.level.setTargetAtTime(driving ? .104 : 0, now, .045)
    if (quiet) for (const source of this.effects) source.stop(now + .036)
  }

  update(speed: number, boost: boolean, dt: number, allowVerse: boolean) {
    if (!this.mixer || this.muted || this.state !== 'play') return
    const {ctx, engine, shayari} = this.mixer
    const verse = shayari.advance(dt, allowVerse && !this.line && ctx.currentTime >= this.nextReaction)
    if (verse) this.voice(verse)
    const revs = Math.round(speed*4)/4
    if (revs === this.revs && boost === this.boosting) return
    this.revs = revs
    this.boosting = boost
    const gears = Math.min(3, Math.floor(revs/9))
    engine.rate.setTargetAtTime(.84 + revs*.051 - gears*.29 + (boost ? .25 : 0), ctx.currentTime, .09)
    engine.level.setTargetAtTime(boost ? .146 : .098, ctx.currentTime, .05)
  }

  sfx(event: Cue) {
    if (!this.mixer || this.muted || this.state === 'pause') return
    const {ctx, master} = this.mixer
    const now = ctx.currentTime
    if (event === 'bag') {
      if (now - this.lastBag < .035) return
      this.streak = now - this.lastBag < .55 ? (this.streak + 1) % 5 : 0
      this.lastBag = now
    }
    if (this.effects.size >= 12) {
      if (event === 'bag' || event === 'near' || event === 'click') return
      const first = this.effects.values().next().value
      if (first) { first.stop(); this.effects.delete(first) }
    }
    const source = ctx.createBufferSource()
    source.buffer = this.cues.get(event) ?? cueBuffer(ctx, event)
    this.cues.set(event, source.buffer)
    if (event === 'bag') source.playbackRate.value = 2 ** ([0, 2, 5, 7, 9][this.streak] / 12)
    if (event === 'hit' || event === 'near') source.playbackRate.value = .94 + Math.random()*.12
    source.connect(master)
    this.effects.add(source)
    source.onended = () => { this.effects.delete(source); source.disconnect() }
    source.start()
  }
}
