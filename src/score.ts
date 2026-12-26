import {hz, mix, noise, rate, sample, tau} from './samples'

const {sin, exp} = Math


// Six eighth notes per bar. A short plucked call leaves the end of the phrase to the flute.
const tune = [
  [74, 0, 76, 78, 0, 81], [83, 81, 78, 76, 0, 74], [71, 0, 74, 78, 76, 74], [76, 0, 0, 69, 71, 73],
  [74, 0, 76, 78, 0, 81], [83, 0, 81, 86, 0, 83], [81, 78, 76, 74, 0, 71], [74, 0, 0, 0, 69, 71],
  [74, 76, 78, 83, 0, 81], [78, 0, 74, 76, 0, 78], [79, 0, 78, 76, 74, 71], [69, 0, 0, 0, 71, 73],
  [74, 78, 81, 83, 0, 86], [83, 0, 81, 79, 78, 76], [81, 0, 78, 76, 0, 73], [74, 0, 0, 0, 0, 0],
]
const roots = [38, 35, 43, 45, 38, 43, 45, 38, 35, 35, 40, 45, 38, 43, 45, 38]

// Render once so missed animation frames and busy phones can't move the beat.
export async function renderScore(background: boolean) {
  let sliceStart = performance.now()
  const beat = 1 / 6
  const left = new Float32Array(32 * rate)
  const right = new Float32Array(left.length)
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
    // Keep controls responsive if this browser blocks workers.
    if (!background && performance.now() - sliceStart >= 6) {
      await new Promise(resolve => setTimeout(resolve, 0))
      sliceStart = performance.now()
    }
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
  return {left, right}
}
