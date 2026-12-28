import './style.css'
import { World } from './world.js'
import { CHAPTERS, FREE, PARTS } from './journey.js'
import { DEPTH, KIND, PLURAL } from './depth.js'
import { Sound } from './audio.js'
import { drawField } from './keepsake.js'
import { FAMILIES } from './answers/list.js'

const $ = s => document.querySelector(s), q = new URLSearchParams(location.search)
const mobile = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches
const canvas = $('#c'), body = document.body
const base = import.meta.env.BASE_URL
let world
try { world = new World(canvas, { base, mobile, still }) } catch (e) { console.error(e); body.classList.add('nogl') }
if (world) boot()

function boot() {
  const sound = new Sound()
  let i = -1, textKey = ''
  const title = $('#title'), text = $('#text'), copy = $('#copy'), next = $('#next'), back = $('#back'), hint = $('#hint'), pick = $('#pick'), ring = $('#ring')
  const at = id => CHAPTERS.findIndex(c => c.id === id), last = at('ditt-falt'), ASK = at('svaren'), LAST = CHAPTERS.length - 1, steps = at('aterkomsten'), JOURNEY = PARTS.flatMap(p => p[1])
  const buzz = ms => { if (!still) try { navigator.vibrate?.(ms) } catch {} } // a small tick in the hand, where the phone can
  try { world.given = JSON.parse(sessionStorage.getItem('mf-given')) ?? {} } catch {}
  // two tracks: the journey, and beside it the question with its twelve answers
  let from = 0 // where you were when you went to the question
  const forth = n => n === last ? 0 : n === LAST ? ASK : n + 1, home = n => n === ASK ? from : n - 1
  const cards = $('#cards'), bars = $('#bars'), up = $('#up')

  // ---- size and adaptive resolution
  let dpr = mobile ? Math.min(devicePixelRatio || 1, 2) : Math.min(1.75, Math.max(devicePixelRatio || 1, 1.5)), top = dpr
  const size = () => world.resize(innerWidth, innerHeight, dpr)
  addEventListener('resize', size); size()

  // ---- words
  const say = (t, s, key) => {
    if (key === textKey) return; textKey = key
    copy.classList.remove('in')
    clearTimeout(say.t); say.t = setTimeout(() => { title.textContent = t; text.textContent = s ?? ''; copy.classList.add('in') }, 420)
  }
  function go(n, push = true) {
    n = Math.max(0, Math.min(LAST, n)); if (n === i) return
    if (n >= ASK && i < ASK) from = Math.max(0, i)
    i = n; const c = CHAPTERS[i], a = i - ASK
    world.go(i); sound.chapter(i, c)
    body.dataset.ch = c.id; body.classList.toggle('start', i === 0); body.classList.toggle('free', !!c.free); body.classList.toggle('answer', a >= 0); body.classList.toggle('wrap', i === last || i === LAST); body.classList.toggle('end', !!c.end); body.classList.remove('done')
    if (i && !c.end) say(c.title, c.text, c.id); else { clearTimeout(say.t); textKey = ''; copy.classList.remove('in') }
    seen = false; if (c.end) finish()
    try { sessionStorage.setItem('mf-given', JSON.stringify(world.given)) } catch {}
    ring.style.strokeDashoffset = 12 * (1 - Math.min(1, a >= 0 ? a / (LAST - ASK) : i / steps))
    shut(true); $('#deep').hidden = !DEPTH[c.id]; $('#but').hidden = !c.answer || !!c.ask
    back.hidden = i === 0; next.setAttribute('aria-label', i === last ? 'Börja om' : i === LAST ? 'Tillbaka till frågan' : 'Vidare')
    if (c.free) mark(c.form)
    if (push) url()
  }
  next.onclick = () => go(forth(i))
  back.onclick = () => go(home(i))
  $('#ask').onclick = $('#ask2').onclick = () => { sound.start(); go(ASK) }

  // ---- the first gesture is the one the whole journey is made of: hold, and something begins
  const begin = $('#begin'), HOLD = 1.3
  let taps = 0, downAt = 0
  const start = () => { if (i) return; taps = 0; sound.start(); world.given = {}; buzz(18); go(1) }
  // a key press is enough. So is a second tap, for anyone who cannot hold.
  begin.onclick = e => {
    if (i) return
    if (e.detail === 0 || !downAt || ++taps > 1) return start()
    begin.classList.add('more'); begin.firstElementChild.textContent = 'Håll kvar'
    clearTimeout(begin.t); begin.t = setTimeout(() => { begin.classList.remove('more'); begin.firstElementChild.textContent = 'Håll för att börja' }, 2400)
  }

  const url = () => { const c = CHAPTERS[i]; try { history.replaceState(null, '', i ? '#' + c.id + (card >= 0 ? '/' + (card + 1) : '') : location.pathname + location.search) } catch {} }

  // ---- the deeper level: cards, beside the thing itself
  const tall = matchMedia('(max-aspect-ratio: 1/1)')
  let card = -1, built = ''; const read = {} // the card you were on, per step
  const link = ([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`
  const cardHtml = (d, j) => `<div class="card" data-j="${j}" style="--k:${KIND[d.k][1]}"><b>${KIND[d.k][0]}</b>${d.h ? `<h3>${d.h}</h3>` : ''}${d.q ? `<blockquote>”${d.q}”</blockquote><cite>${d.by}</cite>` : ''}${d.t ? `<p${d.q ? ' class="n"' : ''}>${d.t}</p>` : ''}${d.s ? `<div class="src">${d.s.map(link).join('')}</div>` : ''}</div>`
  const place = (j, smooth) => { const e = cards.children[j], r = cards.children[0]; if (e) cards.scrollTo({ left: tall.matches ? e.offsetLeft - r.offsetLeft : 0, top: tall.matches ? 0 : e.offsetTop - (cards.clientHeight - e.offsetHeight) / 2, behavior: smooth && !still ? 'smooth' : 'instant' }) }
  const nearest = () => {
    let b = 0, m = 1e9
    const v = !tall.matches, o = v ? cards.scrollTop + cards.clientHeight / 2 : cards.scrollLeft + cards.children[0].offsetLeft
    for (const e of cards.children) { const d = Math.abs((v ? e.offsetTop + e.offsetHeight / 2 : e.offsetLeft) - o); if (d < m) { m = d; b = +e.dataset.j } }
    return b
  }
  const focus = j => {
    if (j === card) return
    const first = card < 0; card = j; read[CHAPTERS[i].id] = j; const d = DEPTH[CHAPTERS[i].id][j]
    for (const e of cards.children) e.classList.toggle('on', +e.dataset.j === j)
    for (const [k, e] of [...bars.children].entries()) e.classList.toggle('on', k === j)
    world.deepen(true, d, KIND[d.k][1]); if (!first) sound.card(j); url()
  }
  function open(j) {
    const c = CHAPTERS[i], set = DEPTH[c.id]; if (!set) return
    j ??= read[c.id] ?? 0
    if (built !== c.id) { built = c.id; cards.innerHTML = set.map(cardHtml).join(''); bars.innerHTML = set.map(d => `<i style="--k:${KIND[d.k][1]}"></i>`).join('') }
    up.lastElementChild.textContent = c.title; up.setAttribute('aria-label', 'Stäng fördjupningen')
    body.classList.add('deep'); card = -1; place(Math.min(j, set.length - 1)); focus(Math.min(j, set.length - 1)); cards.focus({ preventScroll: true }); sound.tap()
  }
  function shut(quiet) { if (card < 0) return; card = -1; body.classList.remove('deep'); if (!quiet) { world.deepen(false); url(); $('#deep').focus({ preventScroll: true }) } }
  let sc = 0
  cards.addEventListener('scroll', () => { if (!sc) sc = requestAnimationFrame(() => { sc = 0; if (card >= 0) focus(nearest()) }) }, { passive: true })
  cards.onclick = e => { const k = e.target.closest('.card'); if (k && !e.target.closest('a') && +k.dataset.j !== card) place(+k.dataset.j, true) }
  addEventListener('resize', () => { if (card >= 0) place(card) })
  $('#deep').onclick = () => { sound.start(); open() }
  $('#but').onclick = () => { sound.start(); open(DEPTH[CHAPTERS[i].id].findIndex(d => d.k === 'kritik')) }
  up.onclick = () => shut()
  // a flick upwards on the words opens, a flick downwards on the bar closes
  let fy = null
  const foot = $('#foot')
  foot.addEventListener('touchstart', e => { fy = e.target.closest('#cards,#pick') ? null : e.touches[0].clientY }, { passive: true })
  foot.addEventListener('touchend', e => { if (fy === null) return; const d = e.changedTouches[0].clientY - fy; fy = null; if (d < -45 && card < 0) open(); if (d > 45 && card >= 0) shut() }, { passive: true })

  // ---- free exploration
  pick.innerHTML = FREE.map(([id, n]) => `<button data-f="${id}">${n}</button>`).join('')
  const mark = id => pick.querySelectorAll('button').forEach(b => { const on = b.dataset.f === id; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }) })
  pick.onclick = e => { const id = e.target.dataset?.f; if (id) { mark(id); world.choose(id); sound.voice(CHAPTERS.find(c => c.form === id && !c.free)?.id ?? 'ditt-falt'); sound.tap() } }

  // ---- touch is attention
  const xy = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]
  let pid = null
  const down = e => { if (pid !== null) return; pid = e.pointerId; e.currentTarget.setPointerCapture(pid); world.pointer(...xy(e), true); sound.start() }
  const move = e => { if (pid === null ? e.pointerType === 'mouse' : e.pointerId === pid) world.pointer(...xy(e), pid !== null) }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
  // the button at the start is part of the field: a finger on it reaches the sea underneath
  begin.addEventListener('pointerdown', e => { downAt = performance.now(); down(e) }); begin.addEventListener('pointermove', move)
  // a touch only counts as a gesture when it lifts, so that is when sound may begin
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === pid) { pid = null; world.pointer(...xy(e), false) } if (sound.ctx || e.target === canvas || e.target === begin) sound.start() })
  for (const n of ['touchstart', 'contextmenu', 'gesturestart', 'dblclick']) canvas.addEventListener(n, e => e.preventDefault(), { passive: false })
  begin.addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('keydown', e => {
    if (sheet.open || keep.open) return
    if (card >= 0) {
      if (e.key === 'Escape') return shut()
      const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); return place(Math.max(0, Math.min(cards.children.length - 1, card + s)), true) }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return open()
    if (e.key === 'ArrowRight' || e.key === 'PageDown') i ? i !== last && go(forth(i)) : $('#begin').click()
    if ((e.key === 'ArrowLeft' || e.key === 'PageUp') && i) go(home(i))
    if (e.key === ' ' && !e.repeat && e.target === body) { e.preventDefault(); world.pointer(-world.shift[0] * 2, world.shift[1] * 2, true) }
  })
  addEventListener('keyup', e => { if (e.key === ' ') world.pointer(world.ptr.x, world.ptr.y, false) })

  world.on.settled = real => { sound.bloom(); body.classList.add('done'); if (real) buzz(14) }
  world.on.montage = () => sound.bloom()
  // the question: near a star the words tell its answer, and lifting the finger there takes you to it
  const words = id => { if (!id) return CHAPTERS[ASK].text; const c = CHAPTERS[at(id)]; return `<b>${c.title}</b> ${c.short}` }
  world.on.near = id => { if (i !== ASK) return; copy.setAttribute('aria-live', world.stage.cur?.touring ? 'off' : 'polite'); text.classList.add('swap'); clearTimeout(words.t); words.t = setTimeout(() => { if (i === ASK) text.innerHTML = words(id); text.classList.remove('swap') }, 220); if (id && !world.stage.cur?.touring) { sound.star(at(id) - ASK); buzz(8) } }
  world.on.pick = id => { buzz(14); sound.bloom(); setTimeout(() => { if (i === ASK) go(at(id)) }, 420) }

  // ---- sound, overview
  const snd = $('#snd'); const showSnd = () => { snd.setAttribute('aria-pressed', !sound.muted); snd.setAttribute('aria-label', sound.muted ? 'Slå på ljud' : 'Stäng av ljud') }
  snd.onclick = () => { sound.start(); sound.mute(!sound.muted); showSnd() }; showSnd()
  const sheet = $('#sheet'), tabs = $('#tabs'), list = $('#list'), TABS = [['resa', 'Resan'], ['svar', 'Tolv svar'], ...Object.entries(PLURAL), ['om', 'Om']]
  tabs.innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}">${n}</button>`).join('')
  const show = k => {
    for (const b of tabs.children) { const on = b.dataset.t === k; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }) }
    list.scrollTop = 0
    if (k === 'om') { list.innerHTML = ''; list.append($('#about').content.cloneNode(true)); return }
    const row = (go, a, b) => `<button class="row" data-go="${go}"${go === CHAPTERS[i].id ? ' aria-current="step"' : ''}><span>${a}</span><small>${b}</small></button>`
    if (k === 'svar') { list.innerHTML = `<div class="lead">${row('svaren', 'Var finns medvetandet?', 'Frågan, med svaren runt omkring.')}</div>` + FAMILIES.map(([name, ids]) => `<h3>${name}</h3>` + ids.map(id => { const c = CHAPTERS[at(id)]; return row(id, c.title, `${c.school}. ${c.short}`) }).join('')).join(''); return }
    const kinds = ids => ids.map(id => (DEPTH[id] ?? []).map((d, j) => d.k === k ? row(id + '/' + (j + 1), d.h ?? `”${d.q}”`, d.q ? d.by : CHAPTERS[at(id)].title) : '').join('')).join('')
    list.innerHTML = [...PARTS, ...(k === 'resa' ? [] : [['Tolv svar', ['svaren', ...FAMILIES.flatMap(f => f[1])]]])].map(([name, ids]) => {
      const rows = k === 'resa' ? ids.map(id => { const c = CHAPTERS[at(id)]; return row(id, c.title, c.text) }).join('') : kinds(ids)
      return rows && `<h3>${name}</h3>${rows}`
    }).join('') + (k === 'resa' ? `<h3>Ditt fält</h3>${row('slutet', 'Det du gav', 'Din uppmärksamhet, som en bild.')}${row('ditt-falt', 'Vad vill du se?', 'Ge form åt vad du vill.')}` : '')
  }
  $('#map').onclick = () => { show(i >= ASK ? 'svar' : 'resa'); sheet.showModal() }
  tabs.onclick = e => { const k = e.target.dataset.t; if (k) show(k) }
  list.onclick = e => { const b = e.target.closest('[data-go]'); if (b) { sheet.close(); sound.start(); visit(b.dataset.go) } }
  sheet.onclick = e => { if (e.target === sheet || e.target.closest('.close')) sheet.close() }
  function visit(h, push = true) { const [id, j] = h.split('/'), n = at(id); if (n < 0) return false; go(n, push); if (j) open(j - 1); else shut(); return true }

  // ---- the end: what you gave, and a picture of it to keep
  const keep = $('#keep'), pic = $('#pic'), gave = $('#gave')
  const span = s => { s = Math.round(s); const m = s / 60 | 0, r = s % 60, a = m && (m === 1 ? '1 minut' : m + ' minuter'), b = r && (r === 1 ? '1 sekund' : r + ' sekunder'); return a && b ? a + ' och ' + b : a || b || '' }
  const total = () => JOURNEY.reduce((a, id) => a + (world.given[id] ?? 0), 0)
  function finish() { const s = total(); gave.hidden = s < 8; gave.textContent = s < 8 ? '' : `Du gav fältet ${span(s)} av din uppmärksamhet.` }
  $('#mine').onclick = async () => {
    const s = total(); sound.start(); keep.showModal()
    await drawField(pic, { steps: JOURNEY.map(id => { const c = CHAPTERS[at(id)]; return { title: c.title, color: c.tunnel ? c.pal.acc : c.pal.obj, secs: world.given[id] ?? 0 } }), line: s < 8 ? '' : span(s) + ' av uppmärksamhet', date: new Date() })
    keep.classList.add('in'); sound.bloom()
  }
  keep.onclick = e => { if (e.target === keep || e.target.closest('.close')) keep.close() }
  keep.onclose = () => keep.classList.remove('in')
  const png = () => new Promise(r => pic.toBlob(r, 'image/png'))
  const save = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await png()); a.download = 'mitt-falt.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000) }
  $('#save').onclick = save
  $('#share').hidden = !navigator.canShare
  $('#share').onclick = async () => {
    const d = { files: [new File([await png()], 'mitt-falt.png', { type: 'image/png' })], title: 'Medvetandefältet', text: location.href.split('#')[0] } // the address rides in the text: with a separate url some apps drop the picture
    try { if (navigator.canShare?.(d)) await navigator.share(d); else await save() } catch {} // closing the share sheet is not an error
  }
  $('#roam').onclick = () => go(at('ditt-falt'))
  $('#again').onclick = () => go(0)

  // ---- the phone in your hand: lean it, and the view leans with it.
  // We only listen, and never ask: where a browser wants permission first (iPhone), nothing arrives and nothing happens.
  if (mobile && !still && window.DeviceOrientationEvent) {
    let bx = null, by = 0, pt = 0
    addEventListener('deviceorientation', e => {
      if (e.beta === null || e.gamma === null) return
      const B = e.beta * Math.PI / 180, G = e.gamma * Math.PI / 180, o = (screen.orientation?.angle ?? 0) * Math.PI / 180
      // gravity as the screen sees it: steady even when the phone stands upright
      const gx = Math.cos(B) * Math.sin(G), gy = Math.sin(B), x = gx * Math.cos(o) - gy * Math.sin(o), y = gy * Math.cos(o) + gx * Math.sin(o)
      const dt = Math.min(.1, Math.max(0, (e.timeStamp - pt) / 1000)); pt = e.timeStamp
      if (bx === null) { bx = x; by = y }
      // however you hold it slowly becomes the resting position
      const k = 1 - Math.exp(-dt / 5); bx += (x - bx) * k; by += (y - by) * k
      world.lean(Math.max(-1, Math.min(1, (x - bx) / .3)), Math.max(-1, Math.min(1, (y - by) / .3)))
    })
  }

  // ---- loop
  let prev = 0, acc = 0, n = 0, hot = 0, seen = false
  const ui = () => {
    const c = CHAPTERS[i], w = world
    if (!i) { const h = Math.min(1, w.st.hold / HOLD); begin.style.setProperty('--h', h.toFixed(3)); if (h >= 1 && w.ptr.down) start() }
    // the words answer once the step has been given attention, and stay a while after
    if (c.text2) { const b = c.answer ? w.stage.told : c.slit ? w.observing : c.tunnel ? w.returned : (seen = w.aw.level > (seen ? .3 : .6)); say(c.title, b ? c.text2 : c.text, c.id + (b ? 2 : '')) }
    const lonely = !w.ptr.down && !w.auto && (!w.learned || (c.tunnel && !w.peak)) && ((c.form && !c.free && !w.next && w.formT > 1.6 && w.aw.level < .3) || (c.slit && w.chT > 2.6 && w.st.observe < .2 && w.idle < 6.5) || (c.tunnel && w.chT > 2.4 && w.st.near < .1 && w.idle < 5) || (c.answer && !c.ask && w.chT > 2.6 && w.stage.pres > .75 && w.stage.open < .04 && w.idle < 6)) && card < 0
    hint.classList.toggle('in', !!lonely)
    if (lonely) { hint.style.left = (50 - w.shift[0] * 100) + '%'; hint.style.top = (c.slit ? 57 : 50 - w.shift[1] * 100) + '%' }
    sound.level(c.answer ? w.stage.o * (1 - .6 * w.stage.doubt) : w.aw.level, w.st.att, Math.max(w.st.observe, w.st.near * 1.4), w.st.near, w.st.vel, w.ptr.x)
  }
  const frame = now => {
    requestAnimationFrame(frame)
    const raw = (now - prev) / 1000; prev = now
    if (document.hidden || raw > 1) return
    world.update(Math.min(raw, .05)); world.render(); ui()
    // keep it fluid: trade resolution first, then particles
    acc += raw; if (++n === 45) {
      const ms = acc / n * 1000; acc = 0; n = 0
      if (ms > 20.5) { if (++hot >= 2) { hot = 0; if (dpr > top * .56) { dpr = Math.max(top * .55, dpr * .86); size() } else if (world.N > 60000) { world.N2 = Math.max(60000, (world.N2 ?? world.N) * .75 | 0); world.parts.draw(world.N2); world.stage.geo.setDrawRange(0, world.N2) } } } else hot = 0
    }
  }
  visit(location.hash.slice(1), false) || go(0, false)
  addEventListener('hashchange', () => visit(location.hash.slice(1), false))
  if (q.has('debug')) window.__mf = { world, go, ui, sound, open, visit, step(s, h = 1 / 30) { for (let t = 0; t < s; t += h) world.update(h); ui(); world.render() }, size: d => { dpr = top = d; size() } }
  else { world.preload(); requestAnimationFrame(t => { prev = t; frame(t) }) }
  world.fadeT = 1
  requestAnimationFrame(() => body.classList.add('ready'))
}
