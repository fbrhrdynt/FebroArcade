import {useEffect, useRef, useState} from 'react';
import {Skyhop, WORLDS} from '../games/skyhop';
import {webglAvailable} from '../three/ghaffi3d';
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
  const gl = useRef(webglAvailable());

  useEffect(() => {
    if (!gl.current || !host.current) return;
    let toastTimer = 0;
    const show = (t: string) => { setToast(t); window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => setToast(''), 1400); };
    const g = new Skyhop(host.current, world, {
      onFruit: n => { setFruit(n); if (n % 5 === 0) { show(`${n} buah!`); say(`Hore, ${n} buah!`); } },
      onProgress: setProgress,
      onFall: () => { show('Ups! Coba lagi'); say('Ups! Tidak apa-apa, coba lompat lagi.'); },
      onBee: () => show('Bzzz! Ada lebah'),
      onFinish: n => { setState('done'); say(`Hore! Ghaffi sampai di bendera dan dapat ${n} buah!`); },
    });
    game.current = g;
    if (import.meta.env.DEV) (window as unknown as {__sky: unknown}).__sky = g;  // lets the automated play-test read Ghaffi's position
    say(`Skyhop ${WORLDS[world].name}! Ketuk untuk melompat.`);
    return () => { window.clearTimeout(toastTimer); g.dispose(); game.current = null; stopAll(); };
  }, [world]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (['Space', 'Enter', 'ArrowUp', 'NumpadEnter'].includes(e.code) || e.key === ' ' || e.key === 'Enter') {
        if (state === 'done') return;
        e.preventDefault(); jump();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  function jump() {
    const g = game.current; if (!g || state === 'done') return;
    if (state === 'ready') { setState('play'); g.start(); return; }
    setJumps(j => j + 1); g.jump();
  }

  if (!gl.current) return <section className="player"><p className="notice">Skyhop butuh grafik 3D (WebGL), dan browser ini belum mendukungnya. Coba di Chrome, Safari, atau Edge terbaru.</p></section>;
  return <section className="player skyhop" aria-label={`Skyhop Ghaffi, ${WORLDS[world].name}`}>
    <div className="sh-hud">
      <span className="sh-world">{WORLDS[world].name}</span>
      <span className="sh-progress" role="progressbar" aria-label="Jarak ke bendera" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{width: `${progress * 100}%`}}/></span>
      <span className="sh-fruit"><Fruit kind="apple" size={30} wobble={false}/>{fruit}</span>
    </div>
    <div className="sh-stage" ref={host} onPointerDown={e => { if ((e.target as HTMLElement).closest('button')) return; jump(); }}>
      {toast && <span className="sh-toast" key={toast}>{toast}</span>}
      {state === 'ready' && <button className="sh-start" onClick={jump} autoFocus>Mulai! <small>Ketuk layar atau tombol untuk melompat</small></button>}
      {state === 'done' && <div className="sh-done"><strong>Hore! Sampai!</strong><span><Fruit kind="apple" size={40} wobble={false}/> {fruit} buah</span><button className="primary" autoFocus onClick={() => onDone(Math.max(1, jumps))}>Lanjut →</button></div>}
    </div>
    {state === 'play' && <button className="sh-jump" onPointerDown={e => { e.preventDefault(); jump(); }} onClick={e => e.preventDefault()} aria-label="Lompat">LOMPAT</button>}
  </section>;
}
