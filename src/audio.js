// A small generative instrument. Everything is synthesised; there are no audio files.
// The tone has two layers: a deep drone, felt in headphones, and a choir of that drone's own overtones,
// high enough to carry through the small speaker of a phone. Every step lets different overtones through.
const ROOT = { start: 55, faltet: 55, mojligheten: 58.27, blicken: 49, atomen: 55, materien: 61.74, livet: 65.41, varlden: 58.27, betraktaren: 49, du: 55, vaven: 61.74, gransen: 49, aterkomsten: 65.41, slutet: 65.41, 'ditt-falt': 55,
  svaren: 55, hjarnan: 58.27, kvanterna: 49, illusionen: 61.74, gnistan: 65.41, helheten: 55, sjalen: 58.27, mottagaren: 49, oarna: 55, virveln: 61.74, lyktan: 65.41, skarmen: 58.27, cirkeln: 49,
  utanfor: 55, apparaten: 58.27, ratten: 55, felet: 49, kontakten: 61.74, alla: 65.41 }
const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4]

// The overtones that can sing, and how much of each a step lets through. Then the name of its bell.
// They all belong to the same tone, so no combination can be out of tune: 5 and 10 are warm, 9 is open, 15 longs for more.
const H = [4, 5, 6, 8, 9, 10, 12, 15, 16]
const CHOIR = {
  start: [[1, 0, .6, .5, 0, 0, .2, 0, 0], 'bowl'],
  faltet: [[1, 0, .7, .6, 0, 0, .3, 0, .1], 'bowl'],
  mojligheten: [[.8, 0, .5, .4, .5, 0, .3, 0, 0], 'bowl'],
  blicken: [[.9, 0, .7, .2, 0, 0, 0, 0, 0], 'pluck'],
  atomen: [[.8, 0, .5, .6, 0, .3, .3, 0, 0], 'glass'],
  materien: [[.6, 0, .5, .7, 0, 0, .5, 0, .3], 'glass'],
  livet: [[.9, .6, .6, .4, 0, .3, 0, 0, 0], 'petal'],
  varlden: [[.9, .4, .6, .5, .3, 0, 0, .25, 0], 'globe'],
  betraktaren: [[.8, 0, .4, .5, .5, 0, .3, 0, 0], 'bowl'],
  du: [[1, .5, .7, .5, 0, .35, .2, 0, 0], 'voice'],
  vaven: [[.7, 0, .5, .5, .4, 0, .3, .2, 0], 'pluck'],
  gransen: [[.5, 0, 0, .25, 0, 0, 0, 0, 0], 'light'], // almost empty: the light brings the rest
  aterkomsten: [[1, .5, .7, .6, 0, .4, .3, 0, .15], 'bowl'],
  slutet: [[1, .6, .7, .6, 0, .4, .3, 0, .2], 'voice'],
  'ditt-falt': [[1, 0, .6, .5, 0, 0, .2, 0, 0], 'bowl'],
  svaren: [[1, 0, .6, .5, .3, 0, .3, 0, 0], 'bowl'],
  hjarnan: [[.8, 0, .6, .4, 0, .3, .3, 0, .2], 'pluck'],
  kvanterna: [[.7, 0, .4, .5, .5, 0, .4, 0, 0], 'glass'],
  illusionen: [[.8, 0, 0, .5, .5, 0, 0, .3, 0], 'glass'],
  gnistan: [[.9, .5, .6, .4, 0, .4, 0, 0, .2], 'petal'],
  helheten: [[1, .5, .6, .5, 0, .4, .4, 0, .2], 'glass'],
  sjalen: [[.8, 0, .7, .5, .3, 0, .3, 0, 0], 'voice'],
  mottagaren: [[.9, .4, .6, .5, 0, .3, .4, .2, 0], 'light'],
  oarna: [[1, 0, .7, .3, .4, 0, .2, 0, 0], 'globe'],
  virveln: [[1, .3, .6, .5, .3, 0, .2, 0, 0], 'bowl'],
  lyktan: [[.9, .6, .5, .5, 0, .4, 0, 0, .2], 'voice'],
  skarmen: [[.7, 0, .5, .6, .4, 0, .4, 0, 0], 'pluck'],
  cirkeln: [[1, .5, .6, .5, 0, .3, .3, .2, .1], 'globe'],
  samtalet: [[1, .5, .7, .6, .2, .4, .3, .1, .2], 'voice'],
  utanfor: [[.8, 0, .6, .6, .4, 0, .4, .1, .2], 'light'],
  apparaten: [[1, .3, .6, .5, 0, .3, .3, 0, .1], 'glass'],
  ratten: [[.9, .5, .6, .4, 0, .3, .2, 0, 0], 'pluck'],
  felet: [[.7, 0, .5, .2, .5, 0, 0, .3, 0], 'pluck'],
  kontakten: [[1, .5, .7, .5, 0, .4, .3, 0, .1], 'voice'],
  alla: [[1, .5, .7, .6, .3, .4, .4, .1, .3], 'globe'],
  // the four stations on the dial: almost nothing, something odd, something clear, and everything at once
  st0: [[.35, 0, 0, 0, 0, 0, 0, 0, 0], 'bowl'],
  st1: [[.4, 0, .5, 0, .9, 0, 0, .7, 0], 'glass'],
  st2: [[.9, .7, .7, .4, 0, .3, .2, 0, 0], 'pluck'],
  st3: [[1, .8, .8, .8, .6, .6, .6, .4, .5], 'light'],
  // the places by the way
  livslinjen: [[1, .3, .6, .6, .4, .3, .3, .2, .1], 'bowl'],
  nuet: [[.7, 0, .5, .3, 0, 0, .4, 0, .3], 'glass'],
  fladdermusen: [[.5, 0, .3, .3, .5, 0, 0, .3, .2], 'pluck'],
  blackfisken: [[1, .4, .5, .3, .4, .3, 0, .1, 0], 'globe'],
  tankarna: [[.8, 0, .5, .6, .3, 0, .3, .2, 0], 'pluck'],
  andetaget: [[1, .6, .7, .4, 0, .4, .2, 0, 0], 'voice'],
  maskinen: [[.6, 0, .4, .6, .4, 0, .4, .3, .2], 'glass'],
  flocken: [[1, .5, .7, .5, .2, .4, .3, .1, .1], 'petal'],
  bollen: [[.9, 0, .6, .2, 0, 0, .3, 0, 0], 'pluck'],
  stentradgarden: [[.8, 0, .7, .3, 0, 0, 0, 0, .1], 'bowl'],
  klangen: [[.5, 0, .2, .2, 0, 0, 0, 0, 0], 'glass'],
  mandalan: [[1, .5, .7, .5, 0, .3, .2, 0, .1], 'bowl'],
  skogen: [[.9, .3, .6, .4, .3, 0, .2, .2, 0], 'globe'],
  valsangen: [[.6, 0, .3, .2, 0, 0, 0, 0, 0], 'globe'],
  fargen: [[.8, .4, .6, .6, .3, .4, .4, .2, .3], 'light'],
  flojten: [[.6, 0, .4, .2, 0, 0, 0, 0, 0], 'voice'],
  narkosen: [[.6, 0, .3, .3, 0, 0, .2, 0, .3], 'glass'],
  klardrommen: [[1, .4, .6, .6, .5, .3, .3, .3, .2], 'light'],
  hemma: [[1, .6, .7, .6, .3, .4, .4, .2, .3], 'bowl'],
  // the thinkers keep the tone of their answer: clear and struck on one road, sung and a fourth higher on the other
  ut: [[.8, 0, .6, .6, .4, 0, .4, 0, .2], 'glass'],
  in: [[1, .5, .7, .4, 0, .4, .2, .15, 0], 'voice']
}
// How a struck note sounds. p: [partial, loudness, seconds]. a: attack. o: register. echo: seconds between repeats.
const BELL = {
  bowl: { p: [[1, 1, 3.4], [2.76, .28, 1.4], [5.4, .1, .7]], a: .012, o: 1 },
  glass: { p: [[1, 1, 2.4], [2.32, .42, 1.5], [4.25, .2, .9], [6.63, .09, .5]], a: .004, o: 2 },
  petal: { p: [[1, 1, 3], [2, .2, 1.8], [3, .06, 1.1]], a: .07, o: 1 },
  globe: { p: [[.5, .55, 4.6], [1, 1, 3.6], [1.5, .22, 2.4], [2, .1, 1.6]], a: .03, o: 1 },
  voice: { p: [[1, 1, 4.2], [2, .32, 3], [3, .14, 2.2], [4, .06, 1.6]], a: .09, o: 1 },
  pluck: { p: [[1, 1, 1.1], [2, .4, .6], [3, .18, .4]], a: .003, o: 1, echo: .19 },
  light: { p: [[1, 1, 5], [2, .4, 4], [3, .22, 3.2], [4, .12, 2.6]], a: .22, o: 1 }
}

// One voice of its own, for the places where the picture is a sound. p: [partial, loudness]. air: breath. vib: how much it trembles. slide: seconds to glide.
const SOLO = {
  metal: { p: [[1, 1], [2, .10], [3.01, .05]], air: 0, vib: 0, slide: .05, wet: .5 },
  flute: { p: [[1, .9], [2, .34], [3, .20], [4, .05]], air: .55, vib: .006, slide: .035, wet: .9 },
  whale: { p: [[1, 1], [2, .42], [3, .22], [4, .10]], air: .05, vib: .004, slide: .06, wet: 1.5 }
}

export class Sound {
  constructor() { this.muted = false; try { this.muted = localStorage.getItem('mf-muted') === '1' } catch {} this.root = 55; this.id = 'start'; this.timbre = BELL.bowl }
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => {}); return }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return
    const x = this.ctx = new C(), t = x.currentTime
    const gain = v => { const g = x.createGain(); g.gain.value = v; return g }
    const tone = (f, type = 'sine') => { const o = x.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o }
    const low = (f, q) => { const b = x.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; return b }
    this.out = gain(0)
    const comp = x.createDynamicsCompressor(); this.out.connect(comp).connect(x.destination)
    // hall
    const len = x.sampleRate * 5, ir = x.createBuffer(2, len, x.sampleRate)
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * k); d[i] = lp * Math.pow(1 - k, 2.6) } }
    this.rev = x.createConvolver(); this.rev.buffer = ir; this.rev.connect(gain(.85)).connect(this.out)
    // drone: root, fifth, octave, all slightly alive
    this.lp = low(260, .4)
    this.pad = gain(.5); this.lp.connect(this.pad); this.pad.connect(this.out); this.pad.connect(this.rev)
    this.osc = [[1, 'sine', .34], [1.003, 'triangle', .16], [1.5, 'sine', .13], [2, 'triangle', .10], [2.997, 'sine', .06], [4.01, 'sine', .035], [5, 'triangle', .02]].map(([m, type, g], i) => {
      const o = tone(this.root * m, type), a = gain(g), lg = gain(g * .45)
      tone(.04 + i * .023).connect(lg).connect(a.gain); o.connect(a).connect(this.lp); return [o, m]
    })
    // choir: the same tone, sung in its overtones
    this.clp = low(620, .3)
    this.choir = gain(1); this.clp.connect(this.choir); this.choir.connect(this.out); this.choir.connect(gain(.9)).connect(this.rev)
    this.sing = H.map((h, i) => {
      const o = tone(this.root * h), tr = gain(1), lg = gain(.42), a = gain(0)
      tone(.031 + i * .019).connect(lg).connect(tr.gain); o.connect(tr).connect(a).connect(this.clp); return [o, h, a]
    })
    // attention: a thin airy shimmer that opens with the gaze, and leans the way you look
    this.sh = gain(0); this.pan = x.createStereoPanner?.()
    if (this.pan) this.sh.connect(this.pan).connect(this.rev); else this.sh.connect(this.rev)
    this.shO = [8, 10, 12.02, 15].map((m, i) => { const o = tone(this.root * m), g = gain(.016), lg = gain(.012); tone(.3 + i * .17).connect(lg).connect(g.gain); o.connect(g).connect(this.sh); return [o, m] })
    // the passage: wind while you travel, and a chord of light that grows the nearer you come
    this.glow = gain(0); this.glow.connect(this.rev); this.glow.connect(gain(.35)).connect(this.out)
    this.glowO = [8, 10, 12, 16, 20, 24].map((h, i) => { const o = tone(this.root * h), g = gain(.045 / Math.sqrt(h / 8)), lg = gain(g.gain.value * .4); tone(.07 + i * .031).connect(lg).connect(g.gain); o.connect(g).connect(this.glow); return [o, h] })
    const nb = x.createBuffer(1, x.sampleRate * 3, x.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
    const ns = x.createBufferSource(); ns.buffer = nb; ns.loop = true; ns.start()
    this.windF = x.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 320; this.windF.Q.value = .7
    this.wind = gain(0); const wg = gain(.07); ns.connect(this.windF).connect(this.wind).connect(wg); wg.connect(this.out); wg.connect(this.rev)
    // the noise between two stations
    this.snowF = x.createBiquadFilter(); this.snowF.type = 'bandpass'; this.snowF.frequency.value = 2400; this.snowF.Q.value = .8; this.snow = gain(0); ns.connect(this.snowF).connect(this.snow).connect(this.out)

    this.ns = ns; this.solos = {}
    this.voice(this.id, .05)
    this.out.gain.setTargetAtTime(this.muted ? 0 : .8, t, 1.6)
    if (x.state !== 'running') x.resume()?.catch?.(() => {})
    document.addEventListener('visibilitychange', () => document.hidden ? x.suspend() : x.resume())
  }
  mute(m) { this.muted = m; try { localStorage.setItem('mf-muted', m ? '1' : '0') } catch {} this.out?.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .25) }
  // which overtones sing, and which bell rings
  voice(id, c = 1.1) {
    const [w, bell] = CHOIR[id] ?? CHOIR[this.side] ?? CHOIR.start; this.id = id; this.timbre = BELL[bell]
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.sing.forEach(([, h, a], i) => a.gain.setTargetAtTime(w[i] * .038 / Math.sqrt(h / 4), t, c))
  }
  chapter(i, c) {
    this.root = ROOT[c?.id] ?? (ROOT[c?.of] ?? 55) * (c?.side === 'in' ? 4 / 3 : 1); this.side = c?.side; this.voice(c?.id ?? 'start'); if (!this.ctx) return
    const t = this.ctx.currentTime
    for (const [o, m] of [...this.osc, ...this.shO, ...this.sing, ...this.glowO]) o.frequency.setTargetAtTime(this.root * m, t, 1.3)
    this.bell(SCALE[(i * 3) % 6] * 4, .05, 0); this.bell(SCALE[(i * 3 + 2) % 6] * 4, .03, .22)
  }
  bell(m, g, d = 0) {
    if (!this.ctx) return
    const x = this.ctx, B = this.timbre, f = this.root * m * B.o
    for (let n = 0; n < (B.echo ? 3 : 1); n++) {
      const t = x.currentTime + d + n * (B.echo ?? 0), v = g * Math.pow(.45, n)
      for (const [k, a, r] of B.p) { const o = x.createOscillator(), e = x.createGain(); o.frequency.value = f * k; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * a, t + B.a); e.gain.exponentialRampToValueAtTime(1e-4, t + r); o.connect(e); e.connect(this.rev); o.start(t); o.stop(t + r + .1) }
    }
  }
  tap() { this.bell(SCALE[Math.random() * 6 | 0] * 8, .03) }
  star(j) { this.bell(SCALE[(j * 2) % 11] * 4, .03) }
  card(j) { this.bell(SCALE[(j * 2) % 7] * 4, .022) }
  bloom() { [0, 2, 3, 5, 7].forEach((s, i) => this.bell(SCALE[s] * 4, .05 - i * .006, i * .11)) }
  chirp(g = .02) { // the call of a bat, brought down to where we can hear it
    if (!this.ctx) return
    const x = this.ctx, t = x.currentTime, o = x.createOscillator(), e = x.createGain(); o.frequency.setValueAtTime(3400, t); o.frequency.exponentialRampToValueAtTime(1250, t + .05)
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .006); e.gain.exponentialRampToValueAtTime(1e-4, t + .08); o.connect(e); e.connect(this.rev); e.connect(this.out); o.start(t); o.stop(t + .1)
  }
  // v: { kind, f, g } or nothing. f in Hz, g 0..1. Called on every frame; the voice is made the first time it is needed.
  solo(v) {
    if (!this.ctx) return
    const x = this.ctx, t = x.currentTime; for (const [k, s] of Object.entries(this.solos)) if (k !== v?.kind && s.on) { s.on = 0; s.out.gain.setTargetAtTime(0, t, .18) }
    if (!v || (v.g < .003 && !this.solos[v.kind]?.on)) return
    const K = SOLO[v.kind]; let s = this.solos[v.kind]
    if (!s) {
      const gain = g => { const n = x.createGain(); n.gain.value = g; return n }; s = this.solos[v.kind] = { out: gain(0), on: 0, at: 0 }
      const lfo = x.createOscillator(); lfo.frequency.value = 4.7; lfo.start()
      s.o = K.p.map(([m, a]) => { const o = x.createOscillator(), g = gain(a), l = gain(0); o.frequency.value = v.f * m; lfo.connect(l).connect(o.frequency); o.connect(g).connect(s.out); o.start(); return [o, m, l] })
      if (K.air) { s.air = x.createBiquadFilter(); s.air.type = 'bandpass'; s.air.Q.value = 2.2; this.ns.connect(s.air).connect(gain(K.air)).connect(s.out) }
      s.out.connect(this.out); s.out.connect(gain(K.wet)).connect(this.rev)
    }
    if (t - s.at < .016) return; s.at = t; s.on = 1
    for (const [o, m, l] of s.o) { o.frequency.setTargetAtTime(v.f * m, t, K.slide); l.gain.setTargetAtTime(v.f * m * K.vib, t, .2) }
    s.air?.frequency.setTargetAtTime(v.f * 2, t, K.slide); s.out.gain.setTargetAtTime(v.g * .16, t, .06)
  }
  hush(k) { if (!this.ctx || this.muted || k === this.hushed) return; this.hushed = k; this.out.gain.setTargetAtTime(.8 * (1 - k), this.ctx.currentTime, k ? .05 : .5) } // all sound gone, at once
  static(k, v, even) { // even: rain, not a radio
    if (!this.ctx || (!k && !this.hiss)) return
    const t = this.ctx.currentTime; if (k && t - (this.st ?? 0) < .04) return; this.st = t; this.hiss = k > .002 ? k : 0
    this.snow.gain.setTargetAtTime(this.hiss * .05, t, .05); this.snowF.frequency.setTargetAtTime(1300 + 900 * v + (even ? 0 : 500 * Math.sin(t * 7)), t, .06)
  }
  // l: how much has taken form. att: is someone looking. ob: observing, or on the way. near, vel: the passage. x: where the gaze is, -1..1.
  level(l, att, ob, near = 0, vel = 0, x = 0) {
    if (!this.ctx) return
    const t = this.ctx.currentTime; if (t - this.at < .04) return; this.at = t
    const k = Math.max(l, ob * .7), set = (p, v, c = .3) => p.setTargetAtTime(v, t, c)
    set(this.lp.frequency, 240 + 900 * k * k + 220 * att); set(this.sh.gain, .25 * att + .5 * k, .4)
    set(this.clp.frequency, 620 + 1500 * k + 400 * att); set(this.choir.gain, (1 + .8 * k) * (1 - .5 * near), .4)
    // towards the light the ground falls away and only the chord is left
    set(this.pad.gain, .5 * (1 - .7 * near), .5); set(this.glow.gain, near * near, .35)
    set(this.wind.gain, Math.min(1, Math.abs(vel) * 6), .25); set(this.windF.frequency, 320 + 1500 * near)
    if (this.pan) set(this.pan.pan, Math.max(-1, Math.min(1, x)) * .6 * att, .2)
  }
}
