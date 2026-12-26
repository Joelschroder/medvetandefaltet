import './style.css'
import { World } from './world.js'
import { CHAPTERS, FREE } from './journey.js'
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
  const last = CHAPTERS.length - 1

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
    ring.style.strokeDashoffset = 1 - i / last
    back.hidden = i === 0; next.setAttribute('aria-label', i === last ? 'Börja om' : 'Vidare')
    if (c.free) mark(c.form)
    if (push) try { history.replaceState(null, '', i ? '#' + c.id : location.pathname + location.search) } catch {}
  }
  next.onclick = () => go(i === last ? 0 : i + 1)
  back.onclick = () => go(i - 1)
  $('#begin').onclick = () => { sound.start(); go(1) }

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
    if (e.key === 'ArrowRight' || e.key === 'PageDown') i ? go(i + 1) : $('#begin').click()
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(i - 1)
    if (e.key === ' ' && !e.repeat && e.target === body) { e.preventDefault(); world.pointer(-world.shift[0] * 2, world.shift[1] * 2, true) }
  })
  addEventListener('keyup', e => { if (e.key === ' ') world.pointer(world.ptr.x, world.ptr.y, false) })

  world.on.settled = () => { sound.bloom(); body.classList.add('done') }
  world.on.montage = () => sound.bloom()

  // ---- sound, info
  const snd = $('#snd'); const showSnd = () => { snd.setAttribute('aria-pressed', !sound.muted); snd.setAttribute('aria-label', sound.muted ? 'Slå på ljud' : 'Stäng av ljud') }
  snd.onclick = () => { sound.start(); sound.mute(!sound.muted); showSnd() }; showSnd()
  const sheet = $('#sheet'); $('#info').onclick = () => sheet.showModal(); sheet.onclick = e => { if (e.target === sheet || e.target.closest('.close')) sheet.close() }

  // ---- loop
  let prev = 0, acc = 0, n = 0, hot = 0
  const ui = () => {
    const c = CHAPTERS[i], w = world
    if (c.text2) { const b = c.slit ? w.observing : w.aw.level > .55; say(c.title, b ? c.text2 : c.text, c.id + (b ? 2 : '')) }
    const lonely = !w.ptr.down && !w.auto && !w.learned && ((c.form && !c.free && !w.next && w.formT > 1.6 && w.aw.level < .3) || (c.slit && w.chT > 2.6 && w.st.observe < .2 && w.idle < 6.5))
    hint.classList.toggle('in', !!lonely)
    if (lonely) { hint.style.left = (50 - w.shift[0] * 100) + '%'; hint.style.top = (c.slit ? 57 : 50 - w.shift[1] * 100) + '%' }
    sound.level(w.aw.level, w.st.att, w.st.observe)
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
  const from = Math.max(0, CHAPTERS.findIndex(c => c.id === location.hash.slice(1)))
  go(from, false)
  addEventListener('hashchange', () => { const k = CHAPTERS.findIndex(c => c.id === location.hash.slice(1)); if (k >= 0) go(k, false) })
  if (q.has('debug')) window.__mf = { world, go, ui, sound, step(s, h = 1 / 30) { for (let t = 0; t < s; t += h) world.update(h); ui(); world.render() }, size: d => { dpr = top = d; size() } }
  else { world.preload(); requestAnimationFrame(t => { prev = t; frame(t) }) }
  world.fadeT = 1
  requestAnimationFrame(() => body.classList.add('ready'))
}
