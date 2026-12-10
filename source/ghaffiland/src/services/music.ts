import {type Song, freq, CHORDS, timeline} from '../data/singalong';

/**
 * Plays a sing-along song with WebAudio: a music-box/piano melody, soft bass + chord pad and a light beat.
 * Everything is synthesised, so it plays offline. `position()` returns the current beat for the karaoke lyrics.
 */
export class SongPlayer {
  private ac: AudioContext | null = null; private master: GainNode | null = null;
  private t0 = 0; private spb = .5; private beats = 0; private pausedAt: number | null = null; private ended = false;
  onEnd?: () => void; private endTimer = 0;

  private static vocals = new Map<string, Promise<ArrayBuffer>>();
  /** Fetches (once) the pre-rendered sung vocal of a song; the service worker keeps it for offline use. */
  static vocalData(url: string) {
    let p = SongPlayer.vocals.get(url);
    if (!p) { p = fetch(url).then(r => { if (!r.ok) throw new Error('vocal ' + r.status); return r.arrayBuffer(); }); p.catch(() => SongPlayer.vocals.delete(url)); SongPlayer.vocals.set(url, p); }
    return p;
  }
  private run = 0; private leadVol = 1;
  /** Vocal files start PRE seconds before beat 0, so sung pick-up consonants land before the beat. */
  static PRE = .3;
  play(song: Song, volume = .8, vocalUrl?: string) {
    this.stop();
    const run = ++this.run;
    const AC = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AC) return false;
    const ac = new AC(); this.ac = ac;
    const master = ac.createGain(); master.gain.value = volume; this.master = master;
    // gentle compressor keeps the mix even on phone speakers
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; master.connect(comp); comp.connect(ac.destination);
    this.spb = 60 / song.bpm; const tl = timeline(song); this.beats = tl.beats; this.ended = false;
    this.t0 = ac.currentTime + 60;  // lyrics wait until the music is scheduled
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    if (!vocalUrl) { this.schedule(song, ac.currentTime + .35); return true; }
    const begin = (buf: AudioBuffer | null) => {
      if (run !== this.run || this.ac !== ac) return;
      const start = ac.currentTime + .4;
      if (buf) { const src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 1.15; src.buffer = buf; src.connect(g); g.connect(this.master!); src.start(start - SongPlayer.PRE); this.leadVol = .4; }
      this.schedule(song, start);
    };
    SongPlayer.vocalData(vocalUrl).then(d => ac.decodeAudioData(d.slice(0))).then(begin, () => begin(null));
    return true;
  }
  private schedule(song: Song, start: number) {
    this.t0 = start;
    let beat = 0;
    song.verses.forEach(() => song.melody.forEach((line, li) => {
      let b = beat;
      for (const [note, len] of line) { if (note !== 'R') this.lead(freq(note), start + b * this.spb, len * this.spb); b += len; }
      const chords = song.chords[li] || ['C'];
      chords.forEach((c, ci) => {
        const at = start + (beat + ci * 4) * this.spb, bars = Math.min(4, b - (beat + ci * 4));
        if (bars <= 0) return;
        const tones = CHORDS[c] || CHORDS.C;
        this.bass(freq(tones[0]) / 2, at, Math.min(2, bars) * this.spb);
        if (bars > 2) this.bass(freq(tones[2]) / 2, at + 2 * this.spb, (bars - 2) * this.spb);
        for (const tn of tones) this.pad(freq(tn), at, bars * this.spb);
        for (let k = 0; k < bars; k++) this.tick(at + k * this.spb, k % 2 === 0);
      });
      beat = b;
    }));
    if (this.pausedAt !== null) return;  // resume() sets the end timer
    const total = (start - this.ac!.currentTime + this.beats * this.spb + .6) * 1000;
    this.endTimer = window.setTimeout(() => { this.ended = true; this.onEnd?.(); }, total);
  }
  /** Current position in beats (for lyrics); negative during the short count-in. */
  position() {
    if (!this.ac) return 0;
    const now = this.pausedAt ?? this.ac.currentTime;
    return (now - this.t0) / this.spb;
  }
  get duration() { return this.beats; }
  get playing() { return !!this.ac && this.pausedAt === null && !this.ended; }
  pause() { if (this.ac && this.pausedAt === null) { this.pausedAt = this.ac.currentTime; this.ac.suspend(); window.clearTimeout(this.endTimer); } }
  resume() {
    if (!this.ac || this.pausedAt === null) return;
    const left = (this.beats * this.spb + .6) - (this.pausedAt - this.t0);  // seconds of song left
    this.pausedAt = null; this.ac.resume();
    this.endTimer = window.setTimeout(() => { this.ended = true; this.onEnd?.(); }, Math.max(0, left * 1000));
  }
  stop() {
    this.run++; this.leadVol = 1;
    window.clearTimeout(this.endTimer);
    if (this.ac) { const ac = this.ac; this.ac = null; this.master?.disconnect(); ac.close().catch(() => {}); }
    this.pausedAt = null;
  }

  private env(g: GainNode, at: number, peak: number, dur: number, attack = .012) {
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(Math.max(.0008, peak * .35), at + Math.max(attack + .02, dur * .7));
    g.gain.exponentialRampToValueAtTime(.0004, at + dur + .25);
  }
  private lead(f: number, at: number, dur: number) {
    const ac = this.ac!;
    // two partials + a bright music-box ping on top
    for (const [mult, type, vol] of [[1, 'triangle', .32], [2, 'sine', .1], [3, 'sine', .04]] as const) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f * mult;
      this.env(g, at, vol * this.leadVol, dur); o.connect(g); g.connect(this.master!); o.start(at); o.stop(at + dur + .3);
    }
  }
  private bass(f: number, at: number, dur: number) {
    const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f;
    this.env(g, at, .32, dur * .9, .02); o.connect(g); g.connect(this.master!); o.start(at); o.stop(at + dur + .3);
  }
  private pad(f: number, at: number, dur: number) {
    const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.025, at + .15); g.gain.setValueAtTime(.025, at + dur - .1); g.gain.linearRampToValueAtTime(0, at + dur + .1);
    o.connect(lp); lp.connect(g); g.connect(this.master!); o.start(at); o.stop(at + dur + .2);
  }
  private tick(at: number, strong: boolean) {
    const ac = this.ac!, len = .05, buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; hp.type = 'highpass'; hp.frequency.value = strong ? 1800 : 5000; g.gain.value = strong ? .05 : .03;
    s.connect(hp); hp.connect(g); g.connect(this.master!); s.start(at);
  }
}
