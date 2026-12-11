import {useEffect, useRef, useState} from 'react';
import {Skyhop, LEVELS, webglAvailable, type SkyhopResult} from '../games/skyhop';
import {speak, stopAll} from '../services/speech';
import type {Settings} from '../services/store';
import {Fruit} from './Fruit';

/** Skyhop progress on this device: which levels are open and the best stars per level. */
const KEY = 'ghaffiland.skyhop.v1';
type Saved = {open: number; stars: Record<string, number>; fruit: Record<string, number>};
export function readSkyhop(): Saved {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return {open: Math.max(1, Math.min(LEVELS.length, Number(s.open) || 1)), stars: s.stars ?? {}, fruit: s.fruit ?? {}}; }
  catch { return {open: 1, stars: {}, fruit: {}}; }
}
function saveSkyhop(s: Saved) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
const Stars = ({n, of = 3}: {n: number; of?: number}) => <span className="sh-stars" aria-label={`${n} dari ${of} bintang`}>{Array.from({length: of}, (_, i) => <i key={i} className={i < n ? 'on' : ''}>★</i>)}</span>;

/** Skyhop Ghaffi: pick a level, walk with ◀ ▶, jump on bees, collect fruit and stars. Keyboard / TV remote work too. */
export default function SkyhopGame({settings, onDone}: {settings: Settings; offset?: number; onDone: (attempts: number) => void}) {
  const [saved, setSaved] = useState(readSkyhop);
  const [level, setLevel] = useState<number | null>(null);
  const [gl] = useState(webglAvailable);  // evaluated once, not on every render
  const say = (t: string) => speak(t, settings.narrator, 'id-ID');

  if (!gl) return <section className="player"><p className="notice">Skyhop butuh grafik 3D (WebGL), dan browser ini belum mendukungnya. Coba di Chrome, Safari, atau Edge terbaru.</p></section>;
  if (level === null) return <section className="player skyhop sh-select" aria-label="Pilih level Skyhop">
    <div className="sh-select-head"><h2>Skyhop Ghaffi</h2><p>Pilih petualangan! Injak lebah dari atas, kumpulkan buah dan bintang.</p></div>
    <div className="sh-levels">{LEVELS.map((L, i) => {
      const locked = i >= saved.open;
      return <button key={L.id} className={`sh-level ${locked ? 'locked' : ''}`} disabled={locked} style={{background: `linear-gradient(160deg, ${L.sky[0]}, ${L.sky[1]})`}}
        onClick={() => { stopAll(); setLevel(i); }} aria-label={`Level ${i + 1}, ${L.name}${locked ? ', terkunci' : ''}`}>
        <span className="sh-level-n">{i + 1}</span><span className="sh-level-emoji" aria-hidden="true">{locked ? '🔒' : L.emoji}</span>
        <strong>{L.name}</strong><small>{L.blurb}</small><Stars n={saved.stars[L.id] ?? 0}/>
      </button>;
    })}</div>
  </section>;
  return <SkyhopLevel key={level} index={level} say={say}
    onFinish={res => {
      const L = LEVELS[level];
      const next: Saved = {open: Math.max(saved.open, Math.min(LEVELS.length, level + 2)), stars: {...saved.stars, [L.id]: Math.max(saved.stars[L.id] ?? 0, res.stars)}, fruit: {...saved.fruit, [L.id]: Math.max(saved.fruit[L.id] ?? 0, res.fruit)}};
      saveSkyhop(next); setSaved(next);
    }}
    onMenu={() => setLevel(null)} onNext={() => setLevel(l => (l !== null && l + 1 < LEVELS.length ? l + 1 : null))} onDone={onDone}/>;
}

function SkyhopLevel({index, say, onFinish, onMenu, onNext, onDone}: {
  index: number; say: (t: string) => void; onFinish: (r: SkyhopResult) => void; onMenu: () => void; onNext: () => void; onDone: (attempts: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<Skyhop | null>(null);
  const L = LEVELS[index];
  const [fruit, setFruit] = useState(0);
  const [stars, setStars] = useState(0);
  const [bees, setBees] = useState(0);
  const [progress, setProgress] = useState(0);
  const [state, setState] = useState<'ready' | 'play' | 'done'>('ready');
  const [result, setResult] = useState<SkyhopResult | null>(null);
  const [toast, setToast] = useState('');
  const [jumps, setJumps] = useState(0);

  useEffect(() => {
    if (!host.current) return;
    let toastTimer = 0; let lastTalk = 0;
    const show = (t: string) => { setToast(t); window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => setToast(''), 1300); };
    const talk = (t: string, gap = 2500) => { const now = Date.now(); if (now - lastTalk > gap) { lastTalk = now; say(t); } };
    const g = new Skyhop(host.current, L, {
      onFruit: n => { setFruit(n); if (n % 10 === 0) { show(`${n} buah!`); talk(`Hore, ${n} buah!`); } },
      onStar: n => { setStars(n); show('★ Bintang!'); talk(n === 3 ? 'Wah, tiga bintang! Hebat!' : 'Dapat bintang!', 0); },
      onStomp: n => { setBees(n); show('Boing! Lebah kalah!'); talk(n === 1 ? 'Hore! Lebahnya kalah. Injak dari atas, ya!' : 'Boing! Lebah kalah!'); },
      onHurt: () => { show('Aduh! Lompati lebahnya'); talk('Aduh! Lompat ke atas lebahnya, ya.'); },
      onSpring: () => show('Boiing! Jamur loncat'),
      onProgress: v => setProgress(old => (Math.abs(v - old) > .01 || v >= 1 ? v : old)),
      onFall: () => { show('Ups! Coba lagi'); talk('Ups! Tidak apa-apa, coba lompat lagi.'); },
      onFinish: r => { setResult(r); setState('done'); onFinish(r); say(r.stars === 3 ? `Hore! ${L.name} selesai dengan tiga bintang!` : `Hore! Ghaffi sampai di ujung ${L.name}!`); },
    });
    game.current = g;
    if (import.meta.env.DEV) (window as unknown as {__sky: unknown}).__sky = g;
    say(`${L.name}! ${L.blurb}`);
    return () => { window.clearTimeout(toastTimer); g.dispose(); game.current = null; stopAll(); };
  }, [index]);

  // keyboard and TV remote: ← → (or A / D) walk, Space / Enter / ↑ jump
  useEffect(() => {
    const held = new Set<string>();
    const dir = () => (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0);
    const side = (e: KeyboardEvent) => e.code === 'ArrowLeft' || e.code === 'KeyA' ? 'L' : e.code === 'ArrowRight' || e.code === 'KeyD' ? 'R' : '';
    const down = (e: KeyboardEvent) => {
      if (state === 'done') return;
      const k = side(e);
      if (k) { e.preventDefault(); held.add(k); begin(); game.current?.setMove(dir()); return; }
      if (['Space', 'Enter', 'ArrowUp', 'NumpadEnter', 'KeyW'].includes(e.code) || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); jump(); }
    };
    const up = (e: KeyboardEvent) => { const k = side(e); if (k) { held.delete(k); game.current?.setMove(dir()); } };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  });

  function begin() { if (state === 'ready') { setState('play'); game.current?.start(); } }
  function walk(d: number) { if (state === 'done') return; begin(); game.current?.setMove(d); }
  function jump() { const g = game.current; if (!g || state === 'done') return; begin(); setJumps(j => j + 1); g.jump(); }
  // hold-to-walk buttons: pointer capture keeps walking while the finger stays down
  const holdProps = (d: number, label: string) => ({
    type: 'button' as const, 'aria-label': label,
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); walk(d); },
    onPointerUp: () => game.current?.setMove(0), onPointerCancel: () => game.current?.setMove(0), onLostPointerCapture: () => game.current?.setMove(0),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const last = index === LEVELS.length - 1;

  return <section className="player skyhop" aria-label={`Skyhop Ghaffi, level ${index + 1}, ${L.name}`}>
    <div className="sh-hud">
      <button className="sh-menu" onClick={onMenu} aria-label="Pilih level">☰</button>
      <span className="sh-world">{index + 1}. {L.name}</span>
      <span className="sh-progress" role="progressbar" aria-label="Jarak ke tujuan" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{width: `${progress * 100}%`}}/></span>
      <Stars n={stars}/>
      <span className="sh-bees" aria-label={`${bees} lebah dikalahkan`}>🐝 {bees}</span>
      <span className="sh-fruit"><Fruit kind="apple" size={28} wobble={false}/>{fruit}</span>
    </div>
    <div className="sh-stage" ref={host}>
      {toast && <span className="sh-toast" key={toast + fruit + bees + stars}>{toast}</span>}
      {state === 'ready' && <button className="sh-start" onClick={begin} autoFocus>Mulai! <small>◀ ▶ berjalan · LOMPAT · injak lebah dari atas</small></button>}
      {state === 'play' && <div className="sh-pad" aria-label="Tombol permainan">
        <div className="sh-dirs"><button className="sh-btn" {...holdProps(-1, 'Mundur')}>◀</button><button className="sh-btn" {...holdProps(1, 'Maju')}>▶</button></div>
        <button className="sh-btn sh-jumpbtn" type="button" aria-label="Lompat" onPointerDown={e => { e.preventDefault(); jump(); }} onContextMenu={e => e.preventDefault()}>⤒<small>LOMPAT</small></button>
      </div>}
      {state === 'done' && result && <div className="sh-done">
        <strong>{last ? 'Hore! Semua level selesai!' : `Hore! ${L.name} selesai!`}</strong>
        <Stars n={result.stars}/>
        <span><Fruit kind="apple" size={36} wobble={false}/> {result.fruit} buah · 🐝 {result.bees} lebah</span>
        <div className="sh-done-actions">
          {!last && <button className="primary" autoFocus onClick={onNext}>Level berikutnya →</button>}
          <button onClick={onMenu}>Pilih level</button>
          <button onClick={() => onDone(Math.max(1, jumps))}>Selesai bermain</button>
        </div>
      </div>}
    </div>
  </section>;
}
