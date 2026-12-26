import { CanvasTexture, SRGBColorSpace } from 'three'

// Rectangles in the texture are measured from the top left.
export type Tile = [x: number, y: number, width: number, height: number]
export const white: Tile = [1856, 1984, 0, 0]
export const tube: Tile = [1984, 1984, 0, 0]
export const canopy: Tile = [1536, 1920, 256, 128]
export const windowTile = (index: number): Tile => [index * 256, 1024, 256, 256]
export const shelfTile = (index: number): Tile => windowTile(index + 4)
export const signTile = (index: number): Tile => [(index % 4) * 512, Math.floor(index / 4) * 128, 512, 128]
export const brick: Tile = [0, 1280, 1024, 768]
export const grille: Tile = [1024, 1280, 512, 512]
export const blind: Tile = [1024, 1792, 384, 128]
export const clock: Tile = [1408, 1792, 128, 128]
export const eyes: Tile = [1024, 1920, 512, 128]
export const plaster: Tile = [1536, 1280, 512, 384]
export const tileFloor: Tile = [1536, 1664, 256, 256]
export const paving: Tile = [1792, 1664, 256, 256]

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
  let seed = 7231
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rect = (fill: string | CanvasGradient, x: number, y: number, w: number, h: number) => {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  const wash = (tile: Tile, ...stops: string[]) => {
    const [,y,,h] = tile
    const g = c.createLinearGradient(0,y,0,y+h)
    stops.forEach((color,i) => g.addColorStop(i/(stops.length-1),color))
    rect(g,...tile)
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

  for (let i = 0; i < 4; i++) {
    const [x, y] = windowTile(i)
    const wood = ['#54323a', '#344c61', '#624041', '#24475b'][i % 4]
    rect(wood, x, y, 256, 256)
    const glass = c.createLinearGradient(0, y, 0, y + 256)
    glass.addColorStop(0, '#191f3b')
    glass.addColorStop(1, ['#5990a3', '#507e94', '#e2a26a', '#346683'][i % 4])
    c.fillStyle = glass
    c.fillRect(x + 14, y + 14, 228, 228)
    if (i === 1 || i === 2) {
      for (let j = 0; j < 11; j++) {
        const dx = x + (j < 6 ? 14 : 143) + (j % 6)*18
        rect(j % 2 ? '#f6dcb042' : '#fffbef60',dx,y+68,16,174)
      }
    }
    wash([x+14,y+14,228,228], '#090e24b8','#35546c16','#8ec2ce24','#1112257a')
    rect(wood, x, y + 68, 256, 11)
    rect(wood, x + 122, y, 12, 256)
    for (const dx of [13,134]) rect('#0b112b7f',x+dx,y+79,9,163)
    rect('#100e1f7f',x+14,y+79,228,8)
    rect('#ffeccc5c',x+14,y+240,228,3)
  }

  // Four recessed displays share the former ground-floor window tiles. Light
  // falls across the stock, leaving the ends and the shelf undersides in shade.
  const stock = [
    ['#f5ffff','#74bec1','#ebfff1','#dbe1fc','#5384bb'],
    ['#deae57','#a05531','#db7261','#e3d4b3','#8c823a'],
    ['#cf5546','#eda63e','#3e8492','#ede1b2','#75884a'],
    ['#405e6b','#7f928a','#cc8345','#617592','#d6c7ab'],
  ]
  stock.forEach((palette,i) => {
    const tile = shelfTile(i), [x,y] = tile
    const rows = i === 0 ? 6 : i === 3 ? 3 : 4
    const pitch = 220/rows
    rect(i === 0 ? '#375c61' : '#38252b',...tile)
    for (let j = 0; j < rows; j++) {
      const bottom = y + 232 - j*pitch
      wash([x+6,bottom-pitch,244,pitch], '#130f1bcd',i === 0 ? '#79b5b6b3' : '#ae775aaa','#100d16bd')
      for (let u = x+10; u < x+225;) {
        const width = 8 + Math.floor(random()*pitch*.46)
        const h = pitch*(.36 + random()*.42)
        const color = palette[Math.floor(random()*palette.length)]
        const py = bottom-h-4
        if (i === 1 || (i === 0 && random() < .24)) {
          rect(color,u,py+5,width,h-5)
          rect('#f8dfac',u+width*.2,py,width*.6,6)
          rect('#ffedbd99',u+1,py+8,2,h*.53)
        } else rect(color,u,py,width,h)
        rect('#1a112c59',u+width*.8,py+5,width*.2,h-5)
        rect(i === 0 ? '#1a8a95' : '#f9e9caad',u,py+h*.55,width,h*.19)
        rect('#38273987',u+2,py+h*.36,width*.47,1.5)
        u += width + 1 + random()*4
      }
      rect(i === 0 ? '#83adab' : '#a36744',x+6,bottom-5,244,5)
      rect(i === 0 ? '#ebffff' : '#ffdc98',x+6,bottom-5,244,1.5)
    }
    const light = c.createRadialGradient(x+124,y+54,8,x+124,y+54,193)
    light.addColorStop(0,i === 0 ? '#b4ffff4c' : '#ffac5354')
    light.addColorStop(.48,'#2823351e')
    light.addColorStop(1,'#0a0c1dcc')
    rect(light,...tile)
    wash(tile,'#130e1ac9','#1b153800','#180d2400','#0c0a1bd7')
  })

  for (const tile of [tileFloor,paving]) {
    const [x,y] = tile
    rect('#71685d',...tile)
    for (let i=0;i<4;i++) for(let j=0;j<4;j++) {
      const u=x+i*64, v=y+j*64
      rect(['#efe8dc','#f3f0e6','#e5ded2'][Math.floor(random()*3)],u,v,63,63)
      rect('#ffffff88',u,v,63,1.5)
      rect('#51433145',u,v+61,63,2)
    }
    wash(tile,...(tile===paving ? ['#24162dad','#472e2111','#261d3100','#31223838'] : ['#15132bd9','#56403354','#ffdb8f47','#17152835']))
  }
  wash(plaster,'#423541','#dad6d2','#fffcf9','#e3dbd2','#756164')
  for (let i=0;i<600;i++) {
    const top = random() < .5
    const h = 4 + random()**3*123
    rect('#3c231a0c',1536+random()*508,1280+(top ? 0 : 384-h),.5+random()*3,h)
  }

  c.save()
  c.beginPath(); c.rect(...canopy); c.clip()
  rect('#d1d4c8',...canopy)
  for (let i=0;i<280;i++) {
    const x=1536+random()*256,y=1920+random()*128
    const size=1.5+random()*2.6
    for(let j=0;j<13;j++) {
      c.fillStyle=['#22261f6e','#79745a79','#faf9cf74','#fffadcaa'][Math.floor(j/4)]
      c.beginPath()
      c.ellipse(x+(random()-.5)*26,y+(random()-.5)*18-j*.44,size,size*.46,random()*Math.PI,0,Math.PI*2)
      c.fill()
    }
  }
  c.restore()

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
  for (let n = 0; n < blind[3]; n += 8) {
    rect('#cbc9cb', 1024, 1792 + n, blind[2], 4)
    rect('#e8ebeb', 1024, 1796 + n, blind[2], 4)
  }
  c.save()
  rect('#a24e30',...clock)
  c.translate(clock[0]+64,clock[1]+64)
  c.fillStyle='#ffe9b3';c.strokeStyle='#40283a';c.lineWidth=5
  c.beginPath();c.arc(0,0,55,0,Math.PI*2);c.fill();c.stroke()
  for(let j=0;j<12;j++) {
    rect('#40283a',-2,39,4,10)
    c.rotate(Math.PI/6)
  }
  c.beginPath();c.moveTo(-21,-15);c.lineTo(0,0);c.lineTo(29,-17);c.stroke()
  c.restore()
  // A separate face for each side of the square above the stupa dome.
  wash(eyes,'#e99a31','#ffdf79','#ffc642')
  c.save()
  c.translate(1280,1920)
  for (const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    c.fillStyle='#272037'
    c.beginPath();c.moveTo(28,52)
    c.bezierCurveTo(62,4,137,3,233,29)
    c.bezierCurveTo(151,22,99,20,28,52);c.fill()
    c.beginPath();c.moveTo(23,72)
    c.bezierCurveTo(108,25,155,77,223,44)
    c.bezierCurveTo(161,109,78,78,23,72);c.fill()
    c.fillStyle='#fffbe3'
    c.beginPath();c.moveTo(40,72)
    c.bezierCurveTo(97,49,149,76,196,60)
    c.bezierCurveTo(159,92,93,79,40,72);c.fill()
    c.fillStyle='#272037'
    c.beginPath();c.ellipse(115,69,18,13,0,0,Math.PI*2);c.fill()
    c.restore()
  }
  c.fillStyle='#ce3422';c.beginPath();c.arc(0,31,11,0,Math.PI*2);c.fill()
  c.lineWidth=7;c.strokeStyle='#164572';c.beginPath();c.moveTo(1,118)
  c.bezierCurveTo(-29,96,-30,83,0,79);c.bezierCurveTo(26,75,17,97,-3,90);c.stroke()
  c.restore()
  // Alpha stores baked lamp strength. The city is a single opaque mesh.
  c.globalCompositeOperation='destination-out'
  rect('#0004',0,0,2048,1024)
  rect('#000b',1024,1024,1024,256)
  rect('#000e',1920,1920,128,128)
  rect('#0004',...tileFloor)
  c.globalCompositeOperation='source-over'
  const grain = c.getImageData(0,1280,2048,640)
  for (let i=0;i<grain.data.length;i+=4) {
    const n=(random()-.5)*31
    for (let j=0;j<3;j++) grain.data[i+j]+=n
  }
  c.putImageData(grain,0,1280)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}
