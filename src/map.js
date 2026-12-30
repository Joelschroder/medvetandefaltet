import { PARTS, CHAPTERS } from './journey.js'
import { FAMILIES } from './answers/list.js'
import { THINKERS, SIDES } from './thinkers/list.js'
import { PLACES } from './dimensions/list.js'
import { LAB } from './lab/list.js'
import { reach } from './memory.js'

// The map: a night sky where every place is a star. The journey is a thread of light down the middle, and what leaves it leaves it the way it does out there:
// blue to the left, gold to the right. A star is lit once you have been there, and shines more the more attention you gave it.
// On a narrow screen the sky is tall and you scroll through it. On a wide one all of it is seen at once, and the twelve answers stand in the shape of an eye.
const JOURNEY = PARTS.flatMap(p => p[1]), ANSWERS = FAMILIES.flatMap(f => f[1]), SIDEWAYS = [...PLACES, ...THINKERS], END = ['slutet', 'ditt-falt']
const NAME = { slutet: 'Det du gav', 'ditt-falt': 'Vad vill du se?' }
const chapter = Object.fromEntries(CHAPTERS.map(c => [c.id, c])), two = id => SIDEWAYS.filter(t => t.of === id)
export const STARS = [...JOURNEY, ...END, ...PLACES.map(p => p.id), ...LAB.map(c => c.id), 'svaren', ...ANSWERS, ...THINKERS.map(t => t.id), 'samtalet']

const TAU = Math.PI * 2, GOLD = [255, 211, 161], NIGHT = [150, 176, 255]
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ink = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const colour = id => { const c = chapter[id]; return rgb(c.side ? SIDES[c.side][1] : c.tunnel || c.lab ? c.pal.acc : c.pal.obj) }
const rng = a => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

// a soft curve through points
const through = pts => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const [p, a, b, q] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]; for (let j = 0; j < 16; j++) { const t = j / 16, f = k => .5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t); out.push([f(0), f(1)]) } } out.push(pts.at(-1)); return out }
const twig = (a, b, k = .5) => Array.from({ length: 17 }, (_, i) => { const t = i / 16, m = [a[0] + (b[0] - a[0]) * (1 - k * .3), a[1] + (b[1] - a[1]) * (1 - k) * .3], u = 1 - t; return [0, 1].map(q => u * u * a[q] + 2 * u * t * m[q] + t * t * b[q]) })

// a side road hangs down before it turns away, so that it passes under the name beside its star
const hang = (a, b) => Array.from({ length: 17 }, (_, i) => { const t = i / 16, u = 1 - t; return [a[0] + (b[0] - a[0]) * (.5 * u * t + t * t), a[1] + (b[1] - a[1]) * (1.7 * u * t + t * t)] })

// where everything stands. at: id -> [x, y, which way the name goes]. lines: [points, the stars it joins, colour]
function tall(W, top) {
  const at = {}, lines = [], heads = [], cx = W / 2, sx = Math.min(128, cx - 62), sway = k => cx + Math.sin(k * 1.15) * Math.min(26, W * .06)
  const spine = (ids, y, near, far) => {
    ids.forEach((id, k) => {
      at[id] = [sway(k), y, 'r']; const s = two(id)
      s.forEach(t => { const d = t.side === 'ut' ? -1 : 1; at[t.id] = [cx + d * sx, y + far * .43, 'b']; lines.push([hang(at[id], at[t.id]), [id, t.id], rgb(SIDES[t.side][1])]) })
      y += s.length ? far : near
    })
    return y
  }
  heads.push(['Resan', cx, top]); let y = spine([...JOURNEY, ...END], top + 52, 58, 104)
  const all = [...JOURNEY, ...END]; for (let i = 0; i < all.length - 1; i++) lines.push([null, [all[i], all[i + 1]], GOLD])
  // the field and you: a loop of its own
  const ry = 112, rx = Math.min(92, cx - 98), cy = y + 60 + ry; LAB.forEach((c, k) => { const a = -Math.PI / 2 + k / 6 * TAU; at[c.id] = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 'trrbll'[k]] })
  heads.push(['Fältet<br>och du', cx, cy - 24]); y = cy + ry + 92
  heads.push(['Tolv svar', cx, y]); at.svaren = [cx, y + 118, 't']; const key = [cx, y + 36]; y = spine(ANSWERS, y + 184, 92, 96)
  at.samtalet = [cx, y + 6, 'b']; const chain = ['svaren', ...ANSWERS, 'samtalet']; for (let i = 0; i < chain.length - 1; i++) lines.push([null, [chain[i], chain[i + 1]], GOLD])
  return { at, lines, heads, key, h: y + 86, paths: [all, chain], loop: LAB.map(c => c.id) }
}
function wide(W, H) {
  const at = {}, lines = [], heads = [], jx = Math.max(224, W * .17), all = [...JOURNEY, ...END], unit = Math.min(52, (H - 118) / (all.length - 1 + 4 * .85)); let y = 78
  heads.push(['Resan', jx, 26])
  all.forEach((id, k) => { at[id] = [jx + Math.sin(k * 1.15) * 16, y, 'r']; const s = two(id); s.forEach(t => { const l = t.side === 'ut'; at[t.id] = [jx + (l ? -96 : 100), y + unit * .86, l ? 'l' : 'r']; lines.push([hang(at[id], at[t.id]), [id, t.id], rgb(SIDES[t.side][1])]) }); y += unit * (s.length ? 1.85 : 1) })
  for (let i = 0; i < all.length - 1; i++) lines.push([null, [all[i], all[i + 1]], GOLD])
  // the eye: six answers to the right, going down, and six to the left, going up. The people stand along the lids.
  const ex = W - Math.max(352, W * .265), ey = H / 2 + 6, ry = Math.min(300, H / 2 - 56), rx = Math.min(300, Math.max(228, W * .19)), order = []
  ANSWERS.forEach((id, k) => {
    const right = k < 6, row = right ? k : 11 - k, d = right ? 1 : -1, t = (row * 2 - 5) / 6, u = t * .90; at[id] = [ex + d * rx * .52 * Math.pow(1 - u * u, .45), ey + ry * u - 8, 'b']; lines.push([[[ex, ey - 8], at[id].slice(0, 2)], ['svaren', id], NIGHT, .5])
    two(id).forEach((p, j) => { const n = right ? j : 1 - j, v = (row * 4 - 11 + n * 2) / 12; at[p.id] = [ex + d * rx * Math.pow(1 - v * v, .40), ey + ry * v, right ? 'r' : 'l']; lines.push([twig(at[id], at[p.id], .2), [id, p.id], rgb(SIDES[p.side][1])]) }); order.push(...two(id).map(p => p.id))
  })
  at.svaren = [ex, ey - 8, 'b']; at.samtalet = [ex, ey + ry + 10, 'b']; order.splice(12, 0, 'samtalet'); heads.push(['Tolv svar', ex, 26])
  const mx = (jx + 190 + ex - rx * .72 - 100) / 2, ly = H - 160; LAB.forEach((c, k) => { const a = -Math.PI / 2 + k / 6 * TAU; at[c.id] = [mx + Math.cos(a) * 74, ly + Math.sin(a) * 88, 'b'] }); heads.push(['Fältet och du', mx, ly - 142])
  return { at, lines, heads, key: null, h: H, paths: [all], loop: LAB.map(c => c.id), lids: order, note: [mx, 30] }
}

export function makeMap(root, { mem, go, still, forgot }) {
  root.innerHTML = '<div class="air"><canvas></canvas><canvas class="glow"></canvas><div class="note"><p></p><p class="count" aria-live="polite"></p></div><p class="key"></p><div class="names"></div><div class="forget"><p>Kartan sparas bara i den här webbläsaren.</p><button>Glöm min väg</button></div></div>'
  const air = root.firstChild, [sky, glow] = air.querySelectorAll('canvas'), names = air.querySelector('.names'), note = air.querySelector('.note'), key = air.querySelector('.key'), count = air.querySelector('.count'), forget = air.querySelector('.forget')
  note.firstChild.textContent = 'Varje stjärna är en plats. Den tänds när du har varit där en stund.'
  key.innerHTML = Object.values(SIDES).map(([n, c]) => `<span><i style="--k:${c}"></i>${n}</span>`).join('')

  function paint(m, W, H) {
    const D = Math.min(devicePixelRatio || 1, 2), R = rng(7), g = sky.getContext('2d'), l = glow.getContext('2d'), lit = id => !!mem.seen[id], bell = () => (R() + R() + R() - 1.5) / 1.5
    sky.width = W * D; sky.height = H * D; glow.width = W * D / 2; glow.height = H * D / 2; for (const c of [sky, glow]) { c.style.width = W + 'px'; c.style.height = H + 'px' }
    g.scale(D, D); l.scale(D / 2, D / 2); g.globalCompositeOperation = l.globalCompositeOperation = 'lighter'
    const dot = (x, y, r, s) => { g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
    for (let i = 0, n = W * H / 1500; i < n; i++) { const b = Math.pow(R(), 5); dot(R() * W, R() * H, .4 + .8 * b, ink(R() < .8 ? [196, 212, 255] : [255, 226, 196], .10 + .45 * b)) }
    // a line is a stream of motes, as everything here is. Between two lit stars it burns, otherwise you can just make it out
    const stream = (pts, c, on, wide = 1, soft = 1) => {
      let len = 0; const d = [0]; for (let i = 1; i < pts.length; i++) d.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = on ? 1.3 : 1; g.strokeStyle = ink(on ? c : NIGHT, (on ? .42 : .13) * soft); g.stroke()
      for (let n = len * (on ? 1.5 : .42) * soft; n > 0; n--) { const s = R() * len; let i = 1; while (d[i] < s) i++; const t = (s - d[i - 1]) / (d[i] - d[i - 1] || 1), [a, b] = [pts[i - 1], pts[i]], w = bell() * (on ? 5.5 : 3) * wide, q = Math.pow(R(), 4), nx = -(b[1] - a[1]), ny = b[0] - a[0], h = Math.hypot(nx, ny) || 1; dot(a[0] + (b[0] - a[0]) * t + nx / h * w, a[1] + (b[1] - a[1]) * t + ny / h * w, .5 + .7 * q, ink(on ? c : NIGHT, (on ? .25 + .65 * q : .16 + .3 * q) * soft)) }
    }
    const xy = id => m.at[id].slice(0, 2)
    const curve = {}; for (const ids of m.paths) { const p = through(ids.map(xy)); ids.slice(1).forEach((id, i) => { curve[ids[i] + id] = p.slice(i * 16, i * 16 + 17) }) }
    for (const [pts, ids, c, soft] of m.lines) stream(pts ?? curve[ids.join('')], c, ids.every(lit), pts ? .8 : 1.25, soft)
    const ring = m.loop, lp = through([...ring.slice(-1), ...ring, ...ring.slice(0, 2)].map(xy)); ring.forEach((id, i) => stream(lp.slice((i + 1) * 16, (i + 2) * 16 + 1), rgb(LAB[0].pal.acc), lit(id) && lit(ring[(i + 1) % 6]), 1))
    if (m.lids) { const o = m.lids, p = through([o.at(-1), ...o, o[0], o[1]].map(xy)); o.forEach((id, i) => stream(p.slice((i + 1) * 16, (i + 2) * 16 + 1), GOLD, false, .6, .8)) }
    // the stars
    const mean = STARS.reduce((a, id) => a + (mem.given[id] ?? 0), 0) / Math.max(1, STARS.filter(lit).length)
    for (const [id, [x, y]] of Object.entries(m.at)) {
      const c = colour(id), big = chapter[id].side || chapter[id].lab ? .78 : id === 'svaren' || id === 'samtalet' ? 1.2 : 1
      if (!lit(id)) { dot(x, y, 2.1 * big, ink([190, 206, 255], .75)); g.lineWidth = 1; g.strokeStyle = ink(NIGHT, .30); g.beginPath(); g.arc(x, y, 6.5 * big, 0, TAU); g.stroke(); continue }
      const f = reach(mem.given[id] ?? 0, mean), r = (24 + 24 * f) * big, h = l.createRadialGradient(x, y, 0, x, y, r); for (const [s, a] of [[0, .95], [.10, .55], [.28, .22], [.6, .06], [1, 0]]) h.addColorStop(s, ink(c, a * (.7 + .3 * f)))
      l.fillStyle = h; l.beginPath(); l.arc(x, y, r, 0, TAU); l.fill(); const s = (9 + 10 * f) * big
      for (const [dx, dy] of [[1, 0], [0, 1]]) { const q = g.createLinearGradient(x - dx * s, y - dy * s, x + dx * s, y + dy * s); q.addColorStop(0, ink(c, 0)); q.addColorStop(.5, 'rgba(255,250,242,.85)'); q.addColorStop(1, ink(c, 0)); g.strokeStyle = q; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x - dx * s, y - dy * s); g.lineTo(x + dx * s, y + dy * s); g.stroke() }
      dot(x, y, 3.3 * big, 'rgba(255,250,242,1)')
    }
  }

  let here = ''
  function draw(at = here) {
    here = at; const W = root.clientWidth, H = root.clientHeight; if (!W) return
    const big = W >= 1280 && H >= 656, room = big ? W : Math.min(W, 520); air.classList.toggle('wide', big); air.style.width = room + 'px'
    const n = STARS.filter(id => mem.seen[id]).length; count.textContent = !n ? 'Än är ingen tänd.' : n === STARS.length ? `Alla ${n} är tända.` : `${n} av ${STARS.length} är ${n === 1 ? 'tänd' : 'tända'}.`
    note.style.cssText = key.style.cssText = ''
    const m = big ? wide(W, H) : tall(room, note.offsetHeight + 34); air.style.height = m.h + (big ? 0 : 118) + 'px'
    if (m.note) note.style.left = m.note[0] + 'px'
    if (m.key) { key.style.left = m.key[0] + 'px'; key.style.top = m.key[1] + 'px' } else { key.style.left = m.at.svaren[0] + 'px'; key.style.top = '50px' }
    forget.hidden = !n; forget.style.left = (big ? m.note[0] : room / 2) + 'px'; forget.style.top = (big ? note.offsetTop + note.offsetHeight + 10 : m.h) + 'px'
    // names in the order you would walk
    const star = id => { const c = chapter[id], [x, y, d] = m.at[id], on = mem.seen[id], me = id === here; return `<button class="${d}${c.side || c.lab ? ' s' : ''}${on ? ' on' : ''}${me ? ' me' : ''}" data-go="${id}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"${me ? ' aria-current="step"' : ''} aria-label="${NAME[id] ?? c.title}${on ? ', besökt' : ''}">${me ? '<i></i>' : ''}<span>${NAME[id] ?? c.title}${me ? '<small>Du är här</small>' : ''}</span></button>` }
    const walk = ids => ids.flatMap(id => [id, ...two(id).map(t => t.id)]).map(star).join(''), group = (n, html) => `<div role="group" aria-label="${n}">${html}</div>`
    names.innerHTML = m.heads.map(([t, x, y]) => `<h3 style="left:${x}px;top:${y}px">${t}</h3>`).join('') + group('Resan', walk([...JOURNEY, ...END])) + group('Fältet och du', walk(LAB.map(c => c.id))) + group('Tolv svar', walk(['svaren', ...ANSWERS, 'samtalet']))
    paint(m, room, m.h)
    // a few sparks go along the journey, so that you see which way it runs
    if (!still && CSS.supports('offset-path', 'path("M0 0L1 1")')) { const p = 'M' + through(m.paths[0].map(id => m.at[id])).map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L'); names.insertAdjacentHTML('beforeend', [0, 1, 2].map(k => `<b class="spark" style="offset-path:path('${p}');animation-delay:${-k * 9}s"></b>`).join('')) }
    return m
  }
  names.onclick = e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go) }
  // forgetting asks once, and only once
  const f = forget.lastChild; let sure = 0
  const calm = () => { sure = 0; f.textContent = 'Glöm min väg'; f.classList.remove('sure') }
  f.onclick = () => { if (!sure) { f.textContent = 'Tryck igen för att glömma allt'; f.classList.add('sure'); sure = setTimeout(calm, 4000); return } clearTimeout(sure); calm(); mem.forget(); forgot(); draw() }
  addEventListener('resize', () => { if (root.clientWidth) draw() })
  return { draw, open(at) { calm(); const m = draw(at); if (m) root.scrollTop = m.at[at] ? m.at[at][1] - root.clientHeight * .45 : 0 } }
}
