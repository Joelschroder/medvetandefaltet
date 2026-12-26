// A small generative instrument. Everything is synthesised; there are no audio files.
const ROOT = [55, 55, 58.27, 49, 55, 61.74, 65.41, 58.27, 49, 55, 61.74, 49, 65.41, 55]
const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4]

export class Sound {
  constructor() { this.muted = false; try { this.muted = localStorage.getItem('mf-muted') === '1' } catch {} this.root = 55 }
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return
    const x = this.ctx = new C(), t = x.currentTime
    this.out = x.createGain(); this.out.gain.value = 0
    const comp = x.createDynamicsCompressor(); this.out.connect(comp).connect(x.destination)
    // hall
    const len = x.sampleRate * 5, ir = x.createBuffer(2, len, x.sampleRate)
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * k); d[i] = lp * Math.pow(1 - k, 2.6) } }
    this.rev = x.createConvolver(); this.rev.buffer = ir; const rg = x.createGain(); rg.gain.value = .85; this.rev.connect(rg).connect(this.out)
    // drone: root, fifth, octave, all slightly alive
    this.lp = x.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 260; this.lp.Q.value = .4
    this.pad = x.createGain(); this.pad.gain.value = .5; this.lp.connect(this.pad); this.pad.connect(this.out); this.pad.connect(this.rev)
    this.osc = [[1, 'sine', .34], [1.003, 'triangle', .16], [1.5, 'sine', .13], [2, 'triangle', .10], [2.997, 'sine', .06], [4.01, 'sine', .035], [5, 'triangle', .02]].map(([m, type, g], i) => {
      const o = x.createOscillator(), a = x.createGain(), l = x.createOscillator(), lg = x.createGain()
      o.type = type; o.frequency.value = this.root * m; a.gain.value = g; l.frequency.value = .04 + i * .023; lg.gain.value = g * .45; l.connect(lg).connect(a.gain); o.connect(a).connect(this.lp); o.start(); l.start(); return [o, m]
    })
    // attention: a thin airy shimmer that opens with the gaze
    this.sh = x.createGain(); this.sh.gain.value = 0; this.sh.connect(this.rev)
    this.shO = [8, 10, 12.02, 15].map((m, i) => { const o = x.createOscillator(), g = x.createGain(), l = x.createOscillator(), lg = x.createGain(); o.frequency.value = this.root * m; g.gain.value = .016; l.frequency.value = .3 + i * .17; lg.gain.value = .012; l.connect(lg).connect(g.gain); o.connect(g).connect(this.sh); o.start(); l.start(); return [o, m] })
    this.out.gain.setTargetAtTime(this.muted ? 0 : .8, t, 1.6)
    if (x.state !== 'running') x.resume()
    document.addEventListener('visibilitychange', () => document.hidden ? x.suspend() : x.resume())
  }
  mute(m) { this.muted = m; try { localStorage.setItem('mf-muted', m ? '1' : '0') } catch {} this.out?.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .25) }
  chapter(i) {
    this.root = ROOT[i] ?? 55; if (!this.ctx) return
    const t = this.ctx.currentTime
    for (const [o, m] of [...this.osc, ...this.shO]) o.frequency.setTargetAtTime(this.root * m, t, 1.3)
    this.bell(SCALE[(i * 3) % 6] * 4, .05, 0); this.bell(SCALE[(i * 3 + 2) % 6] * 4, .03, .22)
  }
  bell(m, g, d = 0) {
    if (!this.ctx) return
    const x = this.ctx, t = x.currentTime + d
    for (const [k, a, r] of [[1, 1, 3.4], [2.76, .28, 1.4], [5.4, .1, .7]]) { const o = x.createOscillator(), e = x.createGain(); o.frequency.value = this.root * m * k; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * a, t + .012); e.gain.exponentialRampToValueAtTime(1e-4, t + r); o.connect(e); e.connect(this.rev); o.start(t); o.stop(t + r + .1) }
  }
  tap() { this.bell(SCALE[Math.random() * 6 | 0] * 8, .03) }
  card(j) { this.bell(SCALE[(j * 2) % 7] * 4, .022) }
  bloom() { [0, 2, 3, 5, 7].forEach((s, i) => this.bell(SCALE[s] * 4, .05 - i * .006, i * .11)) }
  level(l, att, ob) {
    if (!this.ctx) return
    const t = this.ctx.currentTime, k = Math.max(l, ob * .7)
    this.lp.frequency.setTargetAtTime(240 + 900 * k * k + 220 * att, t, .3); this.sh.gain.setTargetAtTime(.25 * att + .5 * k, t, .4)
  }
}
