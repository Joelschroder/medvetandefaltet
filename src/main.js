import './style.css'
import { World } from './world.js'
import { CHAPTERS, FREE, PARTS } from './journey.js'
import { DEPTH, KIND, PLURAL } from './depth.js'
import { Sound } from './audio.js'
import { drawField } from './keepsake.js'
import { Memory, KEY } from './memory.js'
import { makeMap, STARS, whole } from './map.js'
import { FAMILIES } from './answers/list.js'
import { THINKERS, THREADS, SIDES } from './thinkers/list.js'
import { PLACES, DIMENSIONS } from './dimensions/list.js'
import { LAB, DIAL, HISS } from './lab/list.js'

const $ = s => document.querySelector(s), q = new URLSearchParams(location.search)
const mobile = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches
const canvas = $('#c'), body = document.body
const base = import.meta.env.BASE_URL
let world
try { world = new World(canvas, { base, mobile, still }) } catch (e) { console.error(e); body.classList.add('nogl') }
if (world) boot()

function boot() {
  const sound = new Sound()
  let called = 0, rung = 0, i = -1, textKey = ''
  const title = $('#title'), text = $('#text'), kick = $('#kick'), copy = $('#copy'), next = $('#next'), back = $('#back'), hint = $('#hint'), pick = $('#pick'), ring = $('#ring')
  const at = id => CHAPTERS.findIndex(c => c.id === id), last = at('ditt-falt'), ASK = at('svaren'), LAST = at('samtalet'), TRY = at(LAB[0].id), LABEND = at(LAB.at(-1).id), HOME = at('hemma'), steps = at('aterkomsten'), JOURNEY = PARTS.flatMap(p => p[1])
  const buzz = ms => { if (!still) try { navigator.vibrate?.(ms) } catch {} } // a small tick in the hand, where the phone can
  // the field remembers: where you have been, what you gave it, and where you left off
  const mem = new Memory(id => at(id) > 0); world.given = mem.given
  // two tracks: the journey, and beside it the question with its twelve answers. From each answer two roads lead on, to the thinkers, and at the end they all meet.
  // and a third, short one: the field and you, which ends at the question
  // the journey itself has nine crossroads. Their places are side steps: from the last of the two you walk on where you left the journey.
  let from = Math.max(0, at(mem.from)), before = Math.max(0, at(mem.before)) // where you were when you went to the question, and to the field
  const aside = n => n >= ASK && n < TRY, near = n => !!CHAPTERS[n].lab
  const roads = id => [...THINKERS, ...PLACES].filter(t => t.of === id)
  const other = c => roads(c.of).find(t => t.id !== c.id)
  // and the last star, which belongs to no road. From there you can only go back to the beginning, or to where you came from.
  const forth = n => { const c = CHAPTERS[n]; return n === last || n === HOME ? 0 : n === LAST || n === LABEND ? ASK : c.side ? c.side === 'ut' ? at(other(c).id) : at(c.of) + 1 : n + 1 }
  const home = n => n === HOME ? Math.max(1, at(via)) : n === ASK ? from : n === TRY ? before : CHAPTERS[n].side ? at(via === 'samtalet' && CHAPTERS[n].thinker ? via : CHAPTERS[n].of) : n - 1
  let via = '' // did you come here from the ring?
  world.stage.after = id => { if (id === 'lab') return 'svaren'; const c = CHAPTERS[forth(at(id))]; return !!c.answer && (c.scene ?? c.id) } // what to build next, while you look
  const cards = $('#cards'), bars = $('#bars'), up = $('#up')

  // ---- size and adaptive resolution
  let dpr = mobile ? Math.min(devicePixelRatio || 1, 2) : Math.min(1.75, Math.max(devicePixelRatio || 1, 1.5)), top = dpr
  const size = () => world.resize(innerWidth, innerHeight, dpr)
  addEventListener('resize', size); size()

  // ---- words
  const say = (t, s, key, c = CHAPTERS[i]) => {
    if (key === textKey) return; textKey = key
    copy.classList.remove('in')
    clearTimeout(say.t); say.t = setTimeout(() => { kick.textContent = c.role ?? ''; kick.hidden = !c.role; kick.style.color = c.side ? SIDES[c.side][1] : c.home ? '#ffd7a4' : ''; title.textContent = t; text.textContent = s ?? ''; copy.classList.add('in') }, 420)
  }
  function go(n, push = true) {
    n = Math.max(0, Math.min(CHAPTERS.length - 1, n)); if (n === i) return
    // stepping back out of one track is not a new way into the other
    if (aside(n) && !aside(i) && !(i === TRY && n === before)) from = Math.max(0, i)
    if (near(n) && !near(i) && !(i === ASK && n === from)) before = Math.max(0, i)
    if (n === HOME) via = CHAPTERS[i]?.id ?? ''; else if (!CHAPTERS[n].side) via = CHAPTERS[n].id
    i = n; const c = CHAPTERS[i], a = c.lab || c.place ? -1 : (c.of ? at(c.of) : i) - ASK
    world.go(i); sound.chapter(i, c)
    body.dataset.ch = c.id; body.classList.toggle('start', i === 0); body.classList.toggle('free', !!c.free); body.classList.toggle('answer', a >= 0); body.classList.toggle('lab', !!c.lab); body.classList.toggle('place', !!c.place); body.classList.toggle('wrap', i === last || i === LAST || i === HOME); body.classList.toggle('end', !!c.end); body.classList.remove('done')
    if (i && !c.end) say(c.title, c.text, c.id); else { clearTimeout(say.t); textKey = ''; copy.classList.remove('in') }
    seen = false; if (c.end) finish()
    fork(c)
    if (i) mem.last = c.id; mem.from = CHAPTERS[from].id; mem.before = CHAPTERS[before].id; mem.save(); if (!i) welcome()
    ring.style.strokeDashoffset = 12 * (1 - Math.min(1, c.home ? 1 : c.lab ? (c.step + 1) / LAB.length : a >= 0 ? a / (LAST - ASK) : (c.place ? at(c.of) : i) / steps))
    shut(true); $('#deep').hidden = !DEPTH[c.id]; const but = $('#but'); but.hidden = c.id !== 'svaren' && !DEPTH[c.id]?.some(d => c.answer && d.k === 'kritik'); but.textContent = c.id === 'svaren' ? 'Samtalet' : 'Invändningen'
    back.hidden = i === 0; next.setAttribute('aria-label', i === last || i === HOME ? 'Börja om' : i === LAST ? 'Tillbaka till frågan' : 'Vidare')
    $('#try').hidden = c.id !== 'mottagaren'; dial.hidden = !c.dial; heard = 2
    if (c.free) mark(c.form)
    if (push) url(push === 'jump')
  }
  // a step along the way replaces the address, a jump to somewhere else can be undone with the browser's own back
  const jump = n => go(n, 'jump')
  next.onclick = () => go(forth(i))
  back.onclick = () => go(home(i))
  $('#ask').onclick = $('#ask2').onclick = () => { sound.start(); jump(ASK) }
  $('#lab').onclick = $('#lab2').onclick = $('#try').onclick = () => { sound.start(); jump(TRY) }

  // ---- the dial: a scale with four stations. The needle follows the scene, whoever is turning it.
  const dial = $('#dial'), range = dial.querySelector('input'), stops = $('#stops')
  let heard = 2, since = 0
  stops.innerHTML = DIAL.map(([n], k) => `<button data-k="${k}" tabindex="-1">${n}</button>`).join('')
  const turn = (v, hold) => { const d = world.dial; if (!d) return; d.touched = true; d.to = v; d.slide = hold; sound.start() }
  range.oninput = () => turn(+range.value, true)
  range.onpointerdown = () => { if (world.dial) world.dial.slide = true }
  range.onchange = range.onpointerup = range.onpointercancel = () => { if (world.dial) world.dial.slide = false }
  range.onkeydown = e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (s && world.dial) { e.preventDefault(); e.stopPropagation(); turn(Math.max(0, Math.min(3, Math.round(world.dial.to) + s)), false) } }
  stops.onclick = e => { const k = e.target.dataset.k; if (k) turn(+k, false) }

  // ---- the fork: two names under two stars, once the answer has shown itself
  const paths = $('#paths'), taken = new Set(), sign = [...paths.children]
  let forked = false
  function fork(c) {
    const two = c.side ? [c.side === 'ut' ? null : other(c), c.side === 'in' ? null : other(c)] : roads(c.id).length ? roads(c.id) : [null, null]
    world.paths.set(two.map(Boolean)); forked = taken.has(c.of ?? c.id) || roads(c.of ?? c.id).some(t => mem.seen[t.id]); paths.classList.remove('in')
    clearTimeout(fork.t); fork.t = setTimeout(() => sign.forEach((b, k) => { const t = two[k]; b.hidden = !t; if (t) { b.dataset.go = t.id; const s = t.sign ?? SIDES[t.side][0]; b.innerHTML = `<b>${t.title}</b><small>${s}</small>`; b.setAttribute('aria-label', `${t.title}. ${s}. ${t.short}`) } }), 500)
  }
  sign.forEach((b, k) => {
    const hot = on => () => { world.paths.hot = on ? k : -1 }
    b.onpointerenter = b.onfocus = hot(true); b.onpointerleave = b.onblur = hot(false)
    b.onclick = () => { const c = CHAPTERS[i]; taken.add(c.of ?? c.id); sound.start(); sound.star(k * 3 + 1); buzz(14); world.paths.hot = k; const to = b.dataset.go; setTimeout(() => { if (CHAPTERS[i] === c) jump(at(to)) }, 260) }
  })

  // ---- the first gesture is the one the whole journey is made of: hold, and something begins
  const begin = $('#begin'), HOLD = 1.3
  let taps = 0, downAt = 0
  const start = () => { if (i) return; taps = 0; sound.start(); buzz(18); go(1) }
  // whoever has been here before can go on from where they were
  const resume = $('#resume')
  function welcome() { body.classList.toggle('whole', whole(mem) && !mem.seen.hemma); const c = CHAPTERS[at(mem.last)], on = !!c && i <= 0 && !c.end && !c.free; body.classList.toggle('known', Object.keys(mem.seen).length > 0); resume.hidden = !on; $('#ears').hidden = on; if (on) resume.lastElementChild.textContent = c.title }
  resume.onclick = () => { const was = [from, before]; sound.start(); visit(mem.last, 'jump'); [from, before] = was; mem.from = CHAPTERS[from].id; mem.before = CHAPTERS[before].id; mem.save() } // passing the start page is not a new way in
  // a key press is enough. So is a second tap, for anyone who cannot hold.
  begin.onclick = e => {
    if (i) return
    if (e.detail === 0 || !downAt || ++taps > 1) return start()
    begin.classList.add('more'); begin.firstElementChild.textContent = 'Håll kvar'
    clearTimeout(begin.t); begin.t = setTimeout(() => { begin.classList.remove('more'); begin.firstElementChild.textContent = 'Håll för att börja' }, 2400)
  }

  const url = fresh => { const c = CHAPTERS[i]; try { history[fresh ? 'pushState' : 'replaceState'](null, '', i ? '#' + c.id + (card >= 0 ? '/' + (card + 1) : '') : location.pathname + location.search) } catch {} }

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
  $('#but').onclick = () => { sound.start(); if (i === ASK) return jump(LAST); open(DEPTH[CHAPTERS[i].id].findIndex(d => d.k === 'kritik')) }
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
  const words = id => { if (!id) return CHAPTERS[i].text; const c = CHAPTERS[at(id)]; return `<b>${c.title}</b> ${i === LAST ? THREADS.flatMap(([a, b, , x, y]) => a === id ? x : b === id ? y : []).slice(0, 2).join(' ') : c.short}` }
  world.on.near = id => { const n = i; if (!CHAPTERS[i].ask) return; copy.setAttribute('aria-live', world.stage.cur?.touring ? 'off' : 'polite'); text.classList.add('swap'); clearTimeout(words.t); words.t = setTimeout(() => { if (i === n) text.innerHTML = words(id); text.classList.remove('swap') }, 220); if (id && !world.stage.cur?.touring) { sound.star(at(id) - n); buzz(8) } }
  world.on.pick = id => { const n = i; buzz(14); sound.bloom(); setTimeout(() => { if (i === n) jump(at(id)) }, 420) }

  // ---- sound, overview
  const snd = $('#snd'); const showSnd = () => { snd.setAttribute('aria-pressed', !sound.muted); snd.setAttribute('aria-label', sound.muted ? 'Slå på ljud' : 'Stäng av ljud') }
  snd.onclick = () => { sound.start(); sound.mute(!sound.muted); showSnd() }; showSnd()
  const sheet = $('#sheet'), tabs = $('#tabs'), list = $('#list'), TABS = [['karta', 'Karta'], ['lista', 'Lista'], ...Object.entries(PLURAL), ['om', 'Om']]
  tabs.innerHTML = TABS.map(([k, n]) => `<button role="tab" id="t-${k}" data-t="${k}" aria-controls="${k === 'karta' ? 'sky' : 'list'}">${n}</button>`).join('')
  const show = k => {
    for (const b of tabs.children) { const on = b.dataset.t === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }) }
    sky.hidden = k !== 'karta'; list.hidden = !sky.hidden; if (!sky.hidden) return chart.open(i ? CHAPTERS[i].id : mem.last)
    list.scrollTop = 0; list.setAttribute('aria-labelledby', 't-' + k)
    if (k === 'om') { list.innerHTML = ''; list.append($('#about').content.cloneNode(true)); return }
    const row = (go, a, b) => `<button class="row${mem.seen[go] ? ' lit' : ''}" data-go="${go}"${go === CHAPTERS[i].id ? ' aria-current="step"' : ''}><span>${a}${mem.seen[go] ? '<em>, besökt</em>' : ''}</span><small>${b}</small></button>`
    const nest = (id, name) => { const two = roads(id); return two.length ? `<div class="sub">${name ? `<b>${name}</b>` : ''}${two.map(t => row(t.id, t.thinker ? `<i style="--k:${SIDES[t.side][1]}"></i>${t.title}` : t.title, t.thinker ? `${t.role}. ${t.short}` : t.short)).join('')}</div>` : '' }
    if (k === 'lista') {
      list.innerHTML = '<h2>Resan</h2>' + PARTS.map(([name, ids]) => `<h3>${name}</h3>` + ids.map(id => { const c = CHAPTERS[at(id)]; return row(id, c.title, c.text) + nest(id, DIMENSIONS[id]) }).join('')).join('')
        + `<h3>Ditt fält</h3>${row('slutet', 'Det du gav', 'Din uppmärksamhet, som en bild.')}${row('ditt-falt', 'Vad vill du se?', 'Ge form åt vad du vill.')}`
        + '<h2>Fältet och du</h2>' + LAB.map(c => row(c.id, c.title, c.text2 ? c.text + ' ' + c.text2 : 'Ställ in dig själv på sömn, dröm, vaka och stillhet.')).join('')
        + `<h2>Tolv svar</h2>${row('svaren', 'Var finns medvetandet?', 'Frågan, med svaren runt omkring.')}<p class="key">${Object.values(SIDES).map(([n, c]) => `<span><i style="--k:${c}"></i>${n}</span>`).join('')}</p>`
        + FAMILIES.map(([name, ids]) => `<h3>${name}</h3>` + ids.map(id => { const c = CHAPTERS[at(id)]; return row(id, c.title, `${c.school}. ${c.short}`) + nest(id) }).join('')).join('')
        + `<h3>Till sist</h3>${row('samtalet', 'Samtalet', 'Alla i en ring, och trådarna mellan dem.')}`
        + (whole(mem) ? `<h2>Den sista stjärnan</h2>${row('hemma', 'Hemma', CHAPTERS[HOME].short)}` : '')
      if (i > 1) list.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }) // the list opens where you are
      return
    }
    const kinds = ids => ids.map(id => (DEPTH[id] ?? []).map((d, j) => d.k === k ? row(id + '/' + (j + 1), d.h ?? `”${d.q}”`, d.q ? d.by : CHAPTERS[at(id)].title) : '').join('')).join('')
    list.innerHTML = [...PARTS.map(([n, ids]) => [n, ids.flatMap(id => [id, ...roads(id).map(t => t.id)])]), ['Fältet och du', LAB.map(c => c.id)], ['Tolv svar', ['svaren', ...FAMILIES.flatMap(f => f[1])]], ['Tänkarna', ['samtalet', ...THINKERS.map(t => t.id)]], ['Den sista stjärnan', whole(mem) ? ['hemma'] : []]].map(([name, ids]) => { const rows = kinds(ids); return rows && `<h3>${name}</h3>${rows}` }).join('')
  }
  const sky = $('#sky'), leave = id => { sheet.close(); sound.start(); visit(id, 'jump') }
  const chart = makeMap(sky, { mem, still, go: leave, forgot() { world.given = mem.given; taken.clear(); from = before = 0; welcome() } })
  $('#map').onclick = () => { mem.save(); sheet.showModal(); show('karta'); sky.focus({ preventScroll: true }) }
  tabs.onclick = e => { const k = e.target.dataset.t; if (k) show(k) }
  tabs.onkeydown = e => { const n = TABS.length, at = [...tabs.children].indexOf(e.target), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: n - 1 }[e.key]; if (at < 0 || to === undefined) return; e.preventDefault(); const b = tabs.children[(to + n) % n]; show(b.dataset.t); b.focus() }
  list.onclick = e => { const b = e.target.closest('[data-go]'); if (b) leave(b.dataset.go) }
  sheet.onclick = e => { if (e.target === sheet || e.target.closest('.close')) sheet.close() }
  function visit(h, push = true) { const [id, j] = h.split('/'), n = at(id); if (n < 0) return false; if (n === HOME && !whole(mem)) { if (i < 0) go(Math.max(0, at(mem.last)), false); $('#map').click(); return true } /* not yet: the map tells what is missing */ go(n, push); if (j) open(j - 1); else shut(); return true }

  // ---- the end: what you gave, and a picture of it to keep
  const keep = $('#keep'), pic = $('#pic'), gave = $('#gave')
  const span = s => { s = Math.round(s); const m = s / 60 | 0, r = s % 60, a = m && (m === 1 ? '1 minut' : m + ' minuter'), b = r && (r === 1 ? '1 sekund' : r + ' sekunder'); return a && b ? a + ' och ' + b : a || b || '' }
  const total = () => STARS.reduce((a, id) => a + (world.given[id] ?? 0), 0)
  function finish() { const s = total(); gave.hidden = s < 8; gave.textContent = s < 8 ? '' : `Du har gett fältet ${span(s)} av din uppmärksamhet.` }
  $('#mine').onclick = async () => {
    const s = total(); sound.start(); keep.showModal()
    const secs = id => world.given[id] ?? 0, way = t => ({ side: t.side, color: SIDES[t.side][1], secs: secs(t.id), seen: !!mem.seen[t.id] })
    await drawField(pic, {
      steps: JOURNEY.map(id => { const c = CHAPTERS[at(id)]; return { title: c.title, color: c.tunnel ? c.pal.acc : c.pal.obj, secs: secs(id), ways: roads(id).map(way) } }),
      answers: FAMILIES.flatMap(f => f[1]).map(id => ({ color: CHAPTERS[at(id)].pal.obj, secs: secs(id), seen: !!mem.seen[id], ways: roads(id).map(way) })), lab: LAB.map(c => !!mem.seen[c.id]), line: s < 8 ? '' : span(s) + ' av uppmärksamhet', date: new Date() })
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
  addEventListener('storage', e => { if (e.key !== KEY) return; if (e.newValue) mem.join(e.newValue); else { mem.blank(); world.given = mem.given; taken.clear(); from = before = 0 } welcome() })
  // a phone may take the graphics back while you are in another app. Then the page starts over, at the place where you were, instead of staying black.
  canvas.addEventListener('webglcontextlost', () => {
    mem.save(); let ago = 1e9; try { ago = Date.now() - (sessionStorage.getItem('mf-om') ?? 0) } catch {}
    if (ago < 20000) return
    const again = () => { if (document.hidden) return; try { sessionStorage.setItem('mf-om', Date.now()) } catch {} location.reload() }
    document.addEventListener('visibilitychange', again); setTimeout(again, 400)
  })
  addEventListener('pagehide', () => mem.save()); document.addEventListener('visibilitychange', () => document.hidden && mem.save())
  const ui = () => {
    const c = CHAPTERS[i], w = world
    if (!i) { const h = Math.min(1, w.st.hold / HOLD); begin.style.setProperty('--h', h.toFixed(3)); if (h >= 1 && w.ptr.down) start() }
    // a place you have given a moment is lit on the map from now on, and the word up there glows to say so
    if (i && !mem.seen[c.id] && (w.chT > 6 || (w.given[c.id] ?? 0) > 1.2) && mem.light(c.id)) { const m = $('#map'); m.classList.remove('lit'); void m.offsetWidth; m.classList.add('lit'); body.classList.toggle('whole', whole(mem) && !mem.seen.hemma) }
    // the words answer once the step has been given attention, and stay a while after
    if (c.text2) { const own = c.place && w.stage.cur?.id === c.id && w.stage.pres > .6 && w.stage.cur.says?.(w.stage), b = own || own === '' ? 0 : c.answer ? w.stage.told : c.slit ? w.observing : c.tunnel ? w.returned : (seen = w.aw.level > (seen ? .3 : .6)); say(c.title, own || (b ? c.text2 : c.text), c.id + (own || (b ? 2 : ''))) }
    // the roads show themselves when the idea has had its say, and then they stay
    if (w.paths.live.some(Boolean)) { // in an answer the picture has to be there, in the journey the form, and in the open field it is enough to stay
      const there = c.answer ? w.stage.pres : c.form ? (w.next ? 0 : w.st.pres) : w.chT / 4, told = c.answer ? w.stage.settled || w.chT > 11 : c.form ? w.aw.settled || w.chT > 16 : w.st.hold > 2.4 || w.chT > 10
      if (there > .8 && told) forked = true; w.paths.show = forked && there > .7 && card < 0; paths.classList.toggle('in', w.paths.show && Math.max(...w.paths.on) > .72); sign.forEach((b, k) => { const [x, y] = w.paths.to[k], q = `${(x * 50 + 50).toFixed(1)}% ${(50 - y * 50).toFixed(1)}%`; if (b.q !== q) { b.q = q; [b.style.left, b.style.top] = q.split(' ') } }) } else w.paths.show = false
    // the dial says where it stands, once it has stood there for a moment
    if (c.dial && w.dial) {
      const d = w.dial, k = d.at; dial.style.setProperty('--v', (d.v / 3).toFixed(4)); if (!d.slide) range.value = d.to
      if (k === heard) since = w.t; else if (w.t - since > (k < 0 ? .28 : .10)) { heard = k; const on = k >= 0; if (on) { sound.voice('st' + k); if (d.touched) { sound.star(k * 2); buzz(10) } range.setAttribute('aria-valuetext', DIAL[k][0]) } copy.setAttribute('aria-live', d.touched ? 'polite' : 'off'); text.classList.add('swap'); title.classList.add('swap'); clearTimeout(words.t); words.t = setTimeout(() => { if (CHAPTERS[i] === c) { title.textContent = on ? DIAL[k][0] : 'Ratten'; text.textContent = on ? DIAL[k][1] : HISS } text.classList.remove('swap'); title.classList.remove('swap') }, 200); [...stops.children].forEach((b, j) => b.classList.toggle('on', j === k)) }
    }
    { const n = w.stage.cur?.calls ?? 0; if (n !== called) { if (n > called && c.answer) sound.chirp(.012 + .010 * w.stage.pres); called = n } }
    { const r = w.stage.cur?.rang; if (r && r.n !== rung) { rung = r.n; if (c.answer && w.stage.pres > .5) sound.bell(r.m, r.g) } sound.solo(c.place && w.stage.pres > .4 ? w.stage.cur?.tone : null); sound.hush(c.place && w.stage.cur?.shade < .5 ? 1 : 0) }
    sound.static(c.lab ? w.hiss ?? 0 : w.stage.cur?.rain ?? 0, c.lab ? w.dial?.v ?? 0 : 2.4, !c.lab)
    const lonely = !w.ptr.down && !w.auto && (!w.learned || (c.tunnel && !w.peak)) && ((c.form && !c.free && !w.next && w.formT > 1.6 && w.aw.level < .3) || (c.slit && w.chT > 2.6 && w.st.observe < .2 && w.idle < 6.5) || (c.tunnel && w.chT > 2.4 && w.st.near < .1 && w.idle < 5) || (c.answer && !c.ask && !c.dial && w.chT > 2.6 && w.stage.pres > .75 && w.stage.open < .04 && w.idle < 6)) && card < 0
    hint.classList.toggle('in', !!lonely)
    if (lonely) { hint.style.left = (50 - w.shift[0] * 100) + '%'; hint.style.top = (c.slit ? 57 : 50 - w.shift[1] * 100) + '%' }
    sound.level(c.dial && w.dial ? w.dial.lit : c.answer ? w.stage.o * (1 - .6 * w.stage.doubt) : w.aw.level, w.st.att, Math.max(w.st.observe, w.st.near * 1.4), w.st.near, w.stage.cur?.wind ?? w.st.vel, w.ptr.x)
  }
  const frame = now => {
    requestAnimationFrame(frame)
    const raw = (now - prev) / 1000; prev = now
    if (document.hidden || raw > 1 || sheet.open) return // under the map the world holds its breath
    world.update(Math.min(raw, .05)); world.render(); ui()
    // keep it fluid: trade resolution first, then particles
    acc += raw; if (++n === 45) {
      const ms = acc / n * 1000; acc = 0; n = 0
      if (ms > 20.5) { if (++hot >= 2) { hot = 0; if (dpr > top * .56) { dpr = Math.max(top * .55, dpr * .86); size() } else if (world.N > 60000) { world.N2 = Math.max(60000, (world.N2 ?? world.N) * .75 | 0); world.parts.draw(world.N2); world.flow.thin(world.N2 / world.N); world.stage.geo.setDrawRange(0, world.N2) } } } else hot = 0
    }
  }
  visit(location.hash.slice(1), false) || go(0, false)
  addEventListener('hashchange', () => visit(location.hash.slice(1), false) || go(0, false))
  if (q.has('debug')) window.__mf = { ids: STARS, world, mem, chart, go, ui, sound, open, visit, step(s, h = 1 / 30) { for (let t = 0; t < s; t += h) world.update(h); ui(); world.render() }, size: d => { dpr = top = d; size() } }
  else { world.preload(); requestAnimationFrame(t => { prev = t; frame(t) }) }
  world.fadeT = 1
  requestAnimationFrame(() => body.classList.add('ready'))
}
