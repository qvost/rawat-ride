import type {VoiceId} from './lines'

type Mode = 'menu' | 'play' | 'pause' | 'end' | 'soundboard'
type Cue = 'coin' | 'hit' | 'jump' | 'boost' | 'near' | 'start' | 'finish' | 'click' | 'delivery' | 'shield'

const voiceUrls = import.meta.glob<string>('./voices/*.mp3', { query: '?url', eager: true, import: 'default' })

async function decodeClip(ctx: AudioContext, id: VoiceId) {
  const response = await fetch(voiceUrls[`./voices/${id}.mp3`])
  if (!response.ok) throw new Error('Could not load recording ' + id)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

const rate = 16000
const tau = 2 * Math.PI
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const noise = () => Math.random() * 2 - 1
const { sin, exp } = Math

function sample(seconds: number, wave: (time: number) => number) {
  const data = new Float32Array(Math.ceil(seconds * rate))
  for (let i = 0; i < data.length; i++) {
    data[i] = wave(i / rate) * Math.min(1, i / 24, (data.length - i - 1) / 160)
  }
  return data
}

function mix(out: Float32Array, sound: Float32Array, at: number, gain: number) {
  let pos = Math.round(at * rate)
  for (let i = 0; i < sound.length; i++) {
    if (pos >= out.length) pos -= out.length
    out[pos++] += gain * sound[i]
  }
}

// Six eighth notes per bar. A short plucked call leaves the end of the phrase to the flute.
const tune = [
  [74, 0, 76, 78, 0, 81], [83, 81, 78, 76, 0, 74], [71, 0, 74, 78, 76, 74], [76, 0, 0, 69, 71, 73],
  [74, 0, 76, 78, 0, 81], [83, 0, 81, 86, 0, 83], [81, 78, 76, 74, 0, 71], [74, 0, 0, 0, 69, 71],
  [74, 76, 78, 83, 0, 81], [78, 0, 74, 76, 0, 78], [79, 0, 78, 76, 74, 71], [69, 0, 0, 0, 71, 73],
  [74, 78, 81, 83, 0, 86], [83, 0, 81, 79, 78, 76], [81, 0, 78, 76, 0, 73], [74, 0, 0, 0, 0, 0],
]
const roots = [38, 35, 43, 45, 38, 43, 45, 38, 35, 35, 40, 45, 38, 43, 45, 38]

// Render once so missed animation frames and busy phones can't move the beat.
async function score() {
  // Prepare in short batches so the first tap only has to unlock the mixer.
  const yieldTask = () => new Promise<void>(resolve => setTimeout(resolve, 0))
  await yieldTask()
  const beat = 1 / 6
  const track = new AudioBuffer({numberOfChannels: 2, length: 32 * rate, sampleRate: rate})
  const left = track.getChannelData(0)
  const right = track.getChannelData(1)
  const low = sample(.31, t => exp(-14*t) * sin(tau * (68*t + 1.9*(1-exp(-40*t)))))
  const high = sample(.18, t => exp(-23*t) * (sin(tau*212*t) + .34*sin(tau*334*t) + .76*noise()*exp(-70*t)))
  let last = 0
  const shaker = sample(.09, t => {
    const prev = last
    last = noise()
    return (last - prev) * exp(-36*t)
  })
  const strings = new Map<number, Float32Array>()
  const pluck = (note: number) => {
    const cached = strings.get(note)
    if (cached) return cached
    const f = tau * hz(note)
    const data = sample(.55, t => {
      const phase = t * f + .22 * (1 - exp(-85*t))
      return (sin(phase) + .48*sin(phase*2.003) + .38*sin(phase*3.012)*exp(-14*t) + .1*noise()*exp(-110*t)) * exp(-8*t)
    })
    strings.set(note, data)
    return data
  }
  const bass = new Map<number, Float32Array>()
  for (const root of new Set(roots)) {
    const f = tau * hz(root)
    bass.set(root, sample(.43, t => (sin(f*t) + .3*sin(f*t*2)) * exp(-5*t) * Math.min(1, 88*t)))
  }
  for (let bar = 0; bar < 32; bar++) {
    await yieldTask()
    const phrase = bar % 16
    const notes = tune[phrase]
    const root = roots[phrase]
    const full = bar >= 8 && bar < 24
    const fill = bar % 8 === 7
    const flute = bar >= 16 && (phrase < 8 || phrase % 4 > 1)
    for (let step = 0; step < 6; step++) {
      const at = bar + step * beat
      const accent = step % 3 === 0
      for (const channel of [left, right]) {
        if (accent) mix(channel, bass.get(root)!, at, step ? .12 : .16)
        if (step === 0 || step === 4 || (full && step === 2)) mix(channel, low, at, step ? .15 : .27)
        if (step === 3 || step === 1 || (fill && step === 5)) mix(channel, high, at, step === 3 ? .16 : .08)
        if (full || !accent) mix(channel, shaker, at + .01, step === 2 ? .05 : .026)
        if (fill && step > 2) mix(channel, high, at + beat/2, .11)
        if (step === 2 || step === 5) {
          mix(channel, pluck(root + 24), at + .012, .052)
          mix(channel, pluck(root + 31), at + .02, .04)
        }
      }
      const note = notes[step]
      if (!note) continue
      let duration = 1
      while (step + duration < notes.length && !notes[step + duration]) duration++
      const f = tau * hz(note)
      const lead = flute ? sample(duration * beat, t => {
        const p = f*t + .38*exp(-63*t) + .23*sin(tau*5.3*t)
        return (sin(p) + .16*sin(2*p) + .04*noise()) * Math.min(1, 38*t, (duration*beat-t)*16) * exp(-1.6*t)
      }) : pluck(note)
      const strength = flute ? .098 : accent ? .145 : .118
      mix(left, lead, at, strength)
      mix(right, lead, at + .003, strength * .94)
      mix(right, lead, at + beat*1.5, strength * .19)
      mix(left, lead, at + beat*3, strength * .09)
    }
  }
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
    case 'coin': chime([81, 88], .047, .19); break
    case 'shield': chime([76, 81, 86, 90], .05, .18); break
    case 'delivery': chime([78, 81, 83, 86, 90], .085, .22); break
    case 'finish': chime([74, 78, 81, 86, 83, 86], .12, .26); break
    case 'start': chime([62, 69, 74], .09, .24); break
    case 'click': sweep(560, 380, .079, .15); break
    case 'hit': sweep(164, 33, .32, .34, 0, 1.3); sweep(76, 30, .52, .23, .03); break
    case 'jump': sweep(225, 710, .36, .2, 0, .28); break
    case 'boost': sweep(83, 440, .73, .2, 0, 1.6); sweep(164, 860, .59, .11, .048); break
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
  return {ctx, master, engine: loop(exhaust.then(data => mono(ctx, data))), music: loop(soundtrack)}
}

export class GameAudio {
  private mixer?: ReturnType<typeof makeMixer>
  private exhaust = Promise.resolve().then(motor)
  private soundtrack = typeof AudioContext !== 'undefined' ? score() : undefined
  private muted = false
  private state: Mode = 'menu'
  private revs = 0
  private boosting = false
  private lastCoin = -1
  private streak = 0
  private cues = new Map<Cue, AudioBuffer>()
  private effects = new Set<AudioBufferSourceNode>()
  private decoded = new Map<VoiceId, Promise<AudioBuffer>>()
  private line?: { id: VoiceId; source: AudioBufferSourceNode; gain: GainNode; start: number }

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
    const pending = decodeClip(this.mixer.ctx, id)
    this.decoded.set(id, pending)
    void pending.catch(() => this.decoded.delete(id))
    return pending
  }

  private mixMusic() {
    if (!this.mixer) return
    const {ctx, music} = this.mixer
    const volume = this.state === 'soundboard' ? 0 : this.state === 'play' ? .8 : .39
    const speaking = this.speaking !== null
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

  voice(id: VoiceId, force = false) {
    if (!this.mixer || this.muted || this.state === 'pause' || (this.line && !force)) return
    this.stopVoice()
    const {ctx, master} = this.mixer
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const line = {id, source, gain, start: 0}
    this.line = line
    void this.buffer(id)!.then(buffer => {
      // A forced replacement or pause can arrive while a clip is decoding.
      if (this.line !== line) return
      source.buffer = buffer
      source.connect(gain).connect(master)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
        if (this.line !== line) return
        this.line = undefined
        this.mixMusic()
      }
      line.start = ctx.currentTime + .012
      source.start(line.start)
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

  update(speed: number, boost: boolean) {
    if (!this.mixer || this.muted || this.state !== 'play') return
    const revs = Math.round(speed*4)/4
    if (revs === this.revs && boost === this.boosting) return
    this.revs = revs
    this.boosting = boost
    const {ctx, engine} = this.mixer
    const gears = Math.min(3, Math.floor(revs/9))
    engine.rate.setTargetAtTime(.84 + revs*.051 - gears*.29 + (boost ? .25 : 0), ctx.currentTime, .09)
    engine.level.setTargetAtTime(boost ? .146 : .098, ctx.currentTime, .05)
  }

  sfx(event: Cue) {
    if (!this.mixer || this.muted || this.state === 'pause') return
    const {ctx, master} = this.mixer
    const now = ctx.currentTime
    if (event === 'coin') {
      if (now - this.lastCoin < .035) return
      this.streak = now - this.lastCoin < .55 ? (this.streak + 1) % 5 : 0
      this.lastCoin = now
    }
    if (this.effects.size >= 12) {
      if (event === 'coin' || event === 'near' || event === 'click') return
      const first = this.effects.values().next().value
      if (first) { first.stop(); this.effects.delete(first) }
    }
    const source = ctx.createBufferSource()
    source.buffer = this.cues.get(event) ?? cueBuffer(ctx, event)
    this.cues.set(event, source.buffer)
    if (event === 'coin') source.playbackRate.value = 2 ** ([0, 2, 5, 7, 9][this.streak] / 12)
    if (event === 'hit' || event === 'near') source.playbackRate.value = .94 + Math.random()*.12
    source.connect(master)
    this.effects.add(source)
    source.onended = () => { this.effects.delete(source); source.disconnect() }
    source.start()
  }
}
