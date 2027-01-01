import { QUESTION, ANSWERS } from './answers/list.js'
import { THINKERS, MEETING } from './thinkers/list.js'
import { LAB } from './lab/list.js'
import { PLACES, HOME } from './dimensions/list.js'

// The journey. Few words, one idea per step. text2 is what the words turn into once you have given the step your attention.
// cam: [distance, pitch, yaw, targetY]. fit: half-width that must stay in view on narrow screens.
const P = (o) => ({ top: '#01030a', mid: '#050d22', hor: '#6b93e0', glow: .7, deep: '#02060f', line: '#6fa3f5', a: '#2f6bd8', b: '#a9d0ff', acc: '#ffb35e', obj: '#5d8fe6', key: '#fff0dc', swell: .10, lines: 1, stars: 0, expo: 1, lift: 0, ...o })
// the light everything returns to
const dawn = { top: '#22356e', mid: '#a8687f', hor: '#ffc07e', glow: 5.5, deep: '#2a2038', a: '#ff9f8a', b: '#fff0d8', line: '#ffe6cf', obj: '#ffb58c', swell: .16, lines: 1.3, expo: 1.0 }
const DAWN = P(dawn), MORNING = P({ ...dawn, glow: 1.5, lines: 1, expo: .86 }) // the sun is up: the light evens out, and words can be read against it

export const CHAPTERS = [
  { id: 'start', title: 'Medvetandefältet', cam: [6.5, .10, 0, -.75], sea: 1, pal: P({ hor: '#5878c4', glow: .55, lines: .55, swell: .12, stars: .5 }) },

  { id: 'faltet', title: 'Fältet', text: 'Före allt annat finns medvetandet.', cam: [6.4, .13, .5, -.62], sea: 1, flow: 1,
    pal: P({ hor: '#7fa6ee', glow: 1.0, lines: 1.9, swell: .22 }) },

  { id: 'mojligheten', title: 'Möjligheten', text: 'Ingenting är bestämt. Allt är möjligt.', cam: [5.3, .16, .9, -.02], fit: 1.95, sea: 0, field: 1, fieldScale: 1,
    pal: P({ hor: '#8a86e8', glow: .8, a: '#3a56d6', b: '#b9c8ff', line: '#8fa6ff', obj: '#7f8cff' }) },

  { id: 'blicken', title: 'Blicken', text: 'Obemärkt är det en våg.', text2: 'Iakttaget blir det något.', slit: 1, cam: [9.4, .40, Math.PI, -.75], fit: 2.25, sea: 1,
    pal: P({ hor: '#6f8fe0', glow: .5, line: '#8dbbff', obj: '#ffb35e', swell: .03, lines: .5 }) },

  { id: 'atomen', title: 'Atomen', text: 'Det du uppmärksammar tar form.', text2: 'Där är den.', form: 'atom', cam: [5.2, .14, .3, 0], fit: 1.6,
    pal: P({ hor: '#6d8ce6', glow: .75, a: '#3b62e0', b: '#ffd0a0', obj: '#ff9f5a' }) },

  { id: 'materien', title: 'Materien', text: 'Det fasta är också fält.', text2: 'Ett mönster som håller sig stilla.', form: 'crystal', cam: [5.2, .20, -.4, 0], fit: 1.42,
    pal: P({ mid: '#080a22', hor: '#8f86e8', glow: .5, a: '#5a55e0', b: '#cfd6ff', line: '#a7a0ff', obj: '#8c86ff', acc: '#ffc68a' }) },

  { id: 'livet', title: 'Livet', text: 'Fältet börjar växa.', text2: 'Och känna.', form: 'lotus', cam: [4.9, .50, .2, -.12], fit: 1.5,
    pal: P({ mid: '#100a20', hor: '#e58fa8', glow: .55, deep: '#06040f', a: '#c0467e', b: '#ffd0c2', line: '#ff9fb0', obj: '#ff7d92', acc: '#ffc474', key: '#ffe6cc' }) },

  { id: 'varlden', title: 'Världen', text: 'Den vaknar när den blir sedd.', text2: 'Blå, för den som ser.', form: 'earth', cam: [5.3, .06, 0, 0], fit: 1.45,
    pal: P({ mid: '#030a1c', hor: '#3f8cf0', glow: .55, a: '#2272d8', b: '#a8e0ff', line: '#5ab4ff', obj: '#3f9cff', stars: 1, acc: '#ffbe7a' }) },

  { id: 'betraktaren', title: 'Betraktaren', text: 'Men vem är det som ser?', form: 'eye', cam: [4.9, .0, 0, 0], fit: 1.45,
    pal: P({ top: '#010506', mid: '#04141a', hor: '#3fb0b0', glow: .5, deep: '#010809', a: '#1f8f98', b: '#ffcf95', line: '#5fd6d0', obj: '#37b9b9', acc: '#ffb055' }) },

  { id: 'du', title: 'Du', text: 'Fältet, som ser sig självt.', text2: 'Det är du.', form: 'figure', cam: [5.7, .05, .0, -.02], fit: 1.55, field: 1, fieldScale: 1.32,
    pal: P({ top: '#040308', mid: '#130b1e', hor: '#ffb27a', glow: 1.05, deep: '#090509', a: '#b0603f', b: '#ffe0b8', line: '#ffc493', obj: '#ff9d57', acc: '#ffb45c', key: '#ffe9d0' }) },

  { id: 'vaven', title: 'Väven', text: 'Universum.', text2: 'En hjärna.', form: 'web', cam: [5.0, .06, .4, 0], fit: 1.5,
    pal: P({ mid: '#0b0a26', hor: '#8f7cf0', glow: .5, a: '#4f4fe0', b: '#ffc9a0', line: '#9a90ff', obj: '#8a7cff', stars: .5 }) },

  { id: 'gransen', title: 'Gränsen', text: 'Några har sett ljuset.', text2: 'Och kommit tillbaka.', tunnel: 1, cam: [5.2, .10, .3, 0], field: 1, fieldScale: 1,
    pal: P({ top: '#010106', mid: '#02030b', hor: '#1a1c3a', glow: .1, deep: '#010106', a: '#4a5fd8', b: '#ffd9ae', line: '#0a0d20', obj: '#1a1c3a', acc: '#ffdcae', lines: 0, swell: .04 }) },

  { id: 'aterkomsten', title: 'Återkomsten', text: 'Allt återvänder. Inget försvinner.', montage: ['atom', 'crystal', 'lotus', 'earth', 'eye', 'figure'], cam: [5.6, .10, .3, -.05], fit: 1.5,
    pal: P({ mid: '#120e24', hor: '#ffb08a', glow: .9, a: '#7f63d8', b: '#ffd9b8', line: '#ffc6a8', obj: '#ff9f86' }),
    pal2: DAWN },

  // the end: the sea from the beginning, at dawn. No words but the name, and what you gave.
  { id: 'slutet', title: 'Medvetandefältet', end: 1, cam: [6.5, .10, 0, -.75], sea: 1, pal: MORNING },

  { id: 'ditt-falt', title: 'Vad vill du se?', free: 1, form: 'galaxy', cam: [5.3, .16, .3, 0], fit: 1.55,
    pal: P({ hor: '#8b93f0', glow: .7, a: '#4a5ce0', b: '#ffd9b5', line: '#9fb0ff', obj: '#8f92ff', stars: .7 }) },

  // beside the journey: one question and twelve answers to it
  QUESTION, ...ANSWERS, MEETING,
  // and from every answer, two roads to people who have thought about it
  ...THINKERS,
  // the field and you: the same idea as Mottagaren, slowly, and in your own hands
  ...LAB,
  // and nine crossroads along the journey itself, with two places at each
  ...PLACES,
  // and one that only shows itself to those who have been everywhere else
  HOME
]

// The journey in four parts.
export const PARTS = [
  ['Ursprunget', ['faltet', 'mojligheten', 'blicken']],
  ['Formen', ['atomen', 'materien', 'livet', 'varlden']],
  ['Den som ser', ['betraktaren', 'du']],
  ['Helheten', ['vaven', 'gransen', 'aterkomsten']]
]

export const FREE = [
  ['atom', 'Atom'], ['crystal', 'Kristall'], ['dna', 'DNA'], ['lotus', 'Blomma'], ['earth', 'Jorden'], ['galaxy', 'Galax'], ['eye', 'Öga'], ['figure', 'Människa'], ['web', 'Väv']
]
