import type {Scene} from '../data/singalong';

/**
 * Animated SVG backdrops for "Lagu Animasi Ghaffi". Everything moves with CSS keyed to --beat (seconds per beat),
 * and `act` (from the current verse) switches on the matching action: wipers, horn, doors, cow, duck …
 */
const SOUNDS: Record<string, [string, string]> = {
  horn: ['Tin tin!', 'Beep beep!'], baby: ['Oek oek!', 'Wah wah!'], mom: ['Sst…', 'Shh…'], wipers: ['Sret sret!', 'Swish!'],
  cow: ['Mo… mo!', 'Moo!'], duck: ['Kwek kwek!', 'Quack!'], chicken: ['Kok kok!', 'Cluck!'],
};
export const actSound = (act: string | undefined, lang: 'id' | 'en') => (act && SOUNDS[act] ? SOUNDS[act][lang === 'id' ? 0 : 1] : '');

export function SongScene({scene, act, verse, lang, beatTick}: {scene: Scene; act?: string; verse: number; lang: 'id' | 'en'; beatTick: number}) {
  const sound = actSound(act, lang);
  return <svg className={`ss ss-${scene} act-${act || 'none'} v-${verse}`} viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Animasi lagu">
    {scene === 'bus' && <Bus/>}
    {scene === 'star' && <Stars/>}
    {scene === 'farm' && <Farm act={act}/>}
    {scene === 'boat' && <Boat/>}
    {scene === 'lamb' && <Lamb verse={verse}/>}
    {sound && <g className="ss-bubble" key={`${act}-${beatTick}`} transform={scene === 'bus' ? 'translate(520 120)' : 'translate(470 110)'}>
      <path d="M0 0h170a26 26 0 0 1 26 26v34a26 26 0 0 1-26 26H54l-26 24 4-24H0a26 26 0 0 1-26-26V26A26 26 0 0 1 0 0z" fill="#fff" stroke="#2b1a12" strokeWidth="4"/>
      <text x="85" y="56" textAnchor="middle">{sound}</text>
    </g>}
  </svg>;
}

const Cloud = ({x, y, s = 1}: {x: number; y: number; s?: number}) =>
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff"><ellipse cx="0" cy="0" rx="46" ry="22"/><ellipse cx="-30" cy="6" rx="30" ry="18"/><ellipse cx="34" cy="8" rx="30" ry="16"/><ellipse cx="6" cy="-14" rx="26" ry="20"/></g>;

function Bus() {
  const houses = [['#ff8f6b', 90, 120], ['#ffd166', 70, 160], ['#7bd389', 100, 110], ['#6cc4ff', 80, 150], ['#c49bff', 90, 130], ['#ff9fc4', 70, 170]] as const;
  return <>
    <rect width="800" height="450" fill="#9fdcff"/>
    <circle cx="690" cy="70" r="42" fill="#ffd94a"/>
    <g className="ss-drift"><Cloud x={140} y={70}/><Cloud x={460} y={50} s={.8}/><Cloud x={940} y={80}/><Cloud x={1260} y={60} s={.8}/></g>
    <g className="ss-city">{[0, 1].map(k => <g key={k} transform={`translate(${k * 800} 0)`}>{houses.map(([c, w, h], i) =>
      <g key={i}><rect x={i * 135 + 10} y={330 - h} width={w} height={h} rx="8" fill={c}/>{[0, 1, 2].map(r => <rect key={r} x={i * 135 + 24} y={330 - h + 16 + r * 34} width={w - 28} height="16" rx="4" fill="rgba(255,255,255,.65)"/>).slice(0, Math.floor(h / 45))}</g>)}
      <g transform="translate(40 0)"><rect x="560" y="250" width="10" height="80" fill="#7a5134"/><circle cx="565" cy="240" r="34" fill="#4caf63"/></g></g>)}</g>
    <rect y="330" width="800" height="120" fill="#5b5f6b"/>
    <g className="ss-road">{Array.from({length: 12}, (_, i) => <rect key={i} x={i * 140} y="386" width="70" height="10" rx="5" fill="#fff"/>)}</g>
    <g className="ss-bus" transform="translate(170 175)">
      <g className="ss-bus-body">
        <rect x="0" y="20" width="420" height="160" rx="30" fill="#ffc93c" stroke="#2b1a12" strokeWidth="5"/>
        <rect x="0" y="130" width="420" height="20" fill="#ff8a3d"/>
        {[24, 104, 184].map((x, i) => <g key={x}><rect x={x} y="42" width="66" height="58" rx="10" fill="#bfe9ff" stroke="#2b1a12" strokeWidth="4"/>
          <g className={`ss-face f${i}`}><circle cx={x + 33} cy="86" r="17" fill={['#f2c29b', '#d7a27a', '#f6d0b0'][i]}/><circle cx={x + 27} cy="83" r="2.6" fill="#2b1a12"/><circle cx={x + 39} cy="83" r="2.6" fill="#2b1a12"/><path d={`M${x + 27} 91q6 5 12 0`} stroke="#2b1a12" strokeWidth="2.4" fill="none"/></g></g>)}
        <g className="ss-baby"><circle cx="137" cy="86" r="11" fill="#ffd9bd"/></g>
        <g className="ss-door"><rect x="268" y="42" width="54" height="108" rx="6" fill="#ffe7a0" stroke="#2b1a12" strokeWidth="4"/><rect className="ss-door-l" x="270" y="44" width="25" height="104" fill="#9fd4ef"/><rect className="ss-door-r" x="295" y="44" width="25" height="104" fill="#9fd4ef"/></g>
        <rect x="336" y="42" width="66" height="70" rx="10" fill="#bfe9ff" stroke="#2b1a12" strokeWidth="4"/>
        <g className="ss-wiper"><line x1="369" y1="108" x2="369" y2="58" stroke="#2b1a12" strokeWidth="5" strokeLinecap="round"/></g>
        <circle cx="408" cy="140" r="10" fill="#fff6c2" stroke="#2b1a12" strokeWidth="3"/>
        <g className="ss-horn"><path d="M420 118l26-12v32l-26-12z" fill="#ff6b6b" stroke="#2b1a12" strokeWidth="3"/></g>
      </g>
      {[90, 330].map(x => <g key={x} transform={`translate(${x} 186)`}><g className="ss-wheel"><circle r="36" fill="#2b2b33"/><circle r="17" fill="#d8dce6"/>{[0, 60, 120].map(a => <rect key={a} x="-3" y="-30" width="6" height="60" rx="3" fill="#8d93a3" transform={`rotate(${a})`}/>)}<circle r="6" fill="#2b2b33"/></g></g>)}
    </g>
  </>;
}

function Stars() {
  const small = Array.from({length: 26}, (_, i) => [(i * 173) % 800, (i * 97) % 300 + 10, 3 + (i % 3) * 2, i % 5] as const);
  return <>
    <defs><radialGradient id="ss-night" cx=".5" cy="1" r="1"><stop offset="0" stopColor="#4b3a9c"/><stop offset="1" stopColor="#12153d"/></radialGradient></defs>
    <rect width="800" height="450" fill="url(#ss-night)"/>
    {small.map(([x, y, r, d], i) => <circle key={i} className={`ss-twinkle d${d}`} cx={x} cy={y} r={r} fill="#fff6c8"/>)}
    <g transform="translate(110 90)"><circle r="44" fill="#fff3b8"/><circle cx="18" cy="-10" r="40" fill="#20225a"/></g>
    <g className="ss-bigstar" transform="translate(560 205)">
      <g className="ss-bigstar-in"><path d="M0-110l30 68 74 6-56 49 17 72L0 47l-65 38 17-72-56-49 74-6z" fill="#ffd94a" stroke="#f2a516" strokeWidth="8" strokeLinejoin="round"/>
        <circle cx="-22" cy="-8" r="7" fill="#2b1a12"/><circle cx="22" cy="-8" r="7" fill="#2b1a12"/><path d="M-20 16q20 18 40 0" stroke="#2b1a12" strokeWidth="6" fill="none" strokeLinecap="round"/><circle cx="-38" cy="10" r="9" fill="#ff9f8c" opacity=".7"/><circle cx="38" cy="10" r="9" fill="#ff9f8c" opacity=".7"/></g>
    </g>
    <path d="M0 380q200-60 400 0t400 0v70H0z" fill="#1d2a5e"/><path d="M0 410q200-40 400 0t400 0v40H0z" fill="#16214d"/>
  </>;
}

function Animal({kind}: {kind?: string}) {
  if (kind === 'duck') return <g><ellipse cx="0" cy="0" rx="62" ry="42" fill="#fff" stroke="#2b1a12" strokeWidth="4"/><circle cx="48" cy="-46" r="30" fill="#fff" stroke="#2b1a12" strokeWidth="4"/><path d="M72-48l34 8-34 10z" fill="#ff9d2e" stroke="#2b1a12" strokeWidth="3"/><circle cx="56" cy="-54" r="5" fill="#2b1a12"/><path d="M-40-6q20 22 46 4" stroke="#c9d3da" strokeWidth="5" fill="none"/><path d="M-10 40v18m24-18v18" stroke="#ff9d2e" strokeWidth="6"/></g>;
  if (kind === 'chicken') return <g><ellipse cx="0" cy="0" rx="52" ry="46" fill="#c8693a" stroke="#2b1a12" strokeWidth="4"/><circle cx="34" cy="-46" r="28" fill="#c8693a" stroke="#2b1a12" strokeWidth="4"/><path d="M22-74q6-16 14-4 6-14 14 0 8-10 10 6" fill="#e8343a" stroke="#2b1a12" strokeWidth="3"/><path d="M58-48l22 6-22 8z" fill="#ffc12e" stroke="#2b1a12" strokeWidth="3"/><circle cx="42" cy="-52" r="5" fill="#2b1a12"/><path d="M-50-10q-30-20-20 20" fill="#8a3f1f"/><path d="M-10 44v18m20-18v18" stroke="#ffc12e" strokeWidth="6"/></g>;
  return <g><rect x="-80" y="-44" width="150" height="86" rx="40" fill="#fff" stroke="#2b1a12" strokeWidth="4"/><path d="M-50-40q20 20 0 40q-20 6-24-14z" fill="#2b1a12"/><path d="M20 10q24-4 30 26h-40z" fill="#2b1a12"/>
    <g transform="translate(76 -40)"><rect x="-30" y="-30" width="66" height="64" rx="26" fill="#fff" stroke="#2b1a12" strokeWidth="4"/><ellipse cx="6" cy="20" rx="30" ry="18" fill="#ffb7c0" stroke="#2b1a12" strokeWidth="3"/><circle cx="-6" cy="-6" r="5" fill="#2b1a12"/><circle cx="18" cy="-6" r="5" fill="#2b1a12"/><path d="M-30-24l-18-12m66 12l18-12" stroke="#2b1a12" strokeWidth="6" strokeLinecap="round"/></g>
    {[-60, -30, 20, 50].map(x => <rect key={x} x={x} y="36" width="16" height="34" rx="6" fill="#fff" stroke="#2b1a12" strokeWidth="4"/>)}</g>;
}

function Farm({act}: {act?: string}) {
  return <>
    <rect width="800" height="450" fill="#a8e2ff"/><circle cx="110" cy="80" r="46" fill="#ffd94a" className="ss-sun"/>
    <g className="ss-drift"><Cloud x={330} y={70}/><Cloud x={720} y={50} s={.8}/><Cloud x={1130} y={70}/></g>
    <path d="M0 280q200-50 420 0t380-10v180H0z" fill="#79c95b"/><rect y="320" width="800" height="130" fill="#5fb548"/>
    <g transform="translate(560 150)"><rect x="0" y="60" width="190" height="140" fill="#d6453d" stroke="#2b1a12" strokeWidth="5"/><path d="M-16 66L95 0l111 66z" fill="#8f2a25" stroke="#2b1a12" strokeWidth="5" strokeLinejoin="round"/><rect x="65" y="120" width="60" height="80" fill="#fff4dc" stroke="#2b1a12" strokeWidth="4"/><path d="M65 120l60 80m0-80l-60 80" stroke="#d6453d" strokeWidth="5"/></g>
    {Array.from({length: 9}, (_, i) => <rect key={i} x={i * 60 + 10} y="300" width="14" height="60" rx="4" fill="#fff4dc" stroke="#9a7b56" strokeWidth="3"/>)}
    <rect x="0" y="318" width="540" height="10" fill="#fff4dc"/><rect x="0" y="342" width="540" height="10" fill="#fff4dc"/>
    <g className="ss-animal" key={act} transform="translate(300 330)"><g className="ss-hop"><Animal kind={act}/></g></g>
    {[120, 230, 470].map((x, i) => <g key={x} className={`ss-flower d${i}`} transform={`translate(${x} 410)`}><circle r="9" fill="#ffd94a"/>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx="0" cy="-14" r="9" fill={['#ff7aa8', '#ffffff', '#c49bff'][i]} transform={`rotate(${a})`}/>)}</g>)}
  </>;
}

function Boat() {
  return <>
    <rect width="800" height="450" fill="#ffd9a8"/><circle cx="640" cy="120" r="58" fill="#ff9e5a"/>
    <g className="ss-drift"><Cloud x={200} y={80}/><Cloud x={560} y={60} s={.7}/><Cloud x={1000} y={90}/></g>
    <path d="M0 230q160-60 330 0t300-10 170 10v40H0z" fill="#6fbf73"/>
    <rect y="250" width="800" height="200" fill="#3fa9dd"/>
    <g className="ss-fish"><path d="M0 0q30-26 60 0q-30 26-60 0zm60 0l22-16v32z" fill="#ff8a3d"/><circle cx="16" cy="-4" r="4" fill="#2b1a12"/></g>
    <g className="ss-boat" transform="translate(300 268)">
      <g className="ss-bob">
        <g transform="translate(62 -44)"><circle r="26" fill="#f2c29b" stroke="#2b1a12" strokeWidth="4"/><path d="M-26-6q4-28 26-28t26 24q-14-12-26-12t-26 16z" fill="#2b1a12"/><circle cx="-9" cy="-2" r="3.5" fill="#2b1a12"/><circle cx="9" cy="-2" r="3.5" fill="#2b1a12"/><path d="M-9 10q9 8 18 0" stroke="#2b1a12" strokeWidth="3" fill="none" strokeLinecap="round"/><rect x="-20" y="22" width="40" height="34" rx="12" fill="#3f8cff"/></g>
        <g className="ss-oar" transform="translate(64 0)"><line x1="0" y1="-10" x2="-110" y2="56" stroke="#7a5134" strokeWidth="9" strokeLinecap="round"/><ellipse cx="-118" cy="62" rx="24" ry="11" fill="#7a5134" transform="rotate(-30 -118 62)"/></g>
        <path d="M-20 0h210l-30 56H10z" fill="#e8553c" stroke="#2b1a12" strokeWidth="5" strokeLinejoin="round"/><rect x="-20" y="-4" width="210" height="14" rx="6" fill="#ffd166" stroke="#2b1a12" strokeWidth="4"/>
      </g>
    </g>
    {[0, 1, 2].map(r => <g key={r} className={`ss-wave w${r}`}>{Array.from({length: 10}, (_, i) => <path key={i} d={`M${i * 180 - 180} ${300 + r * 46}q45-22 90 0t90 0`} stroke="rgba(255,255,255,.7)" strokeWidth="6" fill="none" strokeLinecap="round"/>)}</g>)}
  </>;
}

function Lamb({verse}: {verse: number}) {
  return <>
    <rect width="800" height="450" fill="#c6ecff"/><circle cx="700" cy="80" r="44" fill="#ffd94a"/>
    <g className="ss-drift"><Cloud x={180} y={80}/><Cloud x={520} y={60} s={.8}/><Cloud x={980} y={70}/></g>
    <path d="M0 300q220-80 420-10t380-20v180H0z" fill="#8fd16a"/><rect y="350" width="800" height="100" fill="#74bf55"/>
    {verse > 0 && <g transform="translate(520 150)"><rect x="0" y="50" width="220" height="150" fill="#ffe08a" stroke="#2b1a12" strokeWidth="5"/><path d="M-14 56L110 0l124 56z" fill="#e85d4a" stroke="#2b1a12" strokeWidth="5" strokeLinejoin="round"/><rect x="88" y="120" width="44" height="80" fill="#7a5134"/><rect x="20" y="80" width="44" height="34" fill="#bfe9ff" stroke="#2b1a12" strokeWidth="3"/><rect x="156" y="80" width="44" height="34" fill="#bfe9ff" stroke="#2b1a12" strokeWidth="3"/><line x1="110" y1="0" x2="110" y2="-40" stroke="#2b1a12" strokeWidth="4"/><path d="M110-40h34l-8 10 8 10h-34z" fill="#ff5d5d"/></g>}
    <g className="ss-lamb-walk" transform="translate(220 330)"><g className="ss-hop">
      <g fill="#fff" stroke="#2b1a12" strokeWidth="4">{[-50, -20, 20, 50].map(x => <rect key={x} x={x - 7} y="20" width="14" height="44" rx="6" fill="#4a3a35"/>)}
        <path d="M-74 0a30 30 0 0 1 30-40a30 30 0 0 1 50-6a30 30 0 0 1 50 14a28 28 0 0 1-4 54a30 30 0 0 1-50 10a30 30 0 0 1-50 0a28 28 0 0 1-26-32z"/></g>
      <g transform="translate(70 -34)"><ellipse rx="28" ry="24" fill="#4a3a35"/><ellipse cx="-24" cy="-8" rx="14" ry="7" fill="#4a3a35" transform="rotate(-25 -24 -8)"/><circle cx="-2" cy="-6" r="4" fill="#fff"/><circle cx="12" cy="-6" r="4" fill="#fff"/><circle cx="-2" cy="-6" r="2" fill="#2b1a12"/><circle cx="12" cy="-6" r="2" fill="#2b1a12"/><path d="M-6-32q10-16 22 0" fill="#fff" stroke="#2b1a12" strokeWidth="3"/></g>
    </g></g>
    {[90, 400, 680].map((x, i) => <g key={x} className={`ss-flower d${i}`} transform={`translate(${x} 410)`}><circle r="9" fill="#ffd94a"/>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx="0" cy="-14" r="9" fill={['#ff7aa8', '#ffffff', '#c49bff'][i]} transform={`rotate(${a})`}/>)}</g>)}
  </>;
}
