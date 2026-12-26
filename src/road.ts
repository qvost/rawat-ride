// Metres from the centre line. Leave the tyre and handlebars inside the kerb.
export const roadHalf = 6.2
export const steeringLimit = roadHalf - .54
export const startX = -2.9
export const circuit = 2304
export const districts = ['Old town', 'Bagmati riverside', 'Bazaar', 'Temple square'] as const
export const districtLength = circuit / districts.length

// Forward is -Z. The same quadratic and tangent drive the pavement shader,
// vehicles, people and the chase camera. Keep the contact patch straight.
export function curvature(distance:number) {
  const t = distance * (2*Math.PI/circuit)
  return .00255*Math.sin(t*4) + .00165*Math.sin(t*7) + .00085*Math.cos(t*11)
}
export function roadX(z:number, distance:number) {
  const s=Math.max(0,-z-4)
  return curvature(distance)*s*s
}
export function roadYaw(z:number, distance:number) {
  return -Math.atan(2*curvature(distance)*Math.max(0,-z-4))
}
