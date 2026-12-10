import {useEffect, useState} from 'react';
import {syllableSession, letterSound} from '../data/curriculum';
import {speak, stopAll} from '../services/speech';
import type {Settings} from '../services/store';
import {Art} from './Art';
import {Guide} from './Guide';
import type {GhaffiMood} from './Ghaffi';

/**
 * Rangkai Suku Kata: tap the two tiles in order, they slide together and become a syllable (B + A = BA)
 * or a word with its photo (BO + LA = BOLA). Built for 3–4 year olds: no wrong answers, only the next tile glows.
 */
export default function SyllableGame({settings, offset, onDone}: {settings: Settings; offset: number; onDone: (attempts: number) => void}) {
  const [steps] = useState(() => syllableSession(offset));
  const [i, setI] = useState(0);
  const [tapped, setTapped] = useState(0);         // how many tiles of this step were tapped in order
  const [merged, setMerged] = useState(false);
  const [mood, setMood] = useState<GhaffiMood>('idle');
  const [message, setMessage] = useState('');
  const [taps, setTaps] = useState(0);
  const step = steps[i];
  const parts = step.parts;
  const joined = parts.join('');
  const say = (t: string) => speak(t, settings.narrator, 'id-ID');
  const soundOf = (p: string) => (step.type === 'syllable' ? letterSound[p] || p.toLowerCase() : p.toLowerCase());

  useEffect(() => {
    setTapped(0); setMerged(false); setMood('idle');
    const intro = step.type === 'syllable'
      ? `Sentuh huruf ${parts[0]}, lalu huruf ${parts[1]}. Kita gabungkan!`
      : `Ini gambar ${step.word}. Sentuh ${parts[0].toLowerCase()}, lalu ${parts[1].toLowerCase()}.`;
    setMessage(intro); say(intro);
    return stopAll;
  }, [i]);

  function tap(k: number) {
    setTaps(n => n + 1);
    if (merged) return;
    if (k !== tapped) { say(soundOf(parts[k])); setMessage(`Mulai dari ${parts[tapped]} dulu, ya. Yang bercahaya!`); return; }
    const n = tapped + 1;
    setTapped(n);
    say(soundOf(parts[k]));
    if (n === parts.length) {
      window.setTimeout(() => {
        setMerged(true); setMood('cheer');
        const done = step.type === 'syllable'
          ? `${soundOf(parts[0])}, ${soundOf(parts[1])}. ${joined.toLowerCase()}! Hebat!`
          : `${parts[0].toLowerCase()}, ${parts[1].toLowerCase()}. ${step.word}! Pintar!`;
        setMessage(step.type === 'syllable' ? `${parts[0]} + ${parts[1]} = ${joined}` : `${parts[0]} + ${parts[1]} = ${joined}`);
        say(done);
      }, 650);
    }
  }
  function next() {
    if (i === steps.length - 1) onDone(taps);
    else setI(i + 1);
  }
  return <section className="player sk-game" aria-label="Rangkai suku kata">
    <div className="round-bar"><span>Langkah {i + 1} dari {steps.length}</span><div className="dots" aria-hidden="true">{steps.map((_, k) => <i key={k} className={k <= i ? 'filled' : ''}/>)}</div><span>{step.type === 'syllable' ? 'Suku kata' : 'Kata'}</span></div>
    <Guide text={message} avatar={settings.avatar} celebrate={merged} mood={mood}/>
    <div className={`sk-stage ${merged ? 'merged' : ''} ${step.type}`}>
      {step.type === 'word' && <div className={`sk-photo ${merged ? 'big' : ''}`}><Art name={step.art} size={merged ? 170 : 120} real label={step.word}/></div>}
      <div className="sk-tiles">
        {parts.map((p, k) => <button key={`${i}-${k}`} type="button" className={`sk-tile t${k} ${tapped > k ? 'done' : ''} ${tapped === k && !merged ? 'glow' : ''}`}
          onClick={() => tap(k)} aria-label={`${p}, ${soundOf(p)}`}>{p}</button>)}
        {merged && <button type="button" className="sk-merged" onClick={() => say(step.type === 'syllable' ? joined.toLowerCase() : step.word)} aria-label={`${joined}. Ketuk untuk mendengar lagi`}>{joined}</button>}
      </div>
    </div>
    {merged
      ? <button className="primary next sk-next" autoFocus onClick={next}>{i === steps.length - 1 ? 'Lihat hasil bermain' : 'Lagi!'} →</button>
      : <div className="controls"><button onClick={() => say(message)}>↻ Ulangi</button></div>}
  </section>;
}
