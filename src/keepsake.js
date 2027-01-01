// Ditt fält: a picture of where your attention went.
// One loop of light for every step, clockwise from the top. A loop is longest where you stayed longest.
// Side roads you took grow from their loop as branches, blue one way and gold the other. The answers you have been to are stars around it all,
// each with its people beside it, and the six steps of the field and you close a ring around the middle.
// Whoever has come home has a star in the middle, and a thread to it from everywhere they have been.
import { reach } from './memory.js'

const W = 1080, H = 1350, TAU = Math.PI * 2, FONT = '"Ysabeau Variable",Optima,Candara,sans-serif'

// the same journey always gives the same picture
const rng = a => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

// steps: [{ title, color, secs, ways }], answers: [{ color, secs, seen, ways }], ways: [{ side, color, secs, seen }], lab: six yes or no. home: have you been to the last star? line: a sentence under the name. date: a Date.
export async function drawField(canvas, { steps, answers = [], lab = [], home, line, date }) {
  canvas.width = W; canvas.height = H
  try { await Promise.all(['250 76px', '400 27px'].map(f => document.fonts.load(f + ' ' + FONT))) } catch {}
  const g = canvas.getContext('2d'), cx = W / 2, cy = 548, n = steps.length
  const R = rng(steps.reduce((a, s, i) => a + Math.round(s.secs * 10) * (i * 31 + 7), 17)), Q = rng(29) // the side roads have dice of their own, so that they leave the loops as they were
  const been = steps.filter(s => s.secs > 0), usual = been.reduce((a, s) => a + s.secs, 0) / Math.max(1, been.length)

  // night, and a few stars
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#01030a'); bg.addColorStop(.5, '#070c22'); bg.addColorStop(1, '#02040d')
  g.fillStyle = bg; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 260; i++) { const x = R() * W, y = R() * H, d = Math.hypot(x - cx, y - cy); g.globalAlpha = (.08 + .5 * Math.pow(R(), 4)) * Math.min(1, d / 420); g.fillStyle = '#cfe0ff'; g.beginPath(); g.arc(x, y, .6 + R() * 1.1, 0, TAU); g.fill() }
  g.globalAlpha = 1

  // the loops, on a layer of their own so that they can glow
  const layer = Object.assign(document.createElement('canvas'), { width: W, height: H }), l = layer.getContext('2d')
  l.globalCompositeOperation = 'lighter'; l.lineCap = 'round'
  const at = (a0, L, th, lean) => { const r = L * Math.pow(Math.sin(th), 2), a = a0 + (th - Math.PI / 2) * .6 + lean * Math.sin(th); return [cx + r * Math.cos(a), cy + r * Math.sin(a)] }
  const tips = steps.map((s, k) => {
    const a0 = -Math.PI / 2 + k / n * TAU, f = reach(s.secs, usual), L = 150 + 262 * f, lines = 13 + Math.round(11 * f)
    for (let m = 0; m < lines; m++) {
      const u = (m + 1) / lines, Lm = L * Math.pow(u, .72) * (.97 + .06 * R()), lean = (R() - .5) * .16
      l.beginPath(); for (let j = 0; j <= 72; j++) { const [x, y] = at(a0, Lm, j / 72 * Math.PI, lean); j ? l.lineTo(x, y) : l.moveTo(x, y) }
      l.strokeStyle = s.color; l.globalAlpha = (.07 + .2 * u * u) * (.75 + .25 * f); l.lineWidth = 1.5; l.stroke()
      // motes of light riding the loop
      for (let q = 0, c = 5 + Math.round(9 * u); q < c; q++) { const [x, y] = at(a0, Lm, (.06 + .88 * R()) * Math.PI, lean), b = Math.pow(R(), 3); l.globalAlpha = .25 + .7 * b; l.fillStyle = b > .5 ? '#fff6ea' : s.color; l.beginPath(); l.arc(x, y, .8 + 1.5 * b, 0, TAU); l.fill() }
    }
    return [a0, L]
  })
  // a branch: a few strands that leave together, spread and end in a bud of light
  const bud = (x, y, r, c) => { const h = l.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, '#fff8ee'); h.addColorStop(.16, c); h.addColorStop(1, 'rgba(0,0,0,0)'); l.globalAlpha = .95; l.fillStyle = h; l.beginPath(); l.arc(x, y, r, 0, TAU); l.fill() }
  const branch = ([x, y], dir, turn, len, c, strands) => {
    for (let m = 0; m < strands; m++) {
      const sp = strands > 1 ? (m / (strands - 1) - .5) : 0, long = len * (1 - .5 * Math.abs(sp)) * (.94 + .12 * Q()), e = dir + turn * .55 + sp * .75, X = x + Math.cos(e) * long, Y = y + Math.sin(e) * long, mx = x + Math.cos(dir) * long * .5, my = y + Math.sin(dir) * long * .5
      l.strokeStyle = c; l.globalAlpha = .62 - .5 * Math.abs(sp); l.lineWidth = 1.8; l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(mx, my, X, Y); l.stroke(); bud(X, Y, Math.abs(sp) < .1 ? 17 : 8, c)
    }
  }
  steps.forEach((s, k) => (s.ways ?? []).filter(w => w.seen).forEach(w => { const [a0, L] = tips[k], d = w.side === 'ut' ? -1 : 1; branch(at(a0, L, Math.PI * (.5 + d * .13), 0), a0 + d * .30, d, 62 + 58 * reach(w.secs, usual), w.color, 5) }))
  // the answers, between the loops and furthest out
  const far = 500, spot = k => { const a = -Math.PI / 2 + (k + .5) / answers.length * TAU; return [cx + far * Math.cos(a), cy + far * Math.sin(a), a] }
  answers.forEach((s, k) => {
    if (!s.seen) return
    const [x, y, a] = spot(k), f = reach(s.secs, usual)
    if (answers[(k + 1) % answers.length].seen) { l.strokeStyle = '#ffd3a1'; l.globalAlpha = .26; l.lineWidth = 1.3; l.beginPath(); l.arc(cx, cy, far, a + .05, a + TAU / answers.length - .05); l.stroke() }
    bud(x, y, 20 + 14 * f, s.color)
    for (const w of s.ways ?? []) if (w.seen) { const e = a + (w.side === 'ut' ? -1 : 1) * 2.6, X = x + Math.cos(e) * 36, Y = y + Math.sin(e) * 36; l.strokeStyle = w.color; l.globalAlpha = .5; l.lineWidth = 1.4; l.beginPath(); l.moveTo(x, y); l.lineTo(X, Y); l.stroke(); bud(X, Y, 10, w.color) }
  })
  lab.forEach((on, k) => { if (!on) return; const a = -Math.PI / 2 + k / lab.length * TAU; l.strokeStyle = '#ffc68a'; l.globalAlpha = .8; l.lineWidth = 2.2; l.beginPath(); l.arc(cx, cy, 74, a + .07, a + TAU / lab.length - .07); l.stroke() })
  // home: every branch and every star sends a thread to the middle
  if (home) {
    const thread = (x, y, c, k) => { const mx = (x + cx) / 2 - (y - cy) * .10 * k, my = (y + cy) / 2 + (x - cx) * .10 * k, h = l.createLinearGradient(x, y, cx, cy); h.addColorStop(0, c); h.addColorStop(1, '#fff0d8'); l.strokeStyle = h; l.globalAlpha = .30; l.lineWidth = 1.1; l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(mx, my, cx, cy); l.stroke() }
    answers.forEach((s, k) => { const [x, y] = spot(k); thread(x, y, s.color, k & 1 ? 1 : -1) })
  }
  // the core they all pass through
  const core = l.createRadialGradient(cx, cy, 0, cx, cy, 84); core.addColorStop(0, 'rgba(255,244,226,.8)'); core.addColorStop(.2, 'rgba(255,214,170,.3)'); core.addColorStop(1, 'rgba(255,190,140,0)')
  l.globalAlpha = 1; l.fillStyle = core; l.beginPath(); l.arc(cx, cy, 84, 0, TAU); l.fill()

  // glow: the same layer, small and soft, laid under itself twice
  g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
  for (const [d, a] of [[30, .45], [9, .6]]) {
    const s = Object.assign(document.createElement('canvas'), { width: W / d | 0, height: H / d | 0 }), c = s.getContext('2d')
    c.imageSmoothingQuality = 'high'; c.drawImage(layer, 0, 0, s.width, s.height); g.globalAlpha = a; g.drawImage(s, 0, 0, W, H)
  }
  g.globalAlpha = 1; g.drawImage(layer, 0, 0)
  g.globalCompositeOperation = 'source-over'

  // and the last star itself, over everything else
  if (home) {
    g.globalCompositeOperation = 'lighter'
    for (const [dx, dy, L, w] of [[1, 0, 360, 3.4], [0, 1, 360, 3.4], [.7071, .7071, 130, 1.8], [.7071, -.7071, 130, 1.8]]) { const h = g.createLinearGradient(cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L); for (const [t, a] of [[0, 0], [.22, .30], [.5, 1], [.78, .30], [1, 0]]) h.addColorStop(t, `rgba(255,${a > .5 ? '246,230' : '214,160'},${a})`); g.strokeStyle = h; g.lineWidth = w; g.beginPath(); g.moveTo(cx - dx * L, cy - dy * L); g.lineTo(cx + dx * L, cy + dy * L); g.stroke() }
    g.globalCompositeOperation = 'source-over'
  }

  // the names of the steps, at the tip of each loop
  g.font = '400 25px ' + FONT; g.textBaseline = 'middle'; g.fillStyle = 'rgba(243,241,236,.74)'; g.shadowColor = 'rgba(2,4,13,.95)'; g.shadowBlur = 12
  steps.forEach((s, k) => {
    const [a, L] = tips[k], c = Math.cos(a), slant = Math.abs(c) > .3 && Math.abs(c) < .6, r = L + (slant ? 34 : 26), x = cx + r * c, y = cy + r * Math.sin(a)
    g.textAlign = c > .3 ? 'left' : c < -.3 ? 'right' : 'center'
    g.fillText(s.title, x - (slant ? Math.sign(c) * g.measureText(s.title).width * .25 : 0), y + (Math.abs(c) <= .3 ? Math.sign(Math.sin(a)) * 6 : 0))
  })

  // the name, what you gave, and when
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  g.fillStyle = '#f3f1ec'; g.font = '250 76px ' + FONT; g.shadowColor = 'rgba(140,175,255,.4)'; g.shadowBlur = 44
  g.fillText('Medvetandefältet', cx, 1168); g.shadowBlur = 0
  g.fillStyle = 'rgba(243,241,236,.78)'; g.font = '400 30px ' + FONT
  if (line) g.fillText(line, cx, 1226)
  g.fillStyle = 'rgba(243,241,236,.46)'; g.font = '400 24px ' + FONT
  g.fillText(date.toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' }), cx, line ? 1274 : 1226)
}
