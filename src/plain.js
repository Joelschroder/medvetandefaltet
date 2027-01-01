import { CHAPTERS, PARTS } from './journey.js'
import { DEPTH, cardHtml } from './depth.js'
import { FAMILIES } from './answers/list.js'
import { THINKERS, SIDES } from './thinkers/list.js'
import { PLACES, DIMENSIONS } from './dimensions/list.js'
import { LAB } from './lab/list.js'
import { Memory } from './memory.js'

// For a browser that cannot draw the pictures: every place and every card, as a page to read.
// A place is lit when you open it. And here too the last one shows itself when all the others are lit.
const by = Object.fromEntries(CHAPTERS.map(c => [c.id, c])), two = id => [...THINKERS, ...PLACES].filter(t => t.of === id)
const SHORT = { svaren: 'Frågan, med svaren runt omkring.', samtalet: 'Alla i en ring, och trådarna mellan dem.' }
const idea = c => SHORT[c.id] ?? c.short ?? (c.dial ? 'Ställ in dig själv på sömn, dröm, vaka och stillhet.' : [c.text, c.text2].filter(Boolean).join(' '))

export function plain(root) {
  const mem = new Memory(id => !!by[id]), ids = []
  const place = (id, side) => { const c = by[id]; if (!DEPTH[id]) return ''; ids.push(id); return `<details id="p-${id}" data-id="${id}"${mem.seen[id] ? ' class="lit"' : ''}><summary>${side ? `<i style="--k:${SIDES[side][1]}"></i>` : ''}<span>${c.title}</span><small>${c.thinker ? c.role + '. ' : ''}${idea(c)}</small></summary><div class="set"></div></details>` }
  const nest = (id, name) => { const t = two(id); return t.length ? `<div class="sub">${name ? `<h4>${name}</h4>` : ''}${t.map(t => place(t.id, t.side)).join('')}</div>` : '' }
  root.innerHTML = `<header><h1>Medvetande&shy;fältet</h1><p>Den här webbläsaren kan inte visa bilderna, för de behöver WebGL 2. Men allt går att läsa. Tryck på en plats så öppnas den.</p></header>
    <h2>Resan</h2>${PARTS.map(([n, l]) => `<h3>${n}</h3>${l.map(id => place(id) + nest(id, DIMENSIONS[id])).join('')}`).join('')}
    <h2>Fältet och du</h2>${LAB.map(c => place(c.id)).join('')}
    <h2>Tolv svar</h2>${place('svaren')}${FAMILIES.map(([n, l]) => `<h3>${n}</h3>${l.map(id => place(id) + nest(id)).join('')}`).join('')}
    <h3>Till sist</h3>${place('samtalet')}
    <div id="last"></div><section id="om"><h2>Om</h2></section>`
  root.querySelector('#om').append(document.querySelector('#about').content.cloneNode(true))
  const all = [...ids], last = root.querySelector('#last')
  const home = () => { if (!last.firstChild && all.every(id => mem.seen[id])) last.innerHTML = `<h2>Den sista stjärnan</h2>${place('hemma')}` }
  root.addEventListener('toggle', e => {
    const d = e.target, id = d.dataset?.id; if (!id || !d.open) return
    const set = d.querySelector('.set'); if (!set.firstChild) set.innerHTML = DEPTH[id].map(cardHtml).join('')
    d.classList.add('lit'); mem.light(id); mem.last = id; mem.save(); home(); try { history.replaceState(null, '', '#' + id) } catch {}
  }, true)
  home()
  const visit = () => { const [id, j] = location.hash.slice(1).split('/'), d = by[id] && root.querySelector('#p-' + id); if (!d) return; d.open = true; setTimeout(() => (j && d.querySelectorAll('.card')[j - 1] || d).scrollIntoView({ block: 'start' }), 60) }
  visit(); addEventListener('hashchange', visit)
}
