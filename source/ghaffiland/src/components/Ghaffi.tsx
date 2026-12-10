import {useEffect, useRef, useState, useCallback} from 'react';
import type {CSSProperties, PointerEvent as RPointerEvent} from 'react';

/**
 * Ghaffi as a living 2D puppet: four layers cut from the mascot illustration
 * (body, waving forearm, eyelids, half-open mouth) animated with CSS and a few timers.
 * Idle: breathes, blinks, waves now and then. Talks while the narrator speaks.
 * Reacts to taps (jump, giggle, high five, spin) and to the game (cheer, think).
 */
export type GhaffiMood = 'idle' | 'cheer' | 'think';
export type GhaffiReaction = 'jump' | 'giggle' | 'five' | 'spin';

const ART = {w: 474, h: 891, pivot: [67.98, 31.18]};
const src = (n: string) => `./assets/ghaffi/${n}.webp`;
const REACTIONS: GhaffiReaction[] = ['jump', 'giggle', 'five', 'spin'];
export const REACTION_LINES: Record<GhaffiReaction, string[]> = {
  jump: ['Hore! Ayo main!', 'Lompat tinggi!', 'Yeay!'],
  giggle: ['Hihihi, geli!', 'Hahaha, geli sekali!'],
  five: ['Tos! Kamu hebat!', 'Tos dulu, yuk!'],
  spin: ['Wuuush, berputar!', 'Pusing, hihi!'],
};
type Particle = {id: number; x: number; kind: 'star' | 'heart'; dx: number; delay: number};
let pid = 0;

export function Ghaffi({mood = 'idle', size = 220, interactive = true, onReact, label = 'Ghaffi. Ketuk untuk bermain bersama', className = ''}: {
  mood?: GhaffiMood; size?: number | string; interactive?: boolean; onReact?: (r: GhaffiReaction) => void; label?: string; className?: string;
}) {
  const [blink, setBlink] = useState(false);
  const [talking, setTalking] = useState(false);
  const [mouthHalf, setMouthHalf] = useState(false);
  const [reaction, setReaction] = useState<GhaffiReaction | 'cheer' | 'think' | null>(null);
  const [wave, setWave] = useState(false);
  const [lean, setLean] = useState(0);
  const [particles, setParticles] = useState<Particle[]>([]);
  const next = useRef(0);
  const reactTimer = useRef<number | undefined>(undefined);

  // blinking: every 2–5 s, sometimes twice
  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 130);
        if (Math.random() < 0.25) window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 120); }, 280);
        loop();
      }, 2200 + Math.random() * 3000);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);
  // talking follows the narrator
  useEffect(() => {
    const on = (e: Event) => setTalking(!!(e as CustomEvent).detail);
    window.addEventListener('ghaffi:talk', on);
    return () => window.removeEventListener('ghaffi:talk', on);
  }, []);
  useEffect(() => {
    if (!talking) { setMouthHalf(false); return; }
    let t: number;
    const flap = () => { setMouthHalf(m => !m); t = window.setTimeout(flap, 110 + Math.random() * 90); };
    flap();
    return () => window.clearTimeout(t);
  }, [talking]);
  // a friendly wave every so often
  useEffect(() => {
    let t: number;
    const loop = () => { t = window.setTimeout(() => { setWave(true); window.setTimeout(() => setWave(false), 2300); loop(); }, 6500 + Math.random() * 5000); };
    loop();
    return () => window.clearTimeout(t);
  }, []);

  const burst = useCallback((n: number, kind?: 'star' | 'heart') => {
    const add = Array.from({length: n}, (_, i) => ({id: ++pid, x: 20 + Math.random() * 60, kind: kind || (Math.random() < .5 ? 'star' : 'heart') as 'star' | 'heart', dx: (Math.random() - .5) * 80, delay: i * 60}));
    setParticles(p => [...p, ...add]);
    window.setTimeout(() => setParticles(p => p.filter(q => !add.includes(q))), 1600);
  }, []);
  const play = useCallback((r: GhaffiReaction | 'cheer' | 'think', ms: number) => {
    window.clearTimeout(reactTimer.current);
    setReaction(null);
    requestAnimationFrame(() => setReaction(r));
    reactTimer.current = window.setTimeout(() => setReaction(null), ms);
  }, []);

  // the game asks for a mood: cheer on a right answer, think on a miss
  useEffect(() => {
    if (mood === 'cheer') { play('cheer', 1500); burst(8, 'star'); }
    else if (mood === 'think') play('think', 1300);
  }, [mood, play, burst]);

  function tap() {
    if (!interactive) return;
    const r = REACTIONS[next.current++ % REACTIONS.length];
    play(r, r === 'giggle' ? 900 : 800);
    burst(r === 'five' ? 4 : 6, r === 'giggle' ? 'heart' : undefined);
    onReact?.(r);
  }
  function move(e: RPointerEvent) {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setLean(Math.max(-1, Math.min(1, (e.clientX - (box.left + box.width / 2)) / (box.width / 2))));
  }
  const cls = `ghaffi ${reaction ? 'r-' + reaction : ''} ${wave && !reaction ? 'waving' : ''} ${talking ? 'talking' : ''} ${className}`;
  const style = {'--g-w': typeof size === 'number' ? `${size}px` : size, '--lean': `${lean * 4}deg`, '--pivot': `${ART.pivot[0]}% ${ART.pivot[1]}%`, aspectRatio: `${ART.w} / ${ART.h}`} as CSSProperties;
  const inner = <>
    <span className="g-shadow" aria-hidden="true"/>
    <span className="g-rig" aria-hidden="true">
      <span className="g-sway">
        <img className="g-arm" src={src('arm')} alt="" draggable={false}/>
        <img className="g-body" src={src('body')} alt="" draggable={false}/>
        <img className="g-blink" src={src('blink')} alt="" draggable={false} style={{opacity: blink ? 1 : 0}}/>
        <img className="g-mouth" src={src('mouth')} alt="" draggable={false} style={{opacity: mouthHalf ? 1 : 0}}/>
      </span>
    </span>
    {particles.map(p => <span key={p.id} className={`g-particle ${p.kind}`} style={{left: `${p.x}%`, '--dx': `${p.dx}px`, animationDelay: `${p.delay}ms`} as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="28" height="28">{p.kind === 'star'
        ? <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9Z" fill="#ffd23f" stroke="#2b1a12" strokeWidth="1.6" strokeLinejoin="round"/>
        : <path d="M12 20.5S3.5 15.4 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.4c0 6-8.5 11.1-8.5 11.1Z" fill="#ff6b8a" stroke="#2b1a12" strokeWidth="1.6" strokeLinejoin="round"/>}</svg>
    </span>)}
  </>;
  return interactive
    ? <button type="button" className={cls} style={style} onClick={tap} onPointerMove={move} onPointerLeave={() => setLean(0)} aria-label={label}>{inner}</button>
    : <span className={cls} style={style} role="img" aria-label={label}>{inner}</span>;
}
