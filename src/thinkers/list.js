import { P } from '../answers/list.js'

// From every answer two roads lead on, to two people who thought about it: one by looking outwards, one by looking inwards.
// of: the answer they belong to. side: 'ut' for research and philosophy, 'in' for spirit and poetry. role: who they were.
// The picture is always taken from an image of their own. short is that image in one line. pal2: the light once it has opened.
const T = (id, of, side, title, role, short, text, text2, o) => ({ id, of, side, title, role, short, text, text2, answer: 1, thinker: 1, hold: 3.6, fit: 1.55, ...o, pal: P(o.pal), pal2: o.pal2 && P({ ...o.pal, ...o.pal2 }) })

export const THINKERS = [
  T('cajal', 'hjarnan', 'ut', 'Cajal', 'Hjärnforskare, 1852 till 1934', 'Nervcellerna är själens fjärilar.', 'Han ritade hjärnans celler för hand.', 'Och kallade dem själens fjärilar.',
    { cam: [6.0, .04, .12, .12], cam2: [6.5, .02, -.12, .20], pal: { mid: '#0b0d20', hor: '#c79a78', glow: .34, a: '#7f6a9a', b: '#ffe2bd', acc: '#ffc07a', line: '#cbb29a', obj: '#c8a07c', lines: .5 } }),
  T('dickinson', 'hjarnan', 'in', 'Dickinson', 'Poet, 1830 till 1886', 'Hjärnan är vidare än himlen.', 'Hjärnan är vidare än himlen.', 'Den rymmer himlen, och dig bredvid.',
    { cam: [5.6, .03, 1.18, .10], cam2: [5.0, .02, 1.02, .14], fit: 1.35, pal: { mid: '#0a1236', hor: '#e8a0b0', glow: .6, a: '#4a62c8', b: '#ffd9e0', acc: '#ffc4a0', line: '#a9b4f0', obj: '#c89ac0', stars: 1, lines: .5 }, pal2: { top: '#010208', mid: '#04060f', hor: '#8a6a90', glow: .22, stars: 0 } }),

  T('penrose', 'kvanterna', 'ut', 'Penrose', 'Matematiker och fysiker, född 1931', 'Att förstå är mer än att räkna.', 'Två bitar räcker till ett golv utan slut.', 'Mönstret upprepas aldrig i jämn takt.',
    { cam: [6.4, .34, .2, -.62], cam2: [7.2, .62, .5, -.9], fit: 1.7, pal: { mid: '#0a0a26', hor: '#7c86f0', glow: .4, a: '#4a50d8', b: '#cfd6ff', acc: '#ffc98a', line: '#98a4ff', obj: '#7c86f0', lines: .25, swell: .04 } }),
  T('bohm', 'kvanterna', 'in', 'Bohm', 'Fysiker, 1917 till 1992', 'Allt ligger invikt i allt.', 'Bläcket är utrört och borta.', 'Rör tillbaka, och formen finns igen.',
    { hold: 5, cam: [6.4, .13, .1, .04], cam2: [6.0, .06, .3, .02], pal: { mid: '#081424', hor: '#6fb0d8', glow: .45, a: '#2f78b8', b: '#d0ecff', acc: '#ffcf9a', line: '#86c4ea', obj: '#6fb0e0', lines: .5 } }),

  T('blackmore', 'illusionen', 'ut', 'Blackmore', 'Psykolog, född 1951', 'Ljuset är tänt bara när du tittar.', 'Är lampan i kylskåpet alltid tänd?', 'Den är tänd varje gång du tittar efter.',
    { cam: [6.4, .03, .28, -.05], cam2: [6.0, .03, .10, -.05], hold: 2.6, pal: { top: '#010206', mid: '#050a16', hor: '#7fa8c8', glow: .22, a: '#3f6a98', b: '#e8f4ff', acc: '#ffe3b8', line: '#8fb8d8', obj: '#a8c8e0', lines: .45 } }),
  T('nagasena', 'illusionen', 'in', 'Nagasena', 'Buddhistisk munk, för 2 000 år sedan', 'Det finns ingen vagn, bara delar.', 'Är hjulen vagnen? Är axeln det?', 'Delarna finns. Vagnen är ett namn.',
    { cam: [6.8, .13, .72, -.32], cam2: [7.6, .16, 1.0, -.10], fit: 1.75, pal: { mid: '#160c1c', hor: '#e89a6a', glow: .6, a: '#a05a80', b: '#ffd9a8', acc: '#ffb964', line: '#f0b48a', obj: '#e8a070', lines: .6 } }),

  T('fechner', 'gnistan', 'ut', 'Fechner', 'Fysiker och psykolog, 1801 till 1887', 'Blommorna har ett eget ljus.', 'Efter år i mörker gick han ut i sin trädgård.', 'Blommorna lyste inifrån.',
    { cam: [5.6, .10, .2, -.45], cam2: [5.2, .14, .42, -.42], fit: 1.5, pal: { top: '#010206', mid: '#040a14', hor: '#3f6a80', glow: .22, a: '#2a5a68', b: '#c8f0d0', acc: '#ffc9a0', line: '#5f9aa0', obj: '#6fb09a', lines: .3 }, pal2: { mid: '#0a1826', hor: '#f0a890', glow: .55 } }),
  T('hildegard', 'gnistan', 'in', 'Hildegard', 'Abbedissa och tonsättare, 1098 till 1179', 'Samma eld brinner i allt som lever.', 'Hon såg en eld som ger liv.', 'Den glänser i vattnet, i gräset och i stjärnorna.',
    { cam: [6.8, .02, 0, .30], cam2: [7.2, .02, .16, .32], fit: 1.72, pal: { mid: '#0c1408', hor: '#e0803a', glow: .5, a: '#3f8a4a', b: '#ffe0a0', acc: '#ff9a48', line: '#a8d08a', obj: '#e09050', stars: .6, lines: .6 } }),

  T('massimini', 'helheten', 'ut', 'Massimini', 'Hjärnforskare i vår tid', 'Knacka på hjärnan och lyssna på ekot.', 'Knacka på en sovande hjärna. Ekot dör genast.', 'I en vaken hjärna går det runt och runt.',
    { cam: [5.6, .14, .85, .12], cam2: [5.3, .16, 1.25, .12], fit: 1.45, pal: { mid: '#0a0c24', hor: '#7a88f0', glow: .4, a: '#4656d8', b: '#d8e0ff', acc: '#ffbe80', line: '#98a6ff', obj: '#8a94f0', lines: .6 } }),
  T('fazang', 'helheten', 'in', 'Fazang', 'Buddhistisk munk, 643 till 712', 'Allt speglas i allt.', 'En lampa mellan speglar.', 'I varje spegel finns alla de andra.',
    { cam: [6.8, .05, .0, .20], cam2: [6.3, .04, .24, .20], fit: 1.6, pal: { top: '#020206', mid: '#080610', hor: '#c88a50', glow: .3, a: '#a0703f', b: '#ffe2b0', acc: '#ffc070', line: '#e0b080', obj: '#e8a860', lines: .4 } }),

  T('avicenna', 'sjalen', 'ut', 'Avicenna', 'Läkare och filosof, 980 till 1037', 'Utan sinnen vet du ändå att du finns.', 'Tänk dig svävande. Du ser inget och känner inget.', 'Ändå vet du att du finns.',
    { cam: [6.6, .02, .3, .34], cam2: [6.0, .0, .0, .42], fit: 1.6, hold: 4.2, pal: { mid: '#0c1630', hor: '#9ab8e8', glow: .7, a: '#5a7ac8', b: '#ffe8cc', acc: '#ffd6a0', line: '#a8c0f0', obj: '#a0b8e8', stars: .9, lines: .8 }, pal2: { top: '#000001', mid: '#000002', deep: '#000001', hor: '#0a0c14', glow: .03, lines: 0, stars: 0, obj: '#1a1612' } }),
  T('teresa', 'sjalen', 'in', 'Teresa', 'Nunna och mystiker, 1515 till 1582', 'Själen är ett slott av kristall.', 'Själen är ett slott av klar kristall.', 'Längst in finns ljuset.',
    { cam: [7.4, .16, .3, .05], cam2: [5.2, .10, .75, .10], fit: 1.7, hold: 4.2, pal: { mid: '#0c1030', hor: '#b0a0f0', glow: .5, a: '#6a68d8', b: '#ffe6d0', acc: '#ffd2a0', line: '#b8b4ff', obj: '#b8a8f0', stars: .5, lines: .6 } }),

  T('james', 'mottagaren', 'ut', 'James', 'Psykolog, 1842 till 1910', 'Hjärnan är färgat glas.', 'Livet är som en kupol av färgat glas.', 'Utanför är ljuset vitt, och bara ett.',
    { cam: [6.9, .04, .1, .22], cam2: [6.6, .02, .32, .24], fit: 1.66, pal: { top: '#020208', mid: '#0a0818', hor: '#8a70c8', glow: .3, a: '#6050b8', b: '#ffe0d0', acc: '#ffc890', line: '#a898e0', obj: '#a088d8', lines: .5 }, pal2: { mid: '#1a1c34', hor: '#fff0e0', glow: .85 } }),
  T('blake', 'mottagaren', 'in', 'Blake', 'Poet och konstnär, 1757 till 1827', 'Vi ser världen genom springor i en grotta.', 'Människan ser genom smala springor i sin grotta.', 'Tvätta dörren ren, och allt är oändligt.',
    { cam: [6.2, .05, .0, .12], cam2: [6.8, .05, .07, .20], fit: 1.55, pal: { top: '#010104', mid: '#030308', hor: '#e8a060', glow: .1, a: '#a06a48', b: '#ffe0b0', acc: '#ffb868', line: '#c89070', obj: '#d89860', lines: .25 }, pal2: { mid: '#0c1030', hor: '#f0a880', glow: .7, stars: 1, lines: .8 } }),

  T('jung', 'oarna', 'ut', 'Jung', 'Psykiater, 1875 till 1961', 'Vi är blommor på samma rot.', 'Blomman vi ser vissnar.', 'Roten finns kvar.',
    { cam: [5.9, .14, .15, .62], cam2: [7.0, .02, .30, -.02], fit: 1.68, hold: 4.2, pal: { mid: '#0a1420', hor: '#d88aa0', glow: .5, a: '#4f7a78', b: '#ffd8d8', acc: '#ffc080', line: '#90b8b0', obj: '#c890a0', lines: .5 } }),
  T('tagore', 'oarna', 'in', 'Tagore', 'Poet, 1861 till 1941', 'Samma ström går genom allt.', 'Strömmen som går i dina ådror', 'går genom gräset, bladen och vågorna.',
    { cam: [6.6, .12, .2, -.25], cam2: [7.4, .16, .5, -.32], fit: 1.65, pal: { mid: '#06181c', hor: '#f0b070', glow: .55, a: '#2f8a78', b: '#ffeab8', acc: '#ffb85c', line: '#8ad8b8', obj: '#8ac8a0', lines: .7 } }),

  T('schopenhauer', 'virveln', 'ut', 'Schopenhauer', 'Filosof, 1788 till 1860', 'Dropparna faller, regnbågen står stilla.', 'Dropparna byts ut hela tiden.', 'Regnbågen står stilla.',
    { cam: [7.4, .06, .10, .44], cam2: [7.2, .03, .0, .40], fit: 1.75, pal: { mid: '#0a1a30', hor: '#a8c8e8', glow: .5, a: '#3f80b8', b: '#e8f6ff', acc: '#ffd8a0', line: '#a0d0f0', obj: '#a0c8e8', swell: .11, lines: .9 } }),
  T('shankara', 'virveln', 'in', 'Shankara', 'Filosof i Indien, 700-talet', 'Rymden i krukan är samma som utanför.', 'Rymden i krukan ser ut att vara krukans egen.', 'Krukan går sönder. Rymden är hel.',
    { cam: [5.9, .16, .2, -.36], cam2: [6.6, .10, .45, -.10], fit: 1.6, hold: 4, pal: { mid: '#140c14', hor: '#d88058', glow: .5, a: '#8a5a90', b: '#ffdcb0', acc: '#ffa860', line: '#e0a888', obj: '#d89068', lines: .5 }, pal2: { mid: '#0c0c24', hor: '#8f80d8', stars: 1 } }),

  T('schrodinger', 'lyktan', 'ut', 'Schrödinger', 'Fysiker, 1887 till 1961', 'Ett berg, sett från två dalar.', 'Två dalar, och i var och en sitt eget berg.', 'Det var samma topp.',
    { cam: [7.6, .07, .0, .24], cam2: [7.4, .09, .10, .22], fit: 1.8, hold: 4.2, pal: { mid: '#10142c', hor: '#c8a0c8', glow: .5, a: '#5a6ac8', b: '#ffe0d0', acc: '#ffb888', line: '#a8b4f0', obj: '#b0a0d8', stars: .5, lines: .5 }, pal2: { mid: '#1a1a38', hor: '#ffc090', glow: .85 } }),
  T('eckhart', 'lyktan', 'in', 'Eckhart', 'Munk och mystiker, omkring 1260 till 1328', 'Ögat som ser och ögat som blir sett är ett.', 'Ögat jag ser Gud med', 'är samma öga som Gud ser mig med.',
    { cam: [6.6, .02, .0, .20], fit: 1.6, hold: 4, pal: { mid: '#0c0c20', hor: '#c89858', glow: .4, a: '#6a68b8', b: '#ffe4b8', acc: '#ffc070', line: '#c0a888', obj: '#c8a070', stars: .4, lines: .5 } }),

  T('uexkull', 'skarmen', 'ut', 'Uexküll', 'Biolog, 1864 till 1944', 'Varje djur bor i sin egen bubbla.', 'Runt varje varelse finns en såpbubbla.', 'I varje bubbla är ängen en ny värld.',
    { cam: [6.6, .10, .2, -.18], cam2: [5.6, .08, .50, -.22], fit: 1.65, pal: { mid: '#0c1a28', hor: '#e8c0a0', glow: .5, a: '#4a8a9a', b: '#ffeed8', acc: '#ffd0a0', line: '#a0d0c8', obj: '#a8c8b8', lines: .5 } }),
  T('zhuangzi', 'skarmen', 'in', 'Zhuangzi', 'Daoistisk tänkare, 300-talet f.Kr.', 'Drömmer du fjärilen, eller drömmer den dig?', 'Zhuangzi drömde att han var en fjäril.', 'Eller drömmer fjärilen att den är han?',
    { cam: [6.4, .04, .15, .10], cam2: [6.8, .06, -.15, .26], fit: 1.66, hold: 4, pal: { mid: '#0a1030', hor: '#a090f0', glow: .45, a: '#5a58d8', b: '#ffd0f0', acc: '#ffc090', line: '#b0a8ff', obj: '#b0a0f0', stars: .6, lines: .6 } }),

  T('sagan', 'cirkeln', 'ut', 'Sagan', 'Astronom, 1934 till 1996', 'Genom oss ser universum sig självt.', 'Du är gjord av stjärnstoff.', 'Genom dig ser universum sig självt.',
    { cam: [7.4, .06, .1, .10], cam2: [6.4, .02, .32, .22], fit: 1.7, hold: 4.4, pal: { mid: '#08091c', hor: '#7a70d0', glow: .35, a: '#4a50c8', b: '#ffd8c0', acc: '#ffb070', line: '#9a98f0', obj: '#9a88e0', stars: 1, lines: .5 } }),
  T('ibnarabi', 'cirkeln', 'in', 'Ibn Arabi', 'Mystiker och poet, 1165 till 1240', 'Världen är en spegel som du gör blank.', 'Världen var som en spegel utan glans.', 'Människan gör den blank.',
    { cam: [6.8, .03, .0, .26], cam2: [6.5, .03, .24, .26], fit: 1.66, hold: 4, pal: { mid: '#0a1020', hor: '#7ab0b8', glow: .35, a: '#3f7a88', b: '#ffe8c0', acc: '#ffcc80', line: '#90c0c0', obj: '#90b8b8', lines: .5 }, pal2: { hor: '#f0c080', glow: .6 } })
]

// The last place: all of them in one ring, and the threads between them.
export const MEETING = {
  id: 'samtalet', title: 'Samtalet', text: 'De levde under 2 300 år. Rör vid en av dem.', answer: 1, ask: 1, meet: 1, cam: [7.8, .46, .12, -.62], fit: 2.02,
  pal: P({ mid: '#080a1c', hor: '#c89a78', glow: .45, a: '#4a5cc0', b: '#ffdcb4', acc: '#ffc080', line: '#a8a8e0', obj: '#c0a090', stars: .8, lines: .5 })
}

// read: the first one read, met or used the second, and it is documented on a card. same: the same thought or image, far apart. Then how each tells it.
export const THREADS = [
  ['schrodinger', 'schopenhauer', 'read', 'Läste Schopenhauer.', 'Lästes av Schrödinger.'],
  ['schrodinger', 'shankara', 'read', 'Läste om Shankara.', 'Lästes av Schrödinger, 1 200 år senare.'],
  ['penrose', 'schrodinger', 'read', 'Skrev förord till Schrödinger.', 'Fick ett förord av Penrose.'],
  ['james', 'fechner', 'read', 'Skrev förord till Fechner.', 'Fick ett förord av James.'],
  ['jung', 'james', 'read', 'Träffade James år 1909.', 'Träffade Jung år 1909.'],
  ['jung', 'hildegard', 'read', 'Läste Hildegard.', 'Lästes av Jung, 750 år senare.'],
  ['eckhart', 'avicenna', 'read', 'Läste Avicenna.', 'Lästes av Eckhart.'],
  ['schopenhauer', 'shankara', 'read', 'Läste samma skrifter som Shankara.', 'Läste samma skrifter som Schopenhauer.'],
  ['tagore', 'shankara', 'read', 'Växte upp med samma skrifter som Shankara.', 'Läste samma skrifter som Tagore.'],
  ['massimini', 'cajal', 'same', 'Lyssnar på cellerna som Cajal ritade.', 'Ritade cellerna som Massimini lyssnar på.'],
  ['cajal', 'zhuangzi', 'same', 'Såg fjärilar, precis som Zhuangzi.', 'Såg en fjäril, precis som Cajal.'],
  ['dickinson', 'blake', 'same', 'Såg det oändliga i människan, som Blake.', 'Såg det oändliga, som Dickinson.'],
  ['bohm', 'fazang', 'same', 'Allt finns i allt, precis som hos Fazang.', 'Allt finns i allt, precis som hos Bohm.'],
  ['blackmore', 'nagasena', 'same', 'Letade efter någon därinne, som Nagasena.', 'Hittade ingen därinne, som Blackmore.'],
  ['fazang', 'teresa', 'same', 'Ett ljus i mitten, som hos Teresa.', 'Ett ljus i mitten, som hos Fazang.'],
  ['uexkull', 'blake', 'same', 'Var och en i sin värld, som hos Blake.', 'Var och en i sin värld, som hos Uexküll.'],
  ['sagan', 'ibnarabi', 'same', 'Världen vill bli sedd, som hos Ibn Arabi.', 'Världen vill bli sedd, som hos Sagan.'],
  ['ibnarabi', 'eckhart', 'same', 'Den som ser blir sedd, som hos Eckhart.', 'Den som ser blir sedd, som hos Ibn Arabi.'],
  ['tagore', 'hildegard', 'same', 'Ett enda liv i allt, som hos Hildegard.', 'Ett enda liv i allt, som hos Tagore.'],
  ['sagan', 'tagore', 'same', 'Du är gjord av samma som allt, som hos Tagore.', 'Du är gjord av samma som allt, som hos Sagan.']
]
export const SIDES = { ut: ['Forskning', '#a4c8ff'], in: ['Andligt', '#ffd08c'] }
export const roads = id => THINKERS.filter(t => t.of === id)
