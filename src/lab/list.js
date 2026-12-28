import { P } from '../answers/list.js'

// The field and you: what if the body is an apparatus, and consciousness something it is tuned to? Six steps in one scene.
const night = { top: '#01020a', mid: '#060a20', hor: '#4a5fc8', glow: .42, deep: '#02040e', line: '#6f8cf0', a: '#3046c0', b: '#c0ccff', acc: '#ffc68a', obj: '#5a70d8', key: '#e8ecff', swell: .05, lines: .45, stars: .35 }
const L = (step, id, title, text, text2, o) => ({ id, title, text, text2, step, lab: 1, answer: 1, scene: 'lab', flow: 1, hold: 3.4, pal: P({ ...night, ...o.pal }), ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'pal')) })

export const LAB = [
  L(0, 'utanfor', 'Utanför dig', 'Tänk att medvetandet inte bor i dig.', 'Det finns överallt, som radiovågor i luften.', { cam: [6.3, .07, .0, .10], pal: {} }),
  L(1, 'apparaten', 'Apparaten', 'En kropp. Fältet går rakt igenom den.', 'Rätt inställd drar den in fältet. Då tänds du.', { cam: [5.2, .08, .32, -.18], fit: 1.18, pal: {} }),
  L(2, 'ratten', 'Ratten', 'Dra i sidled.', undefined, { dial: 1, cam: [5.4, .17, .12, -.66], fit: 1.30, pal: { hor: '#5a6ad0' } }),
  L(3, 'felet', 'Felet', 'Din värld är bilden i apparaten.', 'Går den sönder störs bilden. Fältet är helt.', { cam: [5.2, .15, -.22, -.46], fit: 1.30, pal: { hor: '#6a62c8' } }),
  L(4, 'kontakten', 'Kontakten', 'Två apparater. Var sin värld.', 'Inställda lika får de samma.', { cam: [5.6, .17, 0, -.42], fit: 1.54, pal: { hor: '#7a66cc' } }),
  L(5, 'alla', 'Alla', 'Många apparater. Ett enda fält.', 'De tänds och de släcks. Fältet är kvar.', { cam: [8.4, .37, .35, -.62], hold: 4, pal: { hor: '#8c70cc', glow: .6, stars: .5 } })
]
// what the dial says at each station
export const DIAL = [
  ['Djup sömn', 'Nästan ingenting släpps igenom.'],
  ['Dröm', 'En annan kanal. Världen flyter.'],
  ['Vaken', 'En smal och skarp kanal. Du är på den nu.'],
  ['Stillhet', 'Alla kanaler på en gång. Ingen kant kvar.']
]
export const HISS = 'Bara brus.'
