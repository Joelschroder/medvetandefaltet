import { P } from '../answers/list.js'

// Four crossroads in the journey, one in each of its parts. Each opens a dimension, and holds two places: one to the left (ut) and one to the right (in).
// They only show themselves once a step has been given attention, so whoever just walks on never has to choose.
// of: the step they belong to. role: the dimension. sign: what the star says. short: the idea in one line. The rest is as in the answers.
export const DIMENSIONS = { mojligheten: 'Tiden', livet: 'Andra sinnen', du: 'Inåt', vaven: 'Tillsammans' }
const D = (id, of, side, title, sign, short, text, text2, o) => ({ id, of, side, title, sign, short, text, text2, role: DIMENSIONS[of], answer: 1, place: 1, hold: 3.6, fit: 1.6, ...o, pal: P(o.pal), pal2: o.pal2 && P({ ...o.pal, ...o.pal2 }) })

export const PLACES = [
  D('livslinjen', 'mojligheten', 'ut', 'Livslinjen', 'Allt finns redan', 'Hela livet finns, på en gång.', 'Du är här, i ett ögonblick av ditt liv.', 'Sett utifrån finns alla på en gång.',
    { cam: [6.2, .05, .15, -.30], cam2: [7.6, .10, .50, .42], fit: 1.72, hold: 4.4, pal: { mid: '#0a0c2a', hor: '#9a8cf0', glow: .5, a: '#4a50d8', b: '#ffd6c0', acc: '#ffc48a', line: '#a8a4ff', obj: '#9a90f0', stars: .6, lines: .6 } }),
  D('nuet', 'mojligheten', 'in', 'Nuet', 'Bara nu finns', 'Det enda som finns är det här ögonblicket.', 'Nyss är borta. Snart finns inte än.', 'Det enda som finns är det här.',
    { cam: [6.0, .06, -.10, -.20], cam2: [5.5, .03, .85, -.12], fit: 1.5, hold: 2.6, linger: 1.4, pal: { mid: '#0a1424', hor: '#8fa8c0', glow: .55, a: '#3f6a98', b: '#dcecff', acc: '#ffd2a0', line: '#9ab8d0', obj: '#8aa8c0', lines: .5, swell: .05 }, pal2: { mid: '#141832', hor: '#ffc49a', glow: .95, swell: .015, lines: .25 } }),

  D('fladdermusen', 'livet', 'ut', 'Fladdermusen', 'Ser med öronen', 'En värld av ekon.', 'Det är natt. Ropa, så svarar världen.', 'Hur känns det att vara den som hör?',
    { cam: [6.8, .04, .10, .38], cam2: [6.2, .06, -.22, .42], fit: 1.72, hold: 3.8, pal: { top: '#000103', mid: '#010308', hor: '#2a4a78', glow: .07, deep: '#010206', a: '#2a4a98', b: '#d0e8ff', acc: '#9fd0ff', line: '#5a88c0', obj: '#3a5a98', lines: .16, swell: .04 } }),
  D('blackfisken', 'livet', 'in', 'Bläckfisken', 'Tänker med armarna', 'Åtta armar som känner var för sig.', 'De flesta av dess nervceller sitter i armarna.', 'Är den en, eller många?',
    { cam: [6.6, .06, .30, -.05], cam2: [6.2, .02, .05, -.02], fit: 1.66, hold: 3.8, pal: { top: '#010610', mid: '#04182a', hor: '#3fa0b8', glow: .5, deep: '#020c16', a: '#1f78a0', b: '#ffd0b8', acc: '#ffa070', line: '#6fd0e0', obj: '#4fb0c8', lines: .8, swell: .09 } }),

  D('tankarna', 'du', 'ut', 'Tankarna', 'I huvudet', 'De kommer av sig själva.', 'Du har inte bjudit in dem. De kommer ändå.', 'Vem är det som märker att det blir tyst?',
    { cam: [6.4, .05, .12, .12], cam2: [7.0, .03, .0, .28], fit: 1.62, hold: 4.2, pal: { mid: '#100c1e', hor: '#c08a90', glow: .5, a: '#7a5a98', b: '#ffe0cc', acc: '#ffc89a', line: '#d0a8b0', obj: '#b88a98', lines: 1.3, swell: .17 }, pal2: { top: '#010208', mid: '#04081c', hor: '#6a78c8', glow: .30, stars: 1, lines: .10, swell: .008 } }),
  D('andetaget', 'du', 'in', 'Andetaget', 'I kroppen', 'Luften är du, en liten stund.', 'Håll medan du andas in. Släpp när du andas ut.', 'Var slutar luften, och var börjar du?',
    { cam: [6.6, .04, .10, .36], cam2: [6.9, .03, -.08, .42], fit: 1.7, hold: 4.2, linger: .6, pal: { mid: '#08161a', hor: '#c8a878', glow: .5, a: '#3f8a78', b: '#ffeed0', acc: '#ffc98a', line: '#a8d0b0', obj: '#98b890', lines: .6 } }),

  D('maskinen', 'vaven', 'ut', 'Maskinen', 'Kan den vakna?', 'Den svarar som en människa.', 'Den lyssnar som du. Den svarar som du.', 'Är det någon därinne?',
    { cam: [6.4, .05, .0, -.12], cam2: [5.9, .03, .16, -.06], fit: 1.55, hold: 4.4, pal: { mid: '#080c22', hor: '#6a88e0', glow: .4, a: '#3a58d0', b: '#d0e4ff', acc: '#ffc48a', line: '#8aa8f0', obj: '#7090e0', lines: .5 } }),
  D('flocken', 'vaven', 'in', 'Flocken', 'Många som en', 'Ingen leder, och ändå rör de sig som en.', 'Tusentals fåglar. Ingen av dem leder.', 'Ändå rör de sig som en.',
    { cam: [7.2, .01, .10, .52], cam2: [7.0, .0, -.10, .56], fit: 1.72, hold: 4.4, pal: { top: '#050a1e', mid: '#241c3c', hor: '#ff9a68', glow: 1.0, a: '#8a5a90', b: '#ffe0c0', acc: '#ffb878', line: '#ffb89a', obj: '#d89080', lines: .7 } })
]
