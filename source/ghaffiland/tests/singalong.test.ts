import {describe, expect, it} from 'vitest';
import {singalongs, timeline, freq, lineBeats, CHORDS} from '../src/data/singalong';
import {actSound} from '../src/components/SongScene';

describe('Lagu Animasi Ghaffi', () => {
  it('has ten songs in Indonesian/English pairs', () => {
    expect(singalongs).toHaveLength(10);
    const pairs = new Map<string, string[]>();
    for (const s of singalongs) pairs.set(s.pair, [...(pairs.get(s.pair) ?? []), s.lang]);
    for (const langs of pairs.values()) expect(langs.sort()).toEqual(['en', 'id']);
    expect(new Set(singalongs.map(s => s.id)).size).toBe(10);
  });
  it('gives every verse exactly one lyric line per melody line, and a chord per 4 beats', () => {
    for (const s of singalongs) {
      expect(s.chords).toHaveLength(s.melody.length);
      s.melody.forEach((m, i) => expect(s.chords[i].length).toBe(Math.ceil(lineBeats(m) / 4)));
      for (const v of s.verses) { expect(v.lines).toHaveLength(s.melody.length); v.lines.forEach(l => expect(l.trim()).not.toBe('')); }
      for (const ch of s.chords.flat()) expect(CHORDS[ch]).toBeDefined();
    }
  });
  it('uses valid notes and builds a gap-free timeline', () => {
    for (const s of singalongs) {
      for (const [n, b] of s.melody.flat()) { expect(b).toBeGreaterThan(0); if (n !== 'R') expect(freq(n)).toBeGreaterThan(100); }
      const t = timeline(s);
      expect(t.rows).toHaveLength(s.verses.length * s.melody.length);
      t.rows.forEach((r, i) => { expect(r.end).toBeGreaterThan(r.start); if (i) expect(r.start).toBe(t.rows[i - 1].end); });
      expect(t.beats).toBe(t.rows[t.rows.length - 1].end);
      expect(t.beats * 60 / s.bpm).toBeLessThan(150);  // every song is short enough for a 3-year-old
    }
  });
  it('tunes A4 to 440 Hz and C4 to middle C', () => {
    expect(freq('A4')).toBeCloseTo(440);
    expect(freq('C4')).toBeCloseTo(261.63, 1);
    expect(freq('x')).toBe(0);
  });
  it('shows the sound bubble in the song language', () => {
    expect(actSound('cow', 'id')).toMatch(/Mo/);
    expect(actSound('duck', 'en')).toBe('Quack!');
    expect(actSound(undefined, 'id')).toBe('');
  });
});
