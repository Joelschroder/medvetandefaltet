import { P } from '../answers/list.js'

// Nine crossroads in the journey. Each opens a dimension, and holds two places: one to the left (ut) and one to the right (in).
// They only show themselves once a step has been given attention, so whoever just walks on never has to choose.
// of: the step they belong to. role: the dimension. sign: what the star says. short: the idea in one line. The rest is as in the answers.
export const DIMENSIONS = { mojligheten: 'Tiden', blicken: 'Det osedda', materien: 'Sanden', livet: 'Andra sinnen', varlden: 'Under ytan', betraktaren: 'Hur det känns', du: 'Inåt', vaven: 'Tillsammans', gransen: 'Borta' }
const D = (id, of, side, title, sign, short, text, text2, o) => ({ id, of, side, title, sign, short, text, text2, role: DIMENSIONS[of], answer: 1, place: 1, hold: 3.6, fit: 1.6, ...o, pal: P(o.pal), pal2: o.pal2 && P({ ...o.pal, ...o.pal2 }) })

export const PLACES = [
  D('livslinjen', 'mojligheten', 'ut', 'Livslinjen', 'Allt finns redan', 'Hela livet finns, på en gång.', 'Du är här, i ett ögonblick av ditt liv.', 'Sett utifrån finns alla på en gång.',
    { cam: [6.2, .05, .15, -.30], cam2: [7.6, .10, .50, .42], cam3: [8.2, .10, -.28, .70], fit: 1.72, fit3: 1.95, hold: 4.4, pal: { mid: '#0a0c2a', hor: '#9a8cf0', glow: .5, a: '#4a50d8', b: '#ffd6c0', acc: '#ffc48a', line: '#a8a4ff', obj: '#9a90f0', stars: .6, lines: .6 } }),
  D('nuet', 'mojligheten', 'in', 'Nuet', 'Bara nu finns', 'Det enda som finns är det här ögonblicket.', 'Nyss är borta. Snart finns inte än.', 'Det enda som finns är det här.',
    { cam: [6.0, .06, -.10, -.20], cam2: [5.5, .03, .85, -.12], fit: 1.5, hold: 2.6, linger: 1.4, pal: { mid: '#0a1424', hor: '#8fa8c0', glow: .55, a: '#3f6a98', b: '#dcecff', acc: '#ffd2a0', line: '#9ab8d0', obj: '#8aa8c0', lines: .5, swell: .05 }, pal2: { mid: '#141832', hor: '#ffc49a', glow: .95, swell: .015, lines: .25 } }),

  D('bollen', 'blicken', 'ut', 'Bollen', 'Det du missar', 'Du ser bara det du letar efter.', 'Sex kastar en boll. Håll, och räkna kasten.', 'Någon gick rakt igenom. Såg du det?',
    { cam: [6.9, .16, .10, -.34], cam2: [6.4, .13, -.12, -.22], cam3: [7.4, .36, .25, -.45], fit: 1.72, hold: 7.2, linger: 5, pal: { top: '#010208', mid: '#070a1e', hor: '#7a88c8', glow: .34, a: '#3a4a98', b: '#ffe6c8', acc: '#ffc27a', line: '#8a9ad8', obj: '#ffb878', stars: .5, lines: .5, swell: .05 } }),
  D('stentradgarden', 'blicken', 'in', 'Stenträdgården', 'Femton stenar', 'Det finns alltid något du inte ser.', 'Femton stenar. Håll och dra, så går du runt.', 'En dyker upp. En annan försvinner.',
    { cam: [7.6, .17, -.34, -.62], cam2: [7.6, .17, .0, -.62], cam3: [9.2, 1.12, .0, -.9], fit: 2.72, fit3: 2.9, roam: .62, hold: 3.4, linger: 3, pal: { top: '#04060c', mid: '#141a26', hor: '#d8c8b0', glow: .55, deep: '#0a0c12', a: '#5a6a80', b: '#f0e8dc', acc: '#ffd9a0', line: '#c8c4bc', obj: '#c8b8a0', lines: 0, swell: 0 } }),

  D('klangen', 'materien', 'ut', 'Klangen', 'Ton blir form', 'En ton kan bli en form.', 'Håll, så börjar plattan sjunga. Dra, så byter den ton.', 'Ingen ritar mönstret. Sanden hittar det själv.',
    { cam: [6.2, .50, .0, -.15], cam2: [5.9, .66, .0, -.12], fit: 1.55, hold: 3.6, linger: 4, pal: { top: '#010206', mid: '#080a18', hor: '#b89a70', glow: .34, a: '#4a5a88', b: '#ffeed0', acc: '#ffcf8a', line: '#c8b898', obj: '#d0b080', lines: .5, swell: .05 } }),
  D('mandalan', 'materien', 'in', 'Mandalan', 'Lånad form', 'Allt fast är lånat en stund.', 'Håll, så växer den korn för korn.', 'Släpp, så sveps den bort.',
    { cam: [6.4, .70, .0, -.72], cam2: [6.0, .84, .0, -.74], cam3: [6.9, .42, .25, -.60], fit: 1.72, hold: 6.2, linger: .8, pal: { top: '#080306', mid: '#1e0e14', hor: '#ff9a50', glow: .62, deep: '#080306', a: '#8a4a38', b: '#ffe0b0', acc: '#ffb45a', line: '#ffb080', obj: '#ffa860', lines: .6, swell: .05 } }),

  D('fladdermusen', 'livet', 'ut', 'Fladdermusen', 'Ser med öronen', 'En värld av ekon.', 'Det är natt. Ropa, så svarar världen.', 'Hur känns det att vara den som hör?',
    { cam: [6.8, .04, .10, .38], cam2: [6.2, .06, -.22, .42], fit: 1.72, hold: 3.8, pal: { top: '#000103', mid: '#010308', hor: '#2a4a78', glow: .07, deep: '#010206', a: '#2a4a98', b: '#d0e8ff', acc: '#9fd0ff', line: '#5a88c0', obj: '#3a5a98', lines: .16, swell: .04 } }),
  D('blackfisken', 'livet', 'in', 'Bläckfisken', 'Tänker med armarna', 'Åtta armar som känner var för sig.', 'De flesta av dess nervceller sitter i armarna.', 'Är den en, eller många?',
    { cam: [6.6, .06, .30, -.05], cam2: [6.2, .02, .05, -.02], fit: 1.66, hold: 3.8, pal: { top: '#010610', mid: '#04182a', hor: '#3fa0b8', glow: .5, deep: '#020c16', a: '#1f78a0', b: '#ffd0b8', acc: '#ffa070', line: '#6fd0e0', obj: '#4fb0c8', lines: .8, swell: .09 } }),

  D('skogen', 'varlden', 'ut', 'Skogen', 'Trådar i jorden', 'Träden hänger ihop under marken.', 'En liten gran står i skuggan av en stor.', 'Under dem löper trådar av svamp.',
    { cam: [6.8, .03, .12, -.10], cam2: [9.4, .80, .48, -.9], cam3: [9.0, .74, .62, -.9], fit: 1.75, fit2: 2.5, hold: 4.6, linger: 4, pal: { top: '#01040a', mid: '#0a1a24', hor: '#e8a070', glow: .55, deep: '#020608', a: '#2a6a60', b: '#d8f0d0', acc: '#ffc27a', line: '#5a9a90', obj: '#4a8a78', stars: .5, lines: .3, swell: .03 }, pal2: { glow: .30, lines: .06 } }),
  D('valsangen', 'varlden', 'in', 'Valsången', 'En förfader', 'Någon sjunger där nere, och för maorierna är det en förfader.', 'Du är under ytan nu. Någon stor hänger stilla i mörkret.', 'Långt borta svarar någon.',
    { cam: [7.4, -.02, .25, .55], cam2: [8.0, -.03, -.12, .62], cam3: [7.4, .0, .0, .5], fit: 1.95, hold: 5.2, linger: 4, pal: { top: '#01121e', mid: '#02141f', hor: '#1f7a98', glow: .10, deep: '#01060c', a: '#1a6a8a', b: '#c8f0ff', acc: '#8fe0ff', line: '#5ab8d0', obj: '#3a98b8', lines: 0, swell: 0 } }),

  D('fargen', 'betraktaren', 'ut', 'Färgen', 'Ute eller inne?', 'Ljuset har ingen färg förrän någon ser det.', 'Vågorna har olika längd. Men de har ingen färg.', 'Färgen börjar i dig.',
    { cam: [6.8, .03, .0, .10], cam2: [7.2, .02, .0, .30], fit: 2.0, hold: 4.6, linger: 4, pal: { top: '#05060a', mid: '#12141c', hor: '#b8c0d0', glow: .5, a: '#7a8498', b: '#ffffff', acc: '#ffe8c8', line: '#b8c0d0', obj: '#a8b0c0', lines: .6, swell: .07 }, pal2: { top: '#040722', mid: '#1f1c58', hor: '#ff9858', a: '#5a4ae0', b: '#ffd0a0', acc: '#ffb070', line: '#8ab8ff', obj: '#ff9a80', glow: .8 } }),
  D('flojten', 'betraktaren', 'in', 'Flöjten', 'En längtan', 'Musiken väcker en längtan som inte finns i någon ton.', 'Den är skuren ur vassen. Håll och dra, så spelar du.', 'Vad är det du längtar till?',
    { cam: [6.8, .03, .10, .10], cam2: [7.0, .02, -.14, .24], fit: 1.75, hold: 3.8, linger: 3, pal: { top: '#04050f', mid: '#151333', hor: '#ffad6c', glow: .78, deep: '#06040a', a: '#8a5a68', b: '#ffe8c8', acc: '#ffbf78', line: '#e8b090', obj: '#d89a78', lines: .7, swell: .06 } }),

  D('tankarna', 'du', 'ut', 'Tankarna', 'I huvudet', 'De kommer av sig själva.', 'Du har inte bjudit in dem. De kommer ändå.', 'Vem är det som märker att det blir tyst?',
    { cam: [6.4, .05, .12, .12], cam2: [7.0, .03, .0, .28], fit: 1.62, hold: 4.2, pal: { mid: '#100c1e', hor: '#c08a90', glow: .5, a: '#7a5a98', b: '#ffe0cc', acc: '#ffc89a', line: '#d0a8b0', obj: '#b88a98', lines: 1.3, swell: .17 }, pal2: { top: '#010208', mid: '#04081c', hor: '#6a78c8', glow: .30, stars: 1, lines: .10, swell: .008 } }),
  D('andetaget', 'du', 'in', 'Andetaget', 'I kroppen', 'Luften är du, en liten stund.', 'Håll medan du andas in. Släpp när du andas ut.', 'Var slutar luften, och var börjar du?',
    { cam: [6.6, .04, .10, .36], cam2: [6.9, .03, -.08, .42], fit: 1.7, hold: 4.2, linger: .6, pal: { mid: '#08161a', hor: '#c8a878', glow: .5, a: '#3f8a78', b: '#ffeed0', acc: '#ffc98a', line: '#a8d0b0', obj: '#98b890', lines: .6 } }),

  D('maskinen', 'vaven', 'ut', 'Maskinen', 'Kan den vakna?', 'Den svarar som en människa.', 'Den lyssnar som du. Den svarar som du.', 'Är det någon därinne?',
    { cam: [6.4, .05, .0, -.12], cam2: [5.9, .03, .16, -.06], fit: 1.55, hold: 4.4, pal: { mid: '#080c22', hor: '#6a88e0', glow: .4, a: '#3a58d0', b: '#d0e4ff', acc: '#ffc48a', line: '#8aa8f0', obj: '#7090e0', lines: .5 } }),
  D('flocken', 'vaven', 'in', 'Flocken', 'Många som en', 'Ingen leder, och ändå rör de sig som en.', 'Tusentals fåglar. Ingen av dem leder.', 'Ändå rör de sig som en.',
    { cam: [7.2, .01, .10, .52], cam2: [7.0, .0, -.10, .56], fit: 1.72, hold: 4.4, pal: { top: '#050a1e', mid: '#241c3c', hor: '#ff9a68', glow: 1.0, a: '#8a5a90', b: '#ffe0c0', acc: '#ffb878', line: '#ffb89a', obj: '#d89080', lines: .7 } }),

  D('narkosen', 'gransen', 'ut', 'Narkosen', 'Timmar utan dig', 'Timmar går, men inte för dig.', 'Håll, och räkna baklänges.', 'Det är morgon. Var tog natten vägen?',
    { cam: [6.8, .03, .12, .22], cam2: [7.0, .02, .0, .42], cam3: [4.0, .22, .58, -.58], fit: 1.7, fit3: 1.4, hold: 8.2, linger: 5, pal: { top: '#01020a', mid: '#050a20', hor: '#5a78c8', glow: .28, a: '#3a58b8', b: '#e0e8ff', acc: '#cfe0ff', line: '#8aa8e8', obj: '#7a98e0', stars: 0, lines: .35, swell: .04 }, pal2: { top: '#0c1a3e', mid: '#31446f', hor: '#ffb87c', glow: .92, deep: '#0a1428', a: '#8a98c0', b: '#fff0dc', acc: '#ffd8a8', line: '#e0c8b0', obj: '#c0a890', lines: .5, swell: .03 } }),
  D('klardrommen', 'gransen', 'in', 'Klardrömmen', 'Vaken i drömmen', 'Du kan vakna mitt i drömmen.', 'Du sover. Allt verkar vanligt.', 'Nu vet du att du drömmer. Dra i havet.',
    { cam: [6.8, .03, .0, .25], cam2: [7.4, .02, .80, .72], cam3: [4.7, .27, -.22, -.62], fit: 1.7, fit2: 1.75, fit3: 1.62, hold: 4.4, linger: 4, pal: { top: '#06030f', mid: '#1c1038', hor: '#c080e8', glow: .55, deep: '#05030e', a: '#6a48d0', b: '#ffd8f0', acc: '#ffb8d8', line: '#c8a0ff', obj: '#a880f0', stars: .5, lines: 1.1, swell: .08 } })
]

// The last place of all. It belongs to no crossroads, and nobody sees it until every other star is lit.
// The sky is the map, as it looks from where you sit. Hold, and you go in through the back of your own head and look out.
export const HOME = { id: 'hemma', title: 'Hemma', role: 'Den sista stjärnan', short: 'Det var härifrån du såg alltihop.', text: 'Alla de här stjärnorna har du tänt.', text2: 'Det var härifrån du såg alltihop.',
  answer: 1, place: 1, home: 1, roam: .8, hold: 4.8, linger: 8, cam: [7.6, .035, .0, .95], cam2: [.02, -.15, .0, .08], cam3: [14, .20, .92, 1.5], fit: 1.5, fit2: .004, fit3: 4.6,
  pal: P({ top: '#01030c', mid: '#050d24', hor: '#5878c4', glow: .50, lines: .55, swell: .10, stars: .12, a: '#2f6bd8', b: '#ffe6c4', acc: '#ffd7a4', obj: '#7f9be0' }), pal2: P({ top: '#030720', mid: '#101638', hor: '#ffb284', glow: 1.15, deep: '#040814', line: '#ffd8b8', lines: .7, swell: .10, stars: .12, a: '#5a6ad0', b: '#ffe6c4', acc: '#ffd7a4', obj: '#d8a890' }) }
