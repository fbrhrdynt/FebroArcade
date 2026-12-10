/**
 * Lagu Animasi Ghaffi: traditional public-domain melodies (all centuries old) with an animated scene,
 * an instrumental accompaniment generated in the browser and karaoke lyrics. Works offline.
 * English lyrics are the traditional public-domain words; the Indonesian lyrics are written for GhaffiLand.
 *
 * Melody notation: [note, beats], note like 'C4', 'G3' or 'R' for a rest. One melody line per lyric line.
 * Chords: one chord name per 4 beats of that line (bass + soft chord), from C, F, G, Am.
 */
export type Note = [string, number];
export type Scene = 'bus' | 'star' | 'farm' | 'boat' | 'lamb';
export type Song = {
  id: string; pair: string; lang: 'id' | 'en'; title: string; scene: Scene; bpm: number;
  melody: Note[][]; chords: string[][];
  /** Each verse: one text per melody line. `act` tells the scene what to animate in that verse. */
  verses: {act?: string; lines: string[]}[];
};

const WHEELS: Note[][] = [
  [['G3', .5], ['C4', 1], ['C4', .5], ['C4', .5], ['C4', 1], ['E4', 1], ['G4', 1], ['E4', 1], ['C4', 1.5]],
  [['D4', 1], ['B3', 1], ['G3', 2]],
  [['G4', 1], ['E4', 1], ['C4', 2]],
  [['G3', .5], ['C4', 1], ['C4', .5], ['C4', .5], ['C4', 1], ['E4', 1], ['G4', 1], ['E4', 1], ['C4', 1.5]],
  [['D4', 1.5], ['G3', .5], ['G3', 1], ['C4', 3]],
];
const WHEELS_CH = [['C', 'C'], ['G'], ['C'], ['C', 'C'], ['G', 'C']];

const TWINKLE: Note[][] = [
  [['C4', 1], ['C4', 1], ['G4', 1], ['G4', 1], ['A4', 1], ['A4', 1], ['G4', 2]],
  [['F4', 1], ['F4', 1], ['E4', 1], ['E4', 1], ['D4', 1], ['D4', 1], ['C4', 2]],
  [['G4', 1], ['G4', 1], ['F4', 1], ['F4', 1], ['E4', 1], ['E4', 1], ['D4', 2]],
  [['G4', 1], ['G4', 1], ['F4', 1], ['F4', 1], ['E4', 1], ['E4', 1], ['D4', 2]],
  [['C4', 1], ['C4', 1], ['G4', 1], ['G4', 1], ['A4', 1], ['A4', 1], ['G4', 2]],
  [['F4', 1], ['F4', 1], ['E4', 1], ['E4', 1], ['D4', 1], ['D4', 1], ['C4', 2]],
];
const TWINKLE_CH = [['C', 'F'], ['F', 'C'], ['C', 'G'], ['C', 'G'], ['C', 'F'], ['F', 'C']];

const FARM: Note[][] = [
  [['C4', 1], ['C4', 1], ['C4', 1], ['G3', 1], ['A3', 1], ['A3', 1], ['G3', 2]],
  [['E4', 1], ['E4', 1], ['D4', 1], ['D4', 1], ['C4', 3], ['R', .5], ['G3', .5]],
  [['C4', 1], ['C4', 1], ['C4', 1], ['G3', 1], ['A3', 1], ['A3', 1], ['G3', 2]],
  [['E4', 1], ['E4', 1], ['D4', 1], ['D4', 1], ['C4', 3], ['R', .5], ['G3', .5]],
  [['C4', 1], ['C4', 1], ['C4', 1], ['G3', .5], ['G3', .5], ['C4', 1], ['C4', 1], ['C4', 2]],
  [['C4', .5], ['C4', .5], ['C4', 1], ['C4', .5], ['C4', .5], ['C4', 1], ['C4', .5], ['C4', .5], ['C4', .5], ['C4', .5], ['C4', 1], ['C4', 1]],
  [['C4', 1], ['C4', 1], ['C4', 1], ['G3', 1], ['A3', 1], ['A3', 1], ['G3', 2]],
  [['E4', 1], ['E4', 1], ['D4', 1], ['D4', 1], ['C4', 4]],
];
const FARM_CH = [['C', 'F'], ['C', 'C'], ['C', 'F'], ['C', 'C'], ['C', 'C'], ['C', 'C'], ['C', 'F'], ['G', 'C']];

const ROW: Note[][] = [
  [['C4', 1.5], ['C4', 1.5], ['C4', 1], ['D4', .5], ['E4', 1.5]],
  [['E4', 1], ['D4', .5], ['E4', 1], ['F4', .5], ['G4', 3]],
  [['C5', .5], ['C5', .5], ['C5', .5], ['G4', .5], ['G4', .5], ['G4', .5], ['E4', .5], ['E4', .5], ['E4', .5], ['C4', .5], ['C4', .5], ['C4', .5]],
  [['G4', 1], ['F4', .5], ['E4', 1], ['D4', .5], ['C4', 3]],
];
const ROW_CH = [['C', 'C'], ['C', 'C'], ['C', 'C'], ['G', 'C']];

const LAMB: Note[][] = [
  [['E4', 1], ['D4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['E4', 1], ['E4', 2]],
  [['D4', 1], ['D4', 1], ['D4', 2], ['E4', 1], ['G4', 1], ['G4', 2]],
  [['E4', 1], ['D4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['E4', 1], ['E4', 1], ['E4', 1]],
  [['D4', 1], ['D4', 1], ['E4', 1], ['D4', 1], ['C4', 4]],
];
const LAMB_CH = [['C', 'C'], ['G', 'C'], ['C', 'C'], ['G', 'C']];

const wheels = (thing: string, sound: string, end: string) => [`${thing} ${sound}`, sound, sound, `${thing} ${sound}`, end];

export const singalongs: Song[] = [
  {id: 'roda-bis', pair: 'bus', lang: 'id', title: 'Roda Bis Berputar', scene: 'bus', bpm: 112, melody: WHEELS, chords: WHEELS_CH, verses: [
    {act: 'wheels', lines: wheels('Roda bisnya', 'berputar-putar', 'keliling kota')},
    {act: 'wipers', lines: wheels('Wiper bisnya', 'sret sret sret', 'keliling kota')},
    {act: 'horn', lines: wheels('Klakson bisnya', 'tin tin tin', 'keliling kota')},
    {act: 'doors', lines: wheels('Pintu bisnya', 'buka tutup', 'keliling kota')},
    {act: 'baby', lines: wheels('Adik bayi', 'oek oek oek', 'keliling kota')},
    {act: 'mom', lines: wheels('Lalu ibu', 'sst sst sst', 'keliling kota')},
  ]},
  {id: 'wheels-bus', pair: 'bus', lang: 'en', title: 'The Wheels on the Bus', scene: 'bus', bpm: 112, melody: WHEELS, chords: WHEELS_CH, verses: [
    {act: 'wheels', lines: wheels('The wheels on the bus go', 'round and round', 'all through the town')},
    {act: 'wipers', lines: wheels('The wipers on the bus go', 'swish swish swish', 'all through the town')},
    {act: 'horn', lines: wheels('The horn on the bus goes', 'beep beep beep', 'all through the town')},
    {act: 'doors', lines: wheels('The doors on the bus go', 'open and shut', 'all through the town')},
    {act: 'baby', lines: wheels('The babies on the bus go', 'wah wah wah', 'all through the town')},
    {act: 'mom', lines: wheels('The mommies on the bus go', 'shh shh shh', 'all through the town')},
  ]},
  {id: 'kelip-bintang', pair: 'star', lang: 'id', title: 'Kelip-Kelip Bintang', scene: 'star', bpm: 96, melody: TWINKLE, chords: TWINKLE_CH, verses: [
    {lines: ['Kelip-kelip bintang kecil', 'Indah sinar di langit', 'Tinggi tinggi di atas sana', 'Seperti intan bercahaya', 'Kelip-kelip bintang kecil', 'Indah sinar di langit']},
  ]},
  {id: 'twinkle', pair: 'star', lang: 'en', title: 'Twinkle Twinkle Little Star', scene: 'star', bpm: 96, melody: TWINKLE, chords: TWINKLE_CH, verses: [
    {lines: ['Twinkle, twinkle, little star', 'How I wonder what you are', 'Up above the world so high', 'Like a diamond in the sky', 'Twinkle, twinkle, little star', 'How I wonder what you are']},
  ]},
  {id: 'pak-tani', pair: 'farm', lang: 'id', title: 'Pak Tani Punya Kebun', scene: 'farm', bpm: 120, melody: FARM, chords: FARM_CH, verses: [
    {act: 'cow', lines: ['Pak Tani punya kebun', 'I-ya i-ya o', 'Di kebunnya ada sapi', 'I-ya i-ya o', 'Mo mo di sini, mo mo di sana', 'Sini mo, sana mo, di mana-mana mo mo', 'Pak Tani punya kebun', 'I-ya i-ya o']},
    {act: 'duck', lines: ['Pak Tani punya kebun', 'I-ya i-ya o', 'Di kebunnya ada bebek', 'I-ya i-ya o', 'Kwek kwek di sini, kwek kwek di sana', 'Sini kwek, sana kwek, di mana-mana kwek kwek', 'Pak Tani punya kebun', 'I-ya i-ya o']},
    {act: 'chicken', lines: ['Pak Tani punya kebun', 'I-ya i-ya o', 'Di kebunnya ada ayam', 'I-ya i-ya o', 'Kok kok di sini, kok kok di sana', 'Sini kok, sana kok, di mana-mana kok kok', 'Pak Tani punya kebun', 'I-ya i-ya o']},
  ]},
  {id: 'old-macdonald', pair: 'farm', lang: 'en', title: 'Old MacDonald Had a Farm', scene: 'farm', bpm: 120, melody: FARM, chords: FARM_CH, verses: [
    {act: 'cow', lines: ['Old MacDonald had a farm', 'E-I-E-I-O', 'And on his farm he had a cow', 'E-I-E-I-O', 'With a moo moo here, and a moo moo there', 'Here a moo, there a moo, everywhere a moo moo', 'Old MacDonald had a farm', 'E-I-E-I-O']},
    {act: 'duck', lines: ['Old MacDonald had a farm', 'E-I-E-I-O', 'And on his farm he had a duck', 'E-I-E-I-O', 'With a quack quack here, and a quack quack there', 'Here a quack, there a quack, everywhere a quack quack', 'Old MacDonald had a farm', 'E-I-E-I-O']},
    {act: 'chicken', lines: ['Old MacDonald had a farm', 'E-I-E-I-O', 'And on his farm he had a chick', 'E-I-E-I-O', 'With a cluck cluck here, and a cluck cluck there', 'Here a cluck, there a cluck, everywhere a cluck cluck', 'Old MacDonald had a farm', 'E-I-E-I-O']},
  ]},
  {id: 'dayung-perahu', pair: 'boat', lang: 'id', title: 'Dayung Perahu', scene: 'boat', bpm: 100, melody: ROW, chords: ROW_CH, verses: [
    {lines: ['Dayung, dayung perahu', 'Pelan di sungai biru', 'La la la, la la la, la la la, la la la', 'Hatiku senang selalu']},
    {lines: ['Dayung, dayung perahu', 'Lihat ikan berenang', 'La la la, la la la, la la la, la la la', 'Bersama kita senang']},
  ]},
  {id: 'row-boat', pair: 'boat', lang: 'en', title: 'Row, Row, Row Your Boat', scene: 'boat', bpm: 100, melody: ROW, chords: ROW_CH, verses: [
    {lines: ['Row, row, row your boat', 'Gently down the stream', 'Merrily, merrily, merrily, merrily', 'Life is but a dream']},
    {lines: ['Row, row, row your boat', 'Gently down the stream', 'Merrily, merrily, merrily, merrily', 'Life is but a dream']},
  ]},
  {id: 'domba-kecil', pair: 'lamb', lang: 'id', title: 'Domba Kecil', scene: 'lamb', bpm: 108, melody: LAMB, chords: LAMB_CH, verses: [
    {lines: ['Ada domba kecil putih', 'Kecil putih, kecil putih', 'Ada domba kecil putih', 'Bulunya lembut sekali']},
    {lines: ['Domba ikut ke sekolah', 'Ke sekolah, ke sekolah', 'Domba ikut ke sekolah', 'Teman-teman tertawa']},
  ]},
  {id: 'mary-lamb', pair: 'lamb', lang: 'en', title: 'Mary Had a Little Lamb', scene: 'lamb', bpm: 108, melody: LAMB, chords: LAMB_CH, verses: [
    {lines: ['Mary had a little lamb', 'Little lamb, little lamb', 'Mary had a little lamb', 'Its fleece was white as snow']},
    {lines: ['It followed her to school one day', 'School one day, school one day', 'It followed her to school one day', 'Which was against the rules']},
  ]},
];

/** Beats per melody line, and the time map of a whole song (verse by verse) in beats. */
export const lineBeats = (l: Note[]) => l.reduce((n, [, b]) => n + b, 0);
export function timeline(song: Song) {
  const rows: {verse: number; line: number; start: number; end: number}[] = [];
  let t = 0;
  song.verses.forEach((v, vi) => song.melody.forEach((m, li) => { const d = lineBeats(m); rows.push({verse: vi, line: li, start: t, end: t + d}); t += d; }));
  return {rows, beats: t};
}
const SEMI: Record<string, number> = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
export function freq(note: string) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(note); if (!m) return 0;
  const n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}
export const CHORDS: Record<string, string[]> = {C: ['C3', 'E3', 'G3'], F: ['F2', 'A2', 'C3'], G: ['G2', 'B2', 'D3'], Am: ['A2', 'C3', 'E3']};
