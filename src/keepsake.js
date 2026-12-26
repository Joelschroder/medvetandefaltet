// Ditt fält: a picture of where your attention went.
// One loop of light for every step, clockwise from the top. A loop is longest where you stayed longest.
const W = 1080, H = 1350, TAU = Math.PI * 2, FONT = '"Ysabeau Variable",Optima,Candara,sans-serif'

// the same journey always gives the same picture
const rng = a => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const reach = s => 1 - Math.exp(-s / 7) // a few seconds already show, a long stay does not take over

// steps: [{ title, color, secs }]. line: a sentence under the name. date: a Date.
export async function drawField(canvas, { steps, line, date }) {
  canvas.width = W; canvas.height = H
  try { await Promise.all(['250 76px', '400 27px'].map(f => document.fonts.load(f + ' ' + FONT))) } catch {}
  const g = canvas.getContext('2d'), cx = W / 2, cy = 548, n = steps.length
  const R = rng(steps.reduce((a, s, i) => a + Math.round(s.secs * 10) * (i * 31 + 7), 17))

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
    const a0 = -Math.PI / 2 + k / n * TAU, f = reach(s.secs), L = 150 + 262 * f, lines = 13 + Math.round(11 * f)
    for (let m = 0; m < lines; m++) {
      const u = (m + 1) / lines, Lm = L * Math.pow(u, .72) * (.97 + .06 * R()), lean = (R() - .5) * .16
      l.beginPath(); for (let j = 0; j <= 72; j++) { const [x, y] = at(a0, Lm, j / 72 * Math.PI, lean); j ? l.lineTo(x, y) : l.moveTo(x, y) }
      l.strokeStyle = s.color; l.globalAlpha = (.07 + .2 * u * u) * (.75 + .25 * f); l.lineWidth = 1.5; l.stroke()
      // motes of light riding the loop
      for (let q = 0, c = 5 + Math.round(9 * u); q < c; q++) { const [x, y] = at(a0, Lm, (.06 + .88 * R()) * Math.PI, lean), b = Math.pow(R(), 3); l.globalAlpha = .25 + .7 * b; l.fillStyle = b > .5 ? '#fff6ea' : s.color; l.beginPath(); l.arc(x, y, .8 + 1.5 * b, 0, TAU); l.fill() }
    }
    return [a0, L]
  })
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

  // the names of the steps, at the tip of each loop
  g.font = '400 25px ' + FONT; g.textBaseline = 'middle'; g.fillStyle = 'rgba(243,241,236,.66)'
  steps.forEach((s, k) => {
    const [a, L] = tips[k], r = L + 26, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), c = Math.cos(a)
    g.textAlign = c > .3 ? 'left' : c < -.3 ? 'right' : 'center'
    g.fillText(s.title, x, y + (Math.abs(c) <= .3 ? Math.sign(Math.sin(a)) * 6 : 0))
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
