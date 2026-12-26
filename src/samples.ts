export const rate = 16000
export const tau = 2 * Math.PI
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
export const noise = () => Math.random() * 2 - 1

export function sample(seconds: number, wave: (time: number) => number) {
  const data = new Float32Array(Math.ceil(seconds * rate))
  for (let i = 0; i < data.length; i++) {
    data[i] = wave(i / rate) * Math.min(1, i / 24, (data.length - i - 1) / 160)
  }
  return data
}

export function mix(out: Float32Array, sound: Float32Array, at: number, gain: number) {
  let pos = Math.round(at * rate)
  for (let i = 0; i < sound.length; i++) {
    if (pos >= out.length) pos -= out.length
    out[pos++] += gain * sound[i]
  }
}
