import './style.css'
import { World } from './world.js'
import { CHAPTERS, FREE, PARTS } from './journey.js'
import { DEPTH, KIND, PLURAL } from './depth.js'
import { Sound } from './audio.js'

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
  const last = CHAPTERS.length - 1, steps = last - 1, at = id => CHAPTERS.findIndex(c => c.id === id)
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
    n = Math.max(0, Math.min(last, n)); if (n === i) return
    i = n; const c = CHAPTERS[i]
    world.go(i); sound.chapter(i, c)
    body.dataset.ch = c.id; body.classList.toggle('start', i === 0); body.classList.toggle('free', !!c.free); body.classList.remove('done')
    if (i) say(c.title, c.text, c.id); else { textKey = ''; copy.classList.remove('in') }
    ring.style.strokeDashoffset = 12 * (1 - Math.min(1, i / steps))
    shut(true); $('#deep').hidden = !DEPTH[c.id]
    back.hidden = i === 0; next.setAttribute('aria-label', i === last ? 'Börja om' : 'Vidare')
    if (c.free) mark(c.form)
    if (push) url()
  }
  next.onclick = () => go(i === last ? 0 : i + 1)
  back.onclick = () => go(i - 1)
  $('#begin').onclick = () => { sound.start(); go(1) }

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
  up.onclick = () => shut()
  // a flick upwards on the words opens, a flick downwards on the bar closes
  let fy = null
  const foot = $('#foot')
  foot.addEventListener('touchstart', e => { fy = e.target.closest('#cards,#pick') ? null : e.touches[0].clientY }, { passive: true })
  foot.addEventListener('touchend', e => { if (fy === null) return; const d = e.changedTouches[0].clientY - fy; fy = null; if (d < -45 && card < 0) open(); if (d > 45 && card >= 0) shut() }, { passive: true })

  // ---- free exploration
  pick.innerHTML = FREE.map(([id, n]) => `<button data-f="${id}">${n}</button>`).join('')
  const mark = id => pick.querySelectorAll('button').forEach(b => { const on = b.dataset.f === id; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }) })
  pick.onclick = e => { const id = e.target.dataset?.f; if (id) { mark(id); world.choose(id); sound.tap() } }

  // ---- touch is attention
  const xy = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]
  let pid = null
  canvas.addEventListener('pointerdown', e => { if (pid !== null) return; pid = e.pointerId; canvas.setPointerCapture(pid); world.pointer(...xy(e), true); sound.start() })
  canvas.addEventListener('pointermove', e => { if (pid === null ? e.pointerType === 'mouse' : e.pointerId === pid) world.pointer(...xy(e), pid !== null) })
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.pointerId === pid) { pid = null; world.pointer(...xy(e), false) } })
  for (const n of ['touchstart', 'contextmenu', 'gesturestart', 'dblclick']) canvas.addEventListener(n, e => e.preventDefault(), { passive: false })
  addEventListener('keydown', e => {
    if (sheet.open) return
    if (card >= 0) {
      if (e.key === 'Escape') return shut()
      const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); return place(Math.max(0, Math.min(cards.children.length - 1, card + s)), true) }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return open()
    if (e.key === 'ArrowRight' || e.key === 'PageDown') i ? go(i + 1) : $('#begin').click()
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(i - 1)
    if (e.key === ' ' && !e.repeat && e.target === body) { e.preventDefault(); world.pointer(-world.shift[0] * 2, world.shift[1] * 2, true) }
  })
  addEventListener('keyup', e => { if (e.key === ' ') world.pointer(world.ptr.x, world.ptr.y, false) })

  world.on.settled = () => { sound.bloom(); body.classList.add('done') }
  world.on.montage = () => sound.bloom()

  // ---- sound, overview
  const snd = $('#snd'); const showSnd = () => { snd.setAttribute('aria-pressed', !sound.muted); snd.setAttribute('aria-label', sound.muted ? 'Slå på ljud' : 'Stäng av ljud') }
  snd.onclick = () => { sound.start(); sound.mute(!sound.muted); showSnd() }; showSnd()
  const sheet = $('#sheet'), tabs = $('#tabs'), list = $('#list'), TABS = [['resa', 'Resan'], ...Object.entries(PLURAL), ['om', 'Om']]
  tabs.innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}">${n}</button>`).join('')
  const show = k => {
    for (const b of tabs.children) { const on = b.dataset.t === k; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }) }
    list.scrollTop = 0
    if (k === 'om') { list.innerHTML = ''; list.append($('#about').content.cloneNode(true)); return }
    list.innerHTML = PARTS.map(([name, ids]) => {
      const row = (go, a, b) => `<button class="row" data-go="${go}"${go === CHAPTERS[i].id ? ' aria-current="step"' : ''}><span>${a}</span><small>${b}</small></button>`
      const rows = ids.map(id => { const c = CHAPTERS[at(id)]; return k === 'resa' ? row(id, c.title, c.text) : DEPTH[id].map((d, j) => d.k === k ? row(id + '/' + (j + 1), d.h ?? `”${d.q}”`, d.q ? d.by : c.title) : '').join('') }).join('')
      return rows && `<h3>${name}</h3>${rows}`
    }).join('') + (k === 'resa' ? `<h3>Ditt fält</h3><button class="row" data-go="ditt-falt"><span>Vad vill du se?</span><small>Ge form åt vad du vill.</small></button>` : '')
  }
  $('#map').onclick = () => { show('resa'); sheet.showModal() }
  tabs.onclick = e => { const k = e.target.dataset.t; if (k) show(k) }
  list.onclick = e => { const b = e.target.closest('[data-go]'); if (b) { sheet.close(); sound.start(); visit(b.dataset.go) } }
  sheet.onclick = e => { if (e.target === sheet || e.target.closest('.close')) sheet.close() }
  function visit(h, push = true) { const [id, j] = h.split('/'), n = at(id); if (n < 0) return false; go(n, push); if (j) open(j - 1); else shut(); return true }

  // ---- loop
  let prev = 0, acc = 0, n = 0, hot = 0
  const ui = () => {
    const c = CHAPTERS[i], w = world
    if (c.text2) { const b = c.slit ? w.observing : c.tunnel ? w.returned : w.aw.level > .55; say(c.title, b ? c.text2 : c.text, c.id + (b ? 2 : '')) }
    const lonely = !w.ptr.down && !w.auto && (!w.learned || (c.tunnel && !w.peak)) && ((c.form && !c.free && !w.next && w.formT > 1.6 && w.aw.level < .3) || (c.slit && w.chT > 2.6 && w.st.observe < .2 && w.idle < 6.5) || (c.tunnel && w.chT > 2.4 && w.st.near < .1 && w.idle < 5)) && card < 0
    hint.classList.toggle('in', !!lonely)
    if (lonely) { hint.style.left = (50 - w.shift[0] * 100) + '%'; hint.style.top = (c.slit ? 57 : 50 - w.shift[1] * 100) + '%' }
    sound.level(w.aw.level, w.st.att, Math.max(w.st.observe, w.st.near * 1.4))
  }
  const frame = now => {
    requestAnimationFrame(frame)
    const raw = (now - prev) / 1000; prev = now
    if (document.hidden || raw > 1) return
    world.update(Math.min(raw, .05)); world.render(); ui()
    // keep it fluid: trade resolution first, then particles
    acc += raw; if (++n === 45) {
      const ms = acc / n * 1000; acc = 0; n = 0
      if (ms > 20.5) { if (++hot >= 2) { hot = 0; if (dpr > top * .56) { dpr = Math.max(top * .55, dpr * .86); size() } else if (world.N > 60000) { world.N2 = Math.max(60000, (world.N2 ?? world.N) * .75 | 0); world.parts.draw(world.N2) } } } else hot = 0
    }
  }
  visit(location.hash.slice(1), false) || go(0, false)
  addEventListener('hashchange', () => visit(location.hash.slice(1), false))
  if (q.has('debug')) window.__mf = { world, go, ui, sound, open, visit, step(s, h = 1 / 30) { for (let t = 0; t < s; t += h) world.update(h); ui(); world.render() }, size: d => { dpr = top = d; size() } }
  else { world.preload(); requestAnimationFrame(t => { prev = t; frame(t) }) }
  world.fadeT = 1
  requestAnimationFrame(() => body.classList.add('ready'))
}
