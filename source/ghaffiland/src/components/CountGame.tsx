import {useEffect, useRef, useState} from 'react';
import {countObjects, countRounds, numberName} from '../data/curriculum';
import {speak, stopAll} from '../services/speech';
import type {Settings} from '../services/store';
import {Art} from './Art';
import {Guide} from './Guide';
import type {GhaffiMood} from './Ghaffi';

const LABEL: Record<string, string> = {apple: 'apel', ball: 'bola', duck: 'bebek', banana: 'pisang', car: 'mobil', fish: 'ikan'};

/**
 * Hitung Bersama Ghaffi: tap each object, it hops into the basket and Ghaffi counts aloud.
 * Then pick how many are in the basket. Rounds grow from 1–5 (3–4 years) to 10 at higher levels.
 */
export default function CountGame({settings, offset, onDone}: {settings: Settings; offset: number; onDone: (attempts: number) => void}) {
  const [rounds] = useState(() => countRounds(settings.level, offset));
  const [r, setR] = useState(0);
  const [inBasket, setInBasket] = useState<number[]>([]);
  const [flying, setFlying] = useState<Record<number, {x: number; y: number}>>({});
  const [phase, setPhase] = useState<'count' | 'ask' | 'right'>('count');
  const [misses, setMisses] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [mood, setMood] = useState<GhaffiMood>('idle');
  const [message, setMessage] = useState('');
  const basket = useRef<HTMLDivElement>(null);
  const n = rounds[r];
  const kind = countObjects[(offset + r) % countObjects.length];
  const say = (t: string) => speak(t, settings.narrator, 'id-ID');
  const options = (() => {
    const set = new Set([n, Math.max(1, n - 1), Math.min(10, n + 1)]);
    if (set.size < 3) set.add(n + 2 <= 10 ? n + 2 : n - 2);
    const arr = [...set].sort((a, b) => a - b);
    return arr.map((_, k) => arr[(k + r) % arr.length]);
  })();

  useEffect(() => {
    setInBasket([]); setFlying({}); setPhase('count'); setMisses(0); setMood('idle');
    const t = `Ayo masukkan ${LABEL[kind]} ke keranjang. Sentuh satu per satu sambil menghitung!`;
    setMessage(t); say(t);
    return stopAll;
  }, [r]);

  function tapObject(k: number, e: React.MouseEvent<HTMLButtonElement>) {
    if (inBasket.includes(k) || phase !== 'count') return;
    const from = e.currentTarget.getBoundingClientRect(), to = basket.current!.getBoundingClientRect();
    setFlying(f => ({...f, [k]: {x: to.left + to.width / 2 - (from.left + from.width / 2), y: to.top + to.height * .35 - (from.top + from.height / 2)}}));
    const count = inBasket.length + 1;
    setInBasket(b => [...b, k]);
    say(numberName(count));
    setMessage(`${count}… ${numberName(count)}!`);
    if (count === n) window.setTimeout(() => {
      setPhase('ask');
      const t = `Ada berapa ${LABEL[kind]} di keranjang?`;
      setMessage(t); say(t);
    }, 900);
  }
  function pick(v: number) {
    if (phase !== 'ask') return;
    setAttempts(a => a + 1);
    if (v === n) {
      setPhase('right'); setMood('cheer');
      const t = `Betul! Ada ${numberName(n)} ${LABEL[kind]}. Hebat!`;
      setMessage(t); say(t);
    } else {
      setMisses(m => m + 1); setMood('idle'); requestAnimationFrame(() => setMood('think'));
      const t = `Hampir! Kita hitung lagi bersama: ${Array.from({length: n}, (_, k) => numberName(k + 1)).join(', ')}.`;
      setMessage(t); say(t);
    }
  }
  function next() { if (r === rounds.length - 1) onDone(attempts); else setR(r + 1); }

  return <section className="player cg-game" aria-label="Hitung bersama Ghaffi">
    <div className="round-bar"><span>Ronde {r + 1} dari {rounds.length}</span><div className="dots" aria-hidden="true">{rounds.map((_, k) => <i key={k} className={k <= r ? 'filled' : ''}/>)}</div><span>Sampai {Math.max(...rounds)}</span></div>
    <Guide text={message} avatar={settings.avatar} celebrate={phase === 'right'} mood={mood}/>
    <div className="cg-stage">
      {phase === 'count' ? <div className="cg-table" aria-label={`${n} ${LABEL[kind]} untuk dihitung`}>
        {Array.from({length: n}, (_, k) => {
          const f = flying[k];
          return <button key={`${r}-${k}`} type="button" className={`cg-obj ${f ? 'gone' : ''}`} disabled={!!f}
            style={{rotate: `${((k * 37) % 17) - 8}deg`, ...(f ? {transform: `translate(${f.x}px, ${f.y}px) scale(.35)`} : {})}}
            onClick={e => tapObject(k, e)} aria-label={`${LABEL[kind]} ${k + 1}`}><Art name={kind} size={74} real/></button>;
        })}
      </div> : <div className="cg-choices" role="group" aria-label="Pilih jumlahnya">
        {options.map(v => <button key={v} type="button" disabled={phase === 'right' && v !== n} className={`cg-choice ${misses >= 2 && v === n ? 'hinted' : ''} ${phase === 'right' && v === n ? 'correct' : ''}`} onClick={() => pick(v)} aria-label={`${v}, ${numberName(v)}`}>
          <strong>{v}</strong><span className="cg-dots" aria-hidden="true">{Array.from({length: v}, (_, k) => <i key={k}/>)}</span>
        </button>)}
      </div>}
      <div className="cg-basket" ref={basket} aria-live="polite">
        <span className="cg-count" key={inBasket.length}>{inBasket.length}</span>
        <span className="cg-inside" aria-hidden="true">{inBasket.map(k => <span key={k} className="cg-mini"><Art name={kind} size={34} real/></span>)}</span>
        <Art name="basket" size={120}/>
      </div>
    </div>
    {phase === 'right' && <button className="primary next" autoFocus onClick={next}>{r === rounds.length - 1 ? 'Lihat hasil bermain' : 'Lagi!'} →</button>}
    {phase === 'count' && <div className="controls"><button onClick={() => say(message)}>↻ Ulangi</button></div>}
  </section>;
}
