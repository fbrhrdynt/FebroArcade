import {useEffect, useRef, useState} from 'react';
import {Skyhop, WORLDS, webglAvailable} from '../games/skyhop';
import {speak, stopAll} from '../services/speech';
import type {Settings} from '../services/store';
import {Fruit} from './Fruit';

/** Skyhop Ghaffi screen: the 3D game, a big jump button and a small HUD. Keyboard / TV remote: Space, Enter or ↑. */
export default function SkyhopGame({settings, offset, onDone}: {settings: Settings; offset: number; onDone: (attempts: number) => void}) {
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<Skyhop | null>(null);
  const world = offset % WORLDS.length;
  const [fruit, setFruit] = useState(0);
  const [progress, setProgress] = useState(0);
  const [state, setState] = useState<'ready' | 'play' | 'done'>('ready');
  const [toast, setToast] = useState('');
  const [jumps, setJumps] = useState(0);
  const say = (t: string) => speak(t, settings.narrator, 'id-ID');
  const [gl] = useState(webglAvailable);  // evaluated once, not on every render

  useEffect(() => {
    if (!gl || !host.current) return;
    let toastTimer = 0;
    const show = (t: string) => { setToast(t); window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => setToast(''), 1400); };
    const g = new Skyhop(host.current, world, {
      onFruit: n => { setFruit(n); if (n % 5 === 0) { show(`${n} buah!`); say(`Hore, ${n} buah!`); } },
      onProgress: v => setProgress(old => (Math.abs(v - old) > .004 || v >= 1 ? v : old)),  // re-render only on visible change
      onFall: () => { show('Ups! Coba lagi'); say('Ups! Tidak apa-apa, coba lompat lagi.'); },
      onBee: () => show('Bzzz! Ada lebah'),
      onFinish: n => { setState('done'); say(`Hore! Ghaffi sampai di bendera dan dapat ${n} buah!`); },
    });
    game.current = g;
    if (import.meta.env.DEV) (window as unknown as {__sky: unknown}).__sky = g;  // lets the automated play-test read Ghaffi's position
    say(`Skyhop ${WORLDS[world].name}! Tekan panah untuk berjalan, dan tombol lompat untuk melompat.`);
    return () => { window.clearTimeout(toastTimer); g.dispose(); game.current = null; stopAll(); };
  }, [world]);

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
  function jump() {
    const g = game.current; if (!g || state === 'done') return;
    begin(); setJumps(j => j + 1); g.jump();
  }
  // hold-to-walk buttons: pointer capture keeps walking while the finger stays down
  const holdProps = (d: number, label: string) => ({
    type: 'button' as const, 'aria-label': label,
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); walk(d); },
    onPointerUp: () => game.current?.setMove(0), onPointerCancel: () => game.current?.setMove(0), onLostPointerCapture: () => game.current?.setMove(0),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  if (!gl) return <section className="player"><p className="notice">Skyhop butuh grafik 3D (WebGL), dan browser ini belum mendukungnya. Coba di Chrome, Safari, atau Edge terbaru.</p></section>;
  return <section className="player skyhop" aria-label={`Skyhop Ghaffi, ${WORLDS[world].name}`}>
    <div className="sh-hud">
      <span className="sh-world">{WORLDS[world].name}</span>
      <span className="sh-progress" role="progressbar" aria-label="Jarak ke bendera" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{width: `${progress * 100}%`}}/></span>
      <span className="sh-fruit"><Fruit kind="apple" size={30} wobble={false}/>{fruit}</span>
    </div>
    <div className="sh-stage" ref={host}>
      {toast && <span className="sh-toast" key={toast}>{toast}</span>}
      {state === 'ready' && <button className="sh-start" onClick={begin} autoFocus>Mulai! <small>◀ ▶ untuk berjalan · LOMPAT untuk melompat</small></button>}
      {state === 'play' && <div className="sh-pad" aria-label="Tombol permainan">
        <div className="sh-dirs"><button className="sh-btn" {...holdProps(-1, 'Mundur')}>◀</button><button className="sh-btn" {...holdProps(1, 'Maju')}>▶</button></div>
        <button className="sh-btn sh-jumpbtn" type="button" aria-label="Lompat" onPointerDown={e => { e.preventDefault(); jump(); }} onContextMenu={e => e.preventDefault()}>⤒<small>LOMPAT</small></button>
      </div>}
      {state === 'done' && <div className="sh-done"><strong>Hore! Sampai!</strong><span><Fruit kind="apple" size={40} wobble={false}/> {fruit} buah</span><button className="primary" autoFocus onClick={() => onDone(Math.max(1, jumps))}>Lanjut →</button></div>}
    </div>
  </section>;
}
