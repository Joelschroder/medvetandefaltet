// Twelve answers to one question: where does consciousness come from?
// Every answer is told with the same means: the same person, the same light. Only where the light comes from changes.
// text2 is what the words turn into once you have held. school is what the idea is usually called, short is the idea in one line.
// cam as in the journey. cam2: where the camera goes while the answer opens. hold: seconds to open. doubtAt: how open it stands while the objection is told.
export const P = (o) => ({ top: '#01030a', mid: '#050d22', hor: '#6b93e0', glow: .7, deep: '#02060f', line: '#6fa3f5', a: '#2f6bd8', b: '#a9d0ff', acc: '#ffb35e', obj: '#5d8fe6', key: '#fff0dc', swell: .08, lines: 1, stars: 0, expo: 1, lift: 0, ...o })

export const QUESTION = {
  id: 'svaren', title: 'Var finns medvetandet?', text: 'Samma ljus, tolv svar. Rör vid en stjärna.', answer: 1, ask: 1, cam: [6.3, .05, 0, .02], fit: 1.62,
  pal: P({ mid: '#060a1c', hor: '#7f8fd8', glow: .55, a: '#3f5fc8', b: '#ffd9b0', line: '#8fa3f0', obj: '#8a94e0', lines: .7, stars: .6 })
}

export const ANSWERS = [
  { id: 'hjarnan', title: 'Hjärnan', school: 'Materialism', short: 'Hjärnan skapar det.', text: 'Nervceller som blinkar. Ingen av dem vet något.', text2: 'Tillsammans tänder de dig.',
    cam: [5.0, .07, 1.02, .04], cam2: [4.7, .05, .80, .06], fit: 1.18,
    pal: P({ mid: '#050a1e', hor: '#5f86e8', glow: .5, a: '#2c55d0', b: '#9fc6ff', acc: '#ffb061', obj: '#5a80ea', lines: .7 }) },

  { id: 'kvanterna', title: 'Kvanterna', school: 'Orch OR', short: 'Kvantvågor i nervcellerna.', text: 'Djupt inne i nervcellen finns små rör.', text2: 'Varje gång vågen faller föds ett ögonblick.',
    cam: [5.2, .12, .98, .0], cam2: [4.7, .07, 1.10, .0], fit: 1.22, doubtAt: .75, hold: 3.6,
    pal: P({ top: '#02020c', mid: '#0a0a28', hor: '#6f78f0', glow: .5, a: '#4048d8', b: '#a9c4ff', acc: '#ffc27a', line: '#8f9bff', obj: '#6a78f0', lines: .6 }) },

  { id: 'illusionen', title: 'Illusionen', school: 'Illusionism', short: 'Det bara verkar finnas.', text: 'Någon verkar lysa därinne.', text2: 'Från sidan finns där ingen.',
    cam: [5.9, .05, 0, -.02], cam2: [7.4, .13, 1.28, .05], fit: 1.5, doubtAt: 0, hold: 3.4,
    pal: P({ mid: '#0a0c20', hor: '#8c90d0', glow: .5, a: '#4a58b8', b: '#cfd8ff', acc: '#ffbe84', line: '#9aa6e8', obj: '#a7a4d8', lines: .5 }) },

  { id: 'gnistan', title: 'Gnistan', school: 'Panpsykism', short: 'Allt har lite av det.', text: 'Varje korn har en gnista.', text2: 'I dig lyser de som en.',
    cam: [6.7, .09, .32, .30], fit: 1.86, hold: 3.4,
    pal: P({ top: '#02060c', mid: '#07141f', hor: '#58a8a8', glow: .6, a: '#2f7f9a', b: '#d8f0c8', acc: '#ffc873', line: '#7fd0c8', obj: '#6fc0a8', key: '#fff2d8', stars: .8, lines: .6 }) },

  { id: 'helheten', title: 'Helheten', school: 'Integrerad information', short: 'Det är när allt hänger ihop.', text: 'Delar för sig är mörka.', text2: 'När allt hänger ihop tänds ljuset.',
    cam: [5.4, .12, .2, 0], fit: 1.5, hold: 3.6,
    pal: P({ mid: '#0c0a22', hor: '#9a7cf0', glow: .5, a: '#5a44d8', b: '#ffd6b0', acc: '#ffbe78', line: '#a890ff', obj: '#a08cf0', lines: .7 }) },

  { id: 'sjalen', title: 'Själen', school: 'Dualism', short: 'En ande bor i kroppen.', text: 'En kropp. Och någon som bor i den.', text2: 'Två världar, en tråd emellan.',
    cam: [6.2, .04, .18, .0], cam2: [8.3, .02, .30, .72], fit: 1.5, hold: 3.4,
    pal: P({ mid: '#081024', hor: '#7a9ce0', glow: .55, a: '#4a6fd0', b: '#ffe4c0', acc: '#ffcf96', line: '#8fb0f0', obj: '#9ab0e8', lines: .7 }) },

  { id: 'mottagaren', title: 'Mottagaren', school: 'Filterteorin', short: 'Hjärnan tar emot det.', text: 'Hjärnan gör inte ljuset. Den tar emot det.', text2: 'Öppna den, och allt strömmar in.',
    cam: [7.2, .02, .16, .52], cam2: [7.6, .0, .06, .56], fit: 1.75, hold: 3.8, doubtAt: .15,
    pal: P({ mid: '#0a0c26', hor: '#b08ce8', glow: .5, a: '#5a4ad8', b: '#ffd8a8', acc: '#ffc27c', line: '#b49cff', obj: '#a894f0', lines: .7, stars: .5 }) },

  { id: 'oarna', title: 'Öarna', school: 'Det gemensamma djupet', short: 'Vi hänger ihop under ytan.', text: 'Vi ser ut som öar.', text2: 'Under ytan är vi samma berg.',
    cam: [8.6, .30, .5, -1.5], cam2: [8.4, .34, .66, -2.0], fit: 1.9, water: 'isles', hold: 4,
    pal: P({ top: '#040818', mid: '#14183a', hor: '#e09a88', glow: .9, deep: '#030a16', a: '#4a6ac0', b: '#ffd2a0', acc: '#ffb768', line: '#9fb8f0', obj: '#e8a888', stars: .5, swell: .05, lines: .8 }) },

  { id: 'virveln', title: 'Virveln', school: 'Analytisk idealism', short: 'Det finns bara ett, och du är en virvel i det.', text: 'Du är en virvel i ett hav.', text2: 'När den stillnar är havet kvar.',
    cam: [7.0, .30, .3, -.62], cam2: [7.6, .20, .5, -.55], fit: 1.7, water: 'whirl', hold: 4,
    pal: P({ mid: '#04142a', hor: '#5cc0e0', glow: .6, deep: '#020c18', a: '#1f86c8', b: '#c8f4ff', acc: '#ffd09a', line: '#7fe0ff', obj: '#5ac4e8', swell: .07, lines: 1.5 }) },

  { id: 'lyktan', title: 'Lyktan', school: 'Ett enda jag', short: 'Samma ljus ser genom alla ögon.', text: 'Varje öga tror att ljuset är dess eget.', text2: 'Det är ett enda ljus.',
    cam: [5.8, .10, .1, .02], fit: 1.55, hold: 3.4,
    pal: P({ top: '#030206', mid: '#0b0610', hor: '#c8703f', glow: .34, deep: '#060308', a: '#b0603f', b: '#ffe0b8', acc: '#ffbe74', line: '#e8a880', obj: '#e89a5c', lines: .6 }) },

  { id: 'skarmen', title: 'Skärmen', school: 'Gränssnittsteorin', short: 'Världen är ikoner på en skärm.', text: 'Det du ser är en bild.', text2: 'Bakom den finns något helt annat.',
    cam: [5.6, .03, -.1, .06], cam2: [5.3, .06, -.42, .06], fit: 1.5, hold: 3.6,
    pal: P({ mid: '#0a0a24', hor: '#7c84f0', glow: .4, a: '#4a50e0', b: '#ffc8e0', acc: '#ffb084', line: '#a0a8ff', obj: '#c894e0', lines: .6 }) },

  { id: 'cirkeln', title: 'Cirkeln', school: 'Det deltagande universum', short: 'Universum blir till när det blir sett.', text: 'Universum växte fram till ett öga.', text2: 'Och ögat gav universum form.',
    cam: [6.0, .05, .22, .02], fit: 1.55, hold: 4.2,
    pal: P({ mid: '#0a0c22', hor: '#8f9cf0', glow: .45, a: '#4a5ce0', b: '#ffe0b8', acc: '#ffc07a', line: '#9fb0ff', obj: '#8f9cff', stars: .8, lines: .6 }) }
].map(a => ({ answer: 1, ...a }))

// In four families, from "matter first" to "consciousness first".
export const FAMILIES = [
  ['Ur materien', ['hjarnan', 'kvanterna', 'illusionen']],
  ['I materien', ['gnistan', 'helheten']],
  ['Utifrån', ['sjalen', 'mottagaren']],
  ['Före materien', ['oarna', 'virveln', 'lyktan', 'skarmen', 'cirkeln']]
]
