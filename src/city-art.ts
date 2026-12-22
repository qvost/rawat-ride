import { CanvasTexture, SRGBColorSpace } from 'three'

// Rectangles in the texture are measured from the top left.
export type Tile = [x: number, y: number, width: number, height: number]
export const white: Tile = [1760, 1760, 0, 0]
export const windowTile = (index: number): Tile => [index * 256, 1024, 256, 256]
export const signTile = (index: number): Tile => [(index % 4) * 512, Math.floor(index / 4) * 128, 512, 128]
export const brick: Tile = [0, 1280, 1024, 768]
export const grille: Tile = [1024, 1280, 512, 512]
export const blind: Tile = [1024, 1792, 512, 256]

export const shops = [
  ['औषधि पसल', 'PHARMACY', 0x028b76],
  ['हिमाल चिया', 'TEA HOUSE', 0xb64329],
  ['काठमाडौं मोमो', 'MOMO', 0xc62d3d],
  ['ताजा फलफूल', 'FRESH FRUIT', 0x198052],
  ['साइकल मर्मत', 'CYCLE REPAIR', 0x22649a],
  ['पाटन मिठाई', 'SWEETS', 0xa83554],
  ['तरकारी बजार', 'MARKET', 0x227578],
  ['रातो क्याफे', 'CAFE', 0xad3431],
  ['किराना पसल', 'GENERAL STORE', 0x315c91],
  ['पुस्तक पसल', 'BOOKS', 0xb24830],
  ['लस्सी घर', 'LASSI', 0x265b97],
  ['फूल पसल', 'FLOWERS', 0xc04868],
  ['भक्तपुर दही', 'JUJU DHAU', 0x41599a],
  ['नेपाली खाना', 'THAKALI', 0xad3b34],
  ['ताजा बेकरी', 'BAKERY', 0x24616c],
  ['हस्तकला', 'HANDICRAFTS', 0x97402f],
] as const

export function cityTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const rect = (fill: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  rect('#fff', 0, 0, 2048, 2048)
  c.textAlign = 'center'
  shops.forEach(([nepali, english, tint], i) => {
    const color = '#' + tint.toString(16).padStart(6, '0')
    for (let row = 0; row < 2; row++) {
      const [x, y, w, h] = signTile(i + row * 16)
      const ink = row ? color : '#fffae2'
      rect(row ? '#fff0c8' : color, x, y, w, h)
      if (i === 0) {
        rect(ink, x + 32, y + 48, 82, 30)
        rect(ink, x + 58, y + 22, 30, 82)
      } else {
        for (const offset of [30, w - 30]) {
          c.save()
          c.translate(x + offset, y + h / 2)
          c.rotate(Math.PI / 4)
          rect(ink, -9, -9, 18, 18)
          c.restore()
        }
      }
      c.fillStyle = ink
      c.font = row ? '900 80px Arial, sans-serif' : 'bold 76px "Noto Sans Devanagari", sans-serif'
      c.fillText(row ? english : nepali, x + (i ? 256 : 302), y + 95, i ? 394 : 338)
    }
  })

  for (let i = 0; i < 8; i++) {
    const [x, y] = windowTile(i)
    const wood = ['#54323a', '#344c61', '#624041', '#24475b'][i % 4]
    rect(wood, x, y, 256, 256)
    const glass = c.createLinearGradient(0, y, 0, y + 256)
    glass.addColorStop(0, '#191f3b')
    glass.addColorStop(1, ['#5990a3', '#507e94', '#e2a26a', '#346683'][i % 4])
    c.fillStyle = glass
    c.fillRect(x + 14, y + 14, 228, 228)
    c.fillStyle = '#e7ffff1c'
    c.beginPath()
    c.moveTo(x + 14, y + 183)
    c.lineTo(x + 156, y + 14)
    c.lineTo(x + 242, y + 14)
    c.lineTo(x + 55, y + 242)
    c.lineTo(x + 14, y + 242)
    c.fill()
    if (i < 4) {
      rect(wood, x, y + 68, 256, 11)
      rect(wood, x + 122, y, 12, 256)
    } else {
      rect(wood, x, y + 42, 256, 9)
      rect(wood, x + 71, y, 8, 256)
      rect(wood, x + 177, y, 8, 256)
      for (let j = 0; j < 10; j++) {
        rect(['#cf6551', '#95ad84', '#e0b670'][j % 3], x + 14 + j * 23, y + 184 - (j % 3) * 7, 17, 31)
      }
      rect('#543243', x, y + 210, 256, 20)
    }
    rect('#0c153842', x + 8, y + 9, 240, 27)
  }

  const [x, y, w, h] = brick
  rect('#d3c2ba', x, y, w, h)
  for (let r = 0; r < 32; r++) {
    for (let b = 0; b < 16; b++) {
      const dx = x + b * 64 + r % 2 * 32
      const tint = ['#f2e6e0', '#fff', '#ebe7eb', '#f9f4f4', '#f4efe8'][(b * 11 + r * 17 + r * b) % 5]
      rect(tint, dx, y + r * 24, Math.min(62, w - dx), 22)
      if (b === 0 && r % 2) rect(tint, x, y + r * 24, 30, 22)
    }
  }
  rect('#392434', ...grille)
  c.save()
  c.beginPath()
  c.rect(...grille)
  c.clip()
  c.translate(1280, 1536)
  c.rotate(Math.PI / 4)
  for (let n = -360; n < 360; n += 30) {
    rect('#92503a', n, -360, 9, 720)
    rect('#864334', -360, n, 720, 9)
  }
  c.restore()
  for (let n = 0; n < 256; n += 16) {
    rect('#cbc9cb', 1024, 1792 + n, 512, 4)
    rect('#e8ebeb', 1024, 1796 + n, 512, 10)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}
