// What the field remembers of you: where you have been, how long you gave each place, and where you left off.
// It stays in this browser. Nothing is sent anywhere, and one button forgets it all.
const KEY = 'mf-minne'

export class Memory {
  constructor(known) { // known: does a place with this name exist?
    this.known = known; this.blank(); let m
    try { m = JSON.parse(localStorage.getItem(KEY)) } catch {}
    if (!m || typeof m !== 'object') return
    for (const id of Array.isArray(m.seen) ? m.seen : []) if (known(id)) this.seen[id] = 1
    for (const [id, s] of Object.entries(m.given ?? {})) if (known(id) && Number.isFinite(s) && s > 0) this.given[id] = s
    for (const k of ['last', 'from', 'before']) if (known(m[k])) this[k] = m[k]
  }
  blank() { this.seen = {}; this.given = {}; this.last = this.from = this.before = '' }
  save() {
    const given = Object.fromEntries(Object.entries(this.given).map(([id, s]) => [id, Math.round(s * 10) / 10]))
    try { localStorage.setItem(KEY, JSON.stringify({ seen: Object.keys(this.seen), given, last: this.last, from: this.from, before: this.before })) } catch {}
  }
  forget() { this.blank(); try { localStorage.removeItem(KEY) } catch {} }
  light(id) { if (this.seen[id]) return false; this.seen[id] = 1; this.save(); return true }
}
// how strongly a place shines after so many seconds of attention. usual: what this visitor tends to give, so that long visits still differ
export const reach = (s, usual = 0) => 1 - Math.exp(-s / Math.max(7, usual * .8))
