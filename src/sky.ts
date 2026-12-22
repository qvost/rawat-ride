type Point = [number, number]
type Paint = string | CanvasGradient

/** Partial panorama for the road camera. Horizon is 68% down, light comes from the left. */
export function createSky() {
  const canvas = document.createElement('canvas')
  const scale = matchMedia('(pointer: coarse)').matches ? 1.25 : 2
  canvas.width = 1600 * scale
  canvas.height = 800 * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)

  let state = 11991
  function rand() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  function gradient(top: number, bottom: number, ...colors: string[]) {
    const g = ctx.createLinearGradient(0, top, 0, bottom)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function oval(x: number, y: number, w: number, h: number, fill: Paint) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = gradient(0, 525, '#118ded', '#22abfa', '#60cfff', '#ade9ff', '#fff3df')
  ctx.fillRect(0, 0, 1600, 800)
  const glow = ctx.createRadialGradient(426, 108, 1, 426, 108, 515)
  glow.addColorStop(0, '#fff5cc42')
  glow.addColorStop(1, '#fff6ba00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1600, 800)

  function wisp(x: number, y: number, span: number, height: number, tint: string) {
    ctx.fillStyle = tint
    ctx.beginPath()
    ctx.moveTo(x - span, y)
    ctx.bezierCurveTo(x - .3*span,y-height*.5, x,y-height*2, x+span,y-height)
    ctx.bezierCurveTo(x + span*.45,y-height*.81, x+span*.02,y+height*.32,x-span,y)
    ctx.fill()
  }
  for(let i=0;i<21;i++) wisp(rand()*1600,80+rand()*300, 29+rand()*142,2+rand()*7,'#e0ffff44')

  function cloud(x: number, y: number, scale: number, flip: number) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(scale*flip,scale * (.67 + .4*rand()))
    const highlights = gradient(-170,0,'#fffef6','#fffef7','#e8f9ff','#c1e7ff')
    const shadows = gradient(-135,12,'#e4f9ff','#c2e6ff','#9ccff8')
    const lobes: [number,number,number][] = [
      [-150,-20,38],[-128,-62,29],[-82,-61,51],[-35,-103,62],[10,-79,38],
      [53,-66,35],[75,-42,42],[113,-18,31],[138,-11,17],[159,-3,9],
    ]
    // Paint the lobed silhouette in one path so the lower washes run through it.
    ctx.beginPath()
    function puff(cx: number, cy: number, r: number, h = r) {
      ctx.moveTo(cx+r,cy)
      ctx.ellipse(cx,cy,r,h,0,0,Math.PI*2)
    }
    puff(-9,-9,167,39)
    for (const [u,v,r] of lobes) {
      puff(u,v,r)
      puff(u,v*.57,r*.85,r*1.13)
      for (let j = 0; j < 7; j++) {
        const a = rand() * Math.PI
        puff(u + Math.cos(a) * r*.89, v - Math.sin(a) * r*.89, r * (.13 + .2*rand()))
      }
    }
    ctx.fillStyle = highlights
    ctx.fill()
    ctx.clip()
    ctx.beginPath()
    puff(-17,10,181,36)
    for (const [u,v,r] of lobes) {
      const dx = flip*r*(.54+.15*rand()), dy = r * (.4+rand()*.34)
      puff(u + dx,v + dy,r*.91,r*.8)
      puff(u + dx - r*.42,v + dy - r*.39, r*.39)
    }
    ctx.fillStyle = shadows
    ctx.fill()
    for (let i=0; i<10; i++) {
      const u = -110 + i*23, v = -8 - rand()*30, r = 13 + rand()*17
      if (rand()<.33) continue
      oval(u,v,r,r*.77,'#edfaff')
      oval(u+flip*r*.34,v+r*.19,r*.89,r*.6,'#c9e9ff')
    }
    oval(0,21,180,37,gradient(-10,25,'#bfdeff','#a2d5ff'))
    ctx.restore()
    for (let j = 0; j < 7; j++) {
      wisp(x+(rand()-.5)*340*scale,y+scale*(rand()*21+2),scale*(27+rand()*80),scale*(2+rand()*4),'#f3ffffb3')
    }
  }
  cloud(52,244,1.34,-1)
  cloud(265,283,1.2,1)
  cloud(458,285,.64,1)
  cloud(570,295,.35,1)
  cloud(1530,255,1.62,1)
  cloud(1330,311,1.32,-1)
  cloud(1112,270,.97,-1)
  cloud(990,299,.51,-1)
  cloud(923,319,.27,1)
  cloud(647,328,.25,1)
  cloud(658,219,.28,-1)
  cloud(941,166,.195,1)

  // Fracture the outlines without rounding off each hand-placed summit.
  function ridge(points: Point[], scale: number, minLength=4) {
    const out = [points[0]]
    function split(a: Point, b: Point) {
      const dx = b[0]-a[0], dy = b[1]-a[1]
      if (Math.abs(dx)+Math.abs(dy) < minLength) {
        out.push(b)
        return
      }
      const t = .3 + rand()*.4
      const d = (rand()-.5)*scale
      const mid: Point = [a[0]+dx*t-dy*d,a[1]+dy*t+dx*d]
      split(a,mid)
      split(mid,b)
    }
    for (let i=1;i<points.length;i++) split(points[i-1],points[i])
    return out
  }
  function paint(fill: Paint, points: Point[]) {
    ctx.fillStyle = fill
    ctx.beginPath()
    for (const [x,y] of points) ctx.lineTo(x,y)
    ctx.closePath()
    ctx.fill()
  }
  function massif(summits: Point[], base: number, distant: boolean) {
    const outline = ridge(summits,.25,2.5)
    const shade = distant ? '#a7cdf5' : '#6e90d4'
    const blue = distant ? '#deedff' : '#a4c8fa'
    const rock = distant ? '#97c0ea' : '#4c6db4'
    const ice = distant ? '#effcff' : '#fffef2'
    const foot: Point[] = [[1730,base],[-130,base]]
    ctx.save()
    paint(shade,[...outline,...foot])
    ctx.clip()
    for (let i=1;i<summits.length;i++) {
      const [x,top] = summits[i-1], [end,h] = summits[i]
      const span = end-x, sunny = h < top
      const dx = Math.min(top,h) - base
      const fall = dx * (.05+rand()*.44) * (sunny ? 1 : -.81)
      const snow: Point[] = [[x-1,top-26],[end+1,h-26],[end,h]]
      const count = Math.ceil(span/6)
      for(let j=count;j>=0;j--) {
        const v = j/count
        const start = top+(h-top)*v
        const drop = (base-start)*(.07+rand()*.45)
        snow.push([x + v*span + fall*(drop/(base-start)), start + drop])
      }
      if (sunny) {
        paint(blue,[[x-3,top-25],[end,h-25],...ridge([[end,h],[end+fall,base]],.24),[x+fall-2,base]])
      }
      paint(sunny ? ice : blue,ridge(snow,.14))
      for (let j=0;j<count*1.35;j++) {
        const v=rand(), wx=x+v*span, wy=top+v*(h-top)
        const length = (base-wy)*(.36+rand()*.68)
        const drift = (fall+(rand()-.5)*60)*length/(base-wy)
        const width = (1.5+rand()*19) * (sunny ? .74 : 1)
        const tip = rand() * .26
        const spine = ridge([[wx+tip*drift,wy+length*tip],[wx+drift*.48,wy+length*.48],[wx+drift,wy+length]],.18)
        const edge: Point[] = spine.map(([x,y],k) => [x+width*(.23+rand())*k/spine.length,y])
        paint(rand()<.38 ? rock : sunny ? blue : shade, [...spine,...edge.reverse()])
        if (j%3 === 0) {
          const [sx,sy] = spine[0]
          paint(ice,[[sx,sy],[sx+width*.33,sy+5],[sx+drift*.4,sy+length*.45]])
        }
      }
    }
    if (!distant) {
      // Stepped ice shelves on the sunlit face of the central peak.
      const plane = (color: string, ...outline: Point[]) => paint(color,ridge(outline,.17,1.5))
      plane('#9fcaff',[800,244],[858,305],[843,299],[853,317],[821,291],[828,316],[803,287])
      plane('#6b92d3',[800,247],[823,289],[817,286],[833,309],[818,301],[822,312],[805,294],[794,297],[779,326],[780,292])
      plane('#fffef4',[729,319],[758,283],[766,290],[801,241],[799,267],[793,271],[796,274],[787,285],[787,291],[764,317],[772,300],[742,329],[754,307])
      plane('#fff6db',[800,248],[791,268],[796,265],[783,279],[773,287],[781,276])
      plane('#ffffff',[801,253],[805,264],[814,270],[810,274],[822,289],[814,284],[806,271])
      plane('#7eacec',[796,257],[787,274],[787,267],[779,278],[780,273])
      plane('#83a9e3',[799,274],[802,286],[809,291],[796,292],[782,318])
      plane('#f0faff',[793,281],[789,300],[794,297],[778,322],[751,345],[766,322])
      plane('#c1e6ff',[758,290],[780,306],[782,302],[764,297],[767,298])
      plane('#fffdf1',[826,270],[839,296],[829,286],[827,288],[811,268])
      plane('#ccedff',[849,297],[858,290],[875,313],[861,306],[863,318])
      for(let k=0;k<70;k++) {
        const x = 700+rand()*200, y = 298 + rand()*105 + Math.abs(x-800)*.48
        const w = rand()*9
        paint(rand()<.65 ? '#557ec0' : ice, [[x,y],[x+w,y-2],[x+w*1.6,y+1],[x-3,y+rand()*6]])
      }
    }
    ctx.fillStyle = gradient(base-210,base,'#b8deff00','#c2eaff77','#ffefdcff')
    ctx.fillRect(0,0,1600,base)
    ctx.restore()
  }
  massif([[-25,298],[56,224],[110,311],[205,260],[289,316],[362,243],[420,332],[501,278],[546,322],[581,299],[641,342],[704,291],[740,322],[778,304],[880,347],[947,278],[998,324],[1111,262],[1180,314],[1285,275],[1363,339],[1452,262],[1530,308],[1620,270]],468,true)
  massif([[-25,381],[60,294],[160,370],[238,317],[275,338],[338,284],[420,371],[476,333],[498,348],[557,293],[600,332],[633,319],[656,302],[688,326],[713,310],[735,316],[758,292],[768,295],[800,248],[816,266],[825,270],[849,296],[859,291],[888,323],[923,301],[960,336],[983,325],[1000,331],[1057,274],[1077,298],[1094,301],[1146,361],[1211,296],[1270,333],[1289,312],[1391,377],[1478,295],[1512,309],[1540,296],[1624,374]],530,false)

  for(let i=0;i<3;i++) {
    const line: Point[] = []
    for (let j=-1;j<20;j++) {
      const x = 89 * j
      const y = 358 + 53*i + (1-Math.abs(x-800)/800)*56 + (rand()-.5)*65
      line.push([x,y])
    }
    const tone = ['#85b2de','#699bc9','#4b88ae'][i]
    paint(gradient(330+i*53,493+i*58,tone,'#afdaea'),[...ridge(line,.18,3),[1700,810],[-100,810]])
  }
  return canvas
}
