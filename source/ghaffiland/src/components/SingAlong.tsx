import {useEffect, useMemo, useRef, useState} from 'react';
import type {CSSProperties} from 'react';
import {singalongs, timeline, type Song} from '../data/singalong';
import {SongPlayer} from '../services/music';
import {stopAll} from '../services/speech';
import {SongScene} from './SongScene';
import {Ghaffi} from './Ghaffi';

/** One card per song pair (Indonesian + English), all playable offline. */
export const songPairs = Array.from(new Set(singalongs.map(s => s.pair))).map(p => ({
  pair: p, id: singalongs.find(s => s.pair === p && s.lang === 'id')!, en: singalongs.find(s => s.pair === p && s.lang === 'en')!,
}));

export function SingAlongList({onOpen}: {onOpen: (id: string) => void}) {
  return <section className="sa-list" aria-labelledby="sa-list-title">
    <div className="sa-list-head"><div><span className="kicker">LAGU ANIMASI GHAFFI</span><h1 id="sa-list-title" data-heading tabIndex={-1}>Ayo bernyanyi & menari!</h1></div><span className="sa-badge ok">✓ Bisa diputar offline</span></div>
    <div className="sa-grid">{songPairs.map(({pair, id, en}) => <article className="sa-card" key={pair}>
      <button className="sa-thumb" onClick={() => onOpen(id.id)} aria-label={`Putar ${id.title}`}><SongScene scene={id.scene} verse={0} lang="id" beatTick={0}/><span className="sa-play" aria-hidden="true">▶</span></button>
      <div className="sa-card-text"><strong>{id.title}</strong><span>{en.title}</span></div>
      <div className="sa-langs"><button onClick={() => onOpen(id.id)}><b>ID</b> Indonesia</button><button onClick={() => onOpen(en.id)}><b>EN</b> English</button></div>
    </article>)}</div>
  </section>;
}

/** Full-screen-ish player: animated scene, dancing Ghaffi, instrumental music and karaoke lyrics. */
export function SingAlongPlayer({songId, onChange}: {songId: string; onChange: (id: string) => void}) {
  const song = singalongs.find(s => s.id === songId) ?? singalongs[0];
  const tl = useMemo(() => timeline(song), [song]);
  const player = useRef<SongPlayer | null>(null);
  const [pos, setPos] = useState(-1);
  const [state, setState] = useState<'play' | 'pause' | 'end'>('play');
  const root = useRef<HTMLElement>(null);
  useEffect(() => { root.current?.scrollIntoView({behavior: 'smooth', block: 'start'}); }, []);

  const [voice, setVoice] = useState(() => localStorage.getItem('ghaffi-sing-voice') !== 'off');
  const start = (withVoice = voice) => {
    stopAll();
    const p = player.current ?? (player.current = new SongPlayer());
    p.onEnd = () => setState('end');
    if (p.play(song, .8, withVoice ? `./assets/sing/${song.id}.mp3` : undefined)) setState('play'); else setState('end');
  };
  const toggleVoice = () => { const v = !voice; setVoice(v); localStorage.setItem('ghaffi-sing-voice', v ? 'on' : 'off'); start(v); };
  // start on open and whenever the song changes (the tap that opened it unlocks audio)
  useEffect(() => { start(); return () => player.current?.stop(); }, [song.id]);
  useEffect(() => () => { player.current?.stop(); player.current = null; }, []);

  // follow the music clock for lyrics and scene
  useEffect(() => {
    let raf = 0;
    const loop = () => { const p = player.current; if (p) setPos(p.position()); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggle = () => {
    const p = player.current; if (!p) return;
    if (state === 'end') start();
    else if (state === 'play') { p.pause(); setState('pause'); }
    else { p.resume(); setState('play'); }
  };
  const same = singalongs.filter(s => s.lang === song.lang);
  const step = (d: number) => onChange(same[(same.indexOf(song) + d + same.length) % same.length].id);
  const other = singalongs.find(s => s.pair === song.pair && s.lang !== song.lang)!;

  const done = state === 'end';
  const now = done ? tl.beats : Math.max(0, pos);
  const ri = Math.max(0, tl.rows.findIndex(r => now < r.end));
  const row = done ? tl.rows[tl.rows.length - 1] : tl.rows[ri] ?? tl.rows[0];
  const verse = song.verses[row.verse];
  const frac = done ? 1 : Math.min(1, Math.max(0, (now - row.start) / (row.end - row.start)));
  const line = verse.lines[row.line];
  const nextRow = tl.rows[ri + 1];
  const nextLine = !done && nextRow ? song.verses[nextRow.verse].lines[nextRow.line] : '';
  const words = line.split(' ');
  const lit = Math.ceil(frac * words.length * 1.15);  // words light up a touch ahead of the melody

  const style = {'--beat': `${60 / song.bpm}s`} as CSSProperties;
  return <section ref={root} className={`sa-player ${state === 'play' ? 'is-playing' : 'is-paused'}`} style={style} aria-label={`Lagu ${song.title}`}>
    <div className="sa-top">
      <strong className="sa-title">{song.title}</strong>
      <div className="sa-lang" role="group" aria-label="Bahasa lagu">
        {(['id', 'en'] as const).map(l => <button key={l} aria-pressed={song.lang === l} onClick={() => song.lang !== l && onChange(other.id)}>{l === 'id' ? 'Indonesia' : 'English'}</button>)}
      </div>
    </div>
    <div className="sa-stage">
      <SongScene scene={song.scene} act={verse.act} verse={row.verse} lang={song.lang} beatTick={ri}/>
      <div className="sa-ghaffi"><Ghaffi interactive={false} size="100%" className={state === 'play' && pos >= 0 ? 'dancing' : done ? 'r-cheer' : ''} label="Ghaffi menari"/></div>
      {done && <div className="sa-end"><strong>Hore! Lagunya selesai 🎉</strong><div><button className="primary" onClick={() => start()} autoFocus>↺ Lagi!</button><button onClick={() => step(1)}>Lagu berikutnya →</button></div></div>}
    </div>
    <div className="sa-lyrics" aria-live="off">
      <p className="sa-line" key={`${row.verse}-${row.line}`}>{words.map((w, i) => <span key={i} className={i < lit && pos >= 0 ? 'on' : ''}>{w} </span>)}</p>
      <p className="sa-next">{nextLine}</p>
    </div>
    <div className="sa-controls">
      <button onClick={() => step(-1)} aria-label="Lagu sebelumnya">⏮</button>
      <button className="sa-main" onClick={toggle} aria-label={state === 'play' ? 'Jeda' : 'Putar'}>{state === 'play' ? '❚❚' : '▶'}</button>
      <button onClick={() => start()} aria-label="Ulang dari awal">↺</button>
      <button onClick={() => step(1)} aria-label="Lagu berikutnya">⏭</button>
      <span className="sa-progress" aria-hidden="true"><i style={{width: `${Math.min(100, now / tl.beats * 100)}%`}}/></span>
      <button className={`sa-voice ${voice ? 'on' : ''}`} onClick={toggleVoice} aria-pressed={voice}>🎤 {voice ? 'Ada yang nyanyi' : 'Musik saja'}</button>
      <span className="sa-verse">Bait {row.verse + 1}/{song.verses.length}</span>
    </div>
  </section>;
}

export type {Song};
