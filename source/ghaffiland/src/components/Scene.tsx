import type {ReactNode} from 'react';
import {Art} from './Art';

/**
 * Full-bleed illustrated scenes for the worlds and home cards.
 * Vivid flat colour, thick ink outlines and a halftone texture, drawn in a 400×320 box and cropped to fill.
 */
const INK = '#2b1a12';

type Palette = {sky: [string, string]; far: string; near: string; ground: string; leaf: string; leafDark: string};
const PALETTES: Record<string, Palette> = {
  read: {sky: ['#5cc8ff', '#d4f4ff'], far: '#8fd6a0', near: '#59c36a', ground: '#3fa152', leaf: '#5fd068', leafDark: '#2f9e48'},
  math: {sky: ['#ffb347', '#ffe6a8'], far: '#f6c15a', near: '#8fcf55', ground: '#5aa83c', leaf: '#7fd04f', leafDark: '#3f9a35'},
  english: {sky: ['#7fdcff', '#e8fbff'], far: '#a5e3a0', near: '#6fcf62', ground: '#47a94a', leaf: '#62cc5a', leafDark: '#2f9a43'},
  hijaiyah: {sky: ['#3a2a8f', '#8a6be0'], far: '#5b4bb8', near: '#4a3a9c', ground: '#36287a', leaf: '#6b58cc', leafDark: '#3c2e86'},
  colors: {sky: ['#ff9ad1', '#ffe1f1'], far: '#ffd36e', near: '#7fd37f', ground: '#4fb35c', leaf: '#6fd36a', leafDark: '#349d49'},
  games: {sky: ['#ffa36b', '#ffe0c4'], far: '#ffcf6e', near: '#83cf5e', ground: '#4ea543', leaf: '#74cf55', leafDark: '#3a9a3f'},
  songs: {sky: ['#b28cff', '#f0e6ff'], far: '#d6c2ff', near: '#9e82f0', ground: '#7a5fd6', leaf: '#a58bf5', leafDark: '#6c50c8'},
  videos: {sky: ['#ffd23f', '#fff3c2'], far: '#ffb347', near: '#ff8f5a', ground: '#e8703f', leaf: '#ffa25e', leafDark: '#d9622f'},
  story: {sky: ['#8be0c8', '#e6fff6'], far: '#bfe9a8', near: '#7fd06a', ground: '#4fae4e', leaf: '#6fd060', leafDark: '#349a46'},
  sky: {sky: ['#4fb4ff', '#dff4ff'], far: '#ffffff', near: '#8fd46a', ground: '#5aa83c', leaf: '#6fd060', leafDark: '#349a46'},
  stickers: {sky: ['#ffcf3f', '#fff6cf'], far: '#ffe28a', near: '#ffd05a', ground: '#f0b53a', leaf: '#ffd86a', leafDark: '#e0a52a'},
};

function Defs({id, p}: {id: string; p: Palette}) {
  return <defs>
    <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.sky[0]}/><stop offset="1" stopColor={p.sky[1]}/></linearGradient>
    <pattern id={`${id}-dots`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r="1.15" fill={INK} opacity=".16"/></pattern>
  </defs>;
}
const Cloud = ({x, y, s = 1}: {x: number; y: number; s?: number}) =>
  <g transform={`translate(${x} ${y}) scale(${s})`}><g className="sc-drift"><path d="M-34 10c-12 0-14-18 0-19 2-14 22-17 28-6 6-9 24-7 25 6 14 0 15 19 0 19Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round"/></g></g>;
const Sun = ({x, y, r = 26, moon = false}: {x: number; y: number; r?: number; moon?: boolean}) => moon
  ? <g><path d={`M${x + 6} ${y - r}a${r} ${r} 0 1 0 ${r * .7} ${r * 1.75}a${r * .8} ${r * .8} 0 1 1 ${-r * .7} ${-r * 1.75}Z`} fill="#ffe27a" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/></g>
  : <g className="sc-spin" style={{transformOrigin: `${x}px ${y}px`}}>
      {Array.from({length: 10}, (_, i) => <path key={i} transform={`rotate(${i * 36} ${x} ${y})`} d={`M${x} ${y - r - 6}l5 -12l5 12Z`} fill="#ffd23f" stroke={INK} strokeWidth="2.5" strokeLinejoin="round"/>)}
      <circle cx={x} cy={y} r={r} fill="#ffd23f" stroke={INK} strokeWidth="3.5"/>
      <circle cx={x - 8} cy={y - 8} r={r * .28} fill="#fff" opacity=".55"/>
    </g>;
/** Big leafy tree framing the edge of the scene, like a picture-book border. */
const Tree = ({x, y, s = 1, p, flip = false}: {x: number; y: number; s?: number; p: Palette; flip?: boolean}) =>
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}><g className="sc-sway">
    <path d="M-8 0C-4-40-10-70-2-110l14 2C6-70 16-40 14 0Z" fill="#9c5a32" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
    <path d="M-2-78c14-6 24-18 30-30" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round"/>
    <path d="M-62-104c-22-6-24-40 2-44-2-30 34-40 50-20 14-26 58-18 56 12 28 4 26 44 0 48 2 22-30 30-44 14-14 16-46 12-48-8-16 6-24 2-16-2Z" fill={p.leaf} stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
    <path d="M-40-118c10 4 20 2 28-6M10-132c10 6 22 6 30-2M-20-150c6 6 16 8 24 4" fill="none" stroke={p.leafDark} strokeWidth="4" strokeLinecap="round"/>
  </g></g>;
const Grass = ({y, color}: {y: number; color: string}) =>
  <g fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round">{[30, 70, 118, 160, 214, 262, 300, 344, 380].map((x, i) =>
    <path key={i} d={`M${x} ${y + (i % 3) * 6}l4 -12m4 12l6 -10`} stroke={i % 2 ? INK : color}/>)}</g>;
function Land({id, p, horizon = 200}: {id: string; p: Palette; horizon?: number}) {
  return <>
    <rect width="400" height="320" fill={`url(#${id}-sky)`}/>
    <path d={`M0 ${horizon - 10}C70 ${horizon - 50} 140 ${horizon - 30} 200 ${horizon - 40}S330 ${horizon - 70} 400 ${horizon - 30}V320H0Z`} fill={p.far} stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
    <path d={`M0 ${horizon + 20}C90 ${horizon - 10} 170 ${horizon + 30} 260 ${horizon + 10}S360 ${horizon - 4} 400 ${horizon + 12}V320H0Z`} fill={p.near} stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
    <path d={`M0 ${horizon + 70}C120 ${horizon + 40} 260 ${horizon + 80} 400 ${horizon + 52}V320H0Z`} fill={p.ground} stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
    <rect y={horizon + 40} width="400" height={280 - horizon} fill={`url(#${id}-dots)`}/>
  </>;
}
/** Place one of the app's 100×100 drawings at (x, y) with the given size. */
const Thing = ({name, x, y, size, rot = 0, cls}: {name: string; x: number; y: number; size: number; rot?: number; cls?: string}) =>
  <g transform={`translate(${x - size / 2} ${y - size / 2}) rotate(${rot} ${size / 2} ${size / 2})`}><g className={cls}><Art name={name} size={size}/></g></g>;
const Letter = ({ch, x, y, color, rot = 0, size = 34}: {ch: string; x: number; y: number; color: string; rot?: number; size?: number}) =>
  <g transform={`rotate(${rot} ${x} ${y})`}><g className="sc-float">
    <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx="9" fill={color} stroke={INK} strokeWidth="3.5"/>
    <text x={x} y={y + size * .3} textAnchor="middle" fontSize={size * .78} fontWeight="800" fill={INK} fontFamily="'Baloo 2','Arial Rounded MT Bold',sans-serif">{ch}</text>
  </g></g>;

const SUBJECTS: Record<string, (p: Palette) => ReactNode> = {
  read: () => <>
    <g className="sc-bob">
      <path d="M200 268c-40-18-86-16-122-4V164c36-12 82-14 122 4Z" fill="#fff8e8" stroke={INK} strokeWidth="4" strokeLinejoin="round"/>
      <path d="M200 268c40-18 86-16 122-4V164c-36-12-82-14-122 4Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round"/>
      <path d="M200 168v100M96 188c26-8 56-8 82 2M96 210c26-8 56-8 82 2M96 232c26-8 56-8 82 2M222 190c26-10 56-10 82-2M222 212c26-10 56-10 82-2" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none"/>
      <path d="M78 264c40-12 82-12 122 4 40-16 82-16 122-4v10c-40-12-82-12-122 4-40-16-82-16-122-4Z" fill="#ff7a59" stroke={INK} strokeWidth="4" strokeLinejoin="round"/>
    </g>
    <Letter ch="A" x={120} y={118} color="#ffd23f" rot={-12}/><Letter ch="B" x={200} y={92} color="#ff8fb1" rot={6} size={38}/><Letter ch="C" x={282} y={122} color="#7fdcff" rot={14}/>
  </>,
  math: () => <>
    <g className="sc-sway" style={{transformOrigin: '200px 270px'}}>
      <path d="M192 272c4-40 0-70 6-104h14c4 34 0 64 6 104Z" fill="#9c5a32" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
      <path d="M120 170c-30-4-30-50 4-52 4-34 56-44 76-16 20-28 74-18 76 18 32 2 30 50-2 50-4 22-40 26-58 12-18 16-56 14-62-4-14 4-26 0-34-8Z" fill="#6fd060" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
      {[[150, 140], [196, 118], [244, 134], [176, 168], [226, 164]].map(([x, y], i) => <Thing key={i} name="apple" x={x} y={y} size={36}/>)}
    </g>
    <Thing name="basket" x={292} y={262} size={70}/>
    <Letter ch="1" x={80} y={104} color="#fff" rot={-10}/><Letter ch="2" x={330} y={88} color="#ffd23f" rot={10}/><Letter ch="3" x={92} y={214} color="#7fdcff" rot={8} size={30}/>
  </>,
  english: () => <>
    <Thing name="dog" x={142} y={222} size={120} cls="sc-bob"/>
    <Thing name="cat" x={262} y={226} size={112} cls="sc-bob2"/>
    <Thing name="butterfly" x={206} y={118} size={54} cls="sc-float"/>
    <g transform="translate(318 70)"><rect x="-44" y="-22" width="88" height="44" rx="22" fill="#fff" stroke={INK} strokeWidth="3.5"/><path d="M-20 20l-8 16 22-14" fill="#fff" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/><text y="9" textAnchor="middle" fontSize="25" fontWeight="800" fill={INK} fontFamily="'Baloo 2',sans-serif">Hello!</text></g>
  </>,
  hijaiyah: () => <>
    {[[40, 40], [90, 80], [150, 30], [330, 110], [370, 50], [250, 60]].map(([x, y], i) => <path key={i} className="sc-twinkle" style={{animationDelay: `${i * .3}s`}} d={`M${x} ${y - 9}l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z`} fill="#ffe27a" stroke={INK} strokeWidth="2" strokeLinejoin="round"/>)}
    <g>
      <rect x="150" y="172" width="100" height="90" fill="#fff4d6" stroke={INK} strokeWidth="4"/>
      <path d="M140 176c0-50 120-50 120 0Z" fill="#ffd23f" stroke={INK} strokeWidth="4" strokeLinejoin="round"/>
      <path d="M200 120v-16" stroke={INK} strokeWidth="4" strokeLinecap="round"/><circle cx="200" cy="100" r="6" fill="#ffd23f" stroke={INK} strokeWidth="3"/>
      <path d="M186 262v-34c0-18 28-18 28 0v34Z" fill="#6b58cc" stroke={INK} strokeWidth="3.5"/>
      <rect x="112" y="150" width="22" height="112" fill="#fff4d6" stroke={INK} strokeWidth="4"/><path d="M106 152l17-26 17 26Z" fill="#ffd23f" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
      <rect x="266" y="150" width="22" height="112" fill="#fff4d6" stroke={INK} strokeWidth="4"/><path d="M260 152l17-26 17 26Z" fill="#ffd23f" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/>
    </g>
    <g className="sc-float" fontFamily="'Amiri','Noto Naskh Arabic',serif" fontWeight="700" fill="#fff" stroke={INK} strokeWidth="2.5" paintOrder="stroke">
      <text x="62" y="186" fontSize="52">ا</text><text x="320" y="196" fontSize="48">ب</text><text x="330" y="262" fontSize="44">ت</text>
    </g>
  </>,
  colors: () => <>
    {['#ff5a5f', '#ff9f1c', '#ffd23f', '#5ccf6a', '#4fa9ff', '#a66bff'].map((c, i) =>
      <path key={c} d={`M${40 + i * 14} 250a${160 - i * 14} ${150 - i * 14} 0 0 1 ${320 - i * 28} 0`} fill="none" stroke={c} strokeWidth="14"/>)}
    <path d="M40 250a160 150 0 0 1 320 0M110 250a90 80 0 0 1 180 0" fill="none" stroke={INK} strokeWidth="3"/>
    <g className="sc-float"><circle cx="96" cy="116" r="26" fill="#4fa9ff" stroke={INK} strokeWidth="3.5"/><path d="M96 142v40" stroke={INK} strokeWidth="2.5"/></g>
    <g className="sc-float2"><path d="M300 88l30 52h-60Z" fill="#ff8fb1" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/><path d="M300 140v40" stroke={INK} strokeWidth="2.5"/></g>
    <g className="sc-float"><rect x="182" y="60" width="44" height="44" rx="6" fill="#ffd23f" stroke={INK} strokeWidth="3.5"/><path d="M204 104v36" stroke={INK} strokeWidth="2.5"/></g>
    <Thing name="palette" x={200} y={258} size={84} rot={-8}/>
  </>,
  games: () => <>
    <Thing name="puzzle" x={130} y={210} size={110} rot={-10} cls="sc-bob"/>
    <Thing name="cards" x={272} y={214} size={108} rot={8} cls="sc-bob2"/>
    <Thing name="search" x={206} y={112} size={64} rot={-14} cls="sc-float"/>
    <Thing name="star" x={84} y={96} size={44} cls="sc-twinkle"/><Thing name="star" x={332} y={84} size={36} cls="sc-twinkle"/>
  </>,
  songs: () => <>
    {[['♪', 120, 120, -10], ['♫', 200, 90, 6], ['♪', 280, 124, 12]].map(([t, x, y, r], i) =>
      <g key={i} className="sc-float"><text x={x} y={y} transform={`rotate(${r} ${x} ${y})`} fontSize="64" fontWeight="800" fill="#fff" stroke={INK} strokeWidth="3" paintOrder="stroke" textAnchor="middle">{t}</text></g>)}
    <Thing name="flower" x={200} y={232} size={96} cls="sc-bob"/>
  </>,
  videos: () => <>
    <g className="sc-bob"><rect x="118" y="120" width="164" height="112" rx="18" fill="#2b2140" stroke={INK} strokeWidth="4"/><path d="M186 152l40 24-40 24Z" fill="#ffd23f" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/><path d="M170 232l-18 32M230 232l18 32" stroke={INK} strokeWidth="4" strokeLinecap="round"/></g>
    <Thing name="star" x={84} y={100} size={40} cls="sc-twinkle"/><Thing name="star" x={322} y={92} size={34} cls="sc-twinkle"/>
  </>,
  story: () => <>
    <Thing name="basket" x={200} y={238} size={110} cls="sc-bob"/>
    <Thing name="apple" x={128} y={262} size={44}/><Thing name="bread" x={278} y={262} size={48}/>
    <Thing name="butterfly" x={290} y={120} size={44} cls="sc-float"/>
  </>,
  sky: () => <>
    {[[110, 210, 90], [210, 170, 110], [312, 136, 80]].map(([x, y, w], i) => <g key={i} className={i % 2 ? 'sc-bob2' : 'sc-bob'}>
      <rect x={x - w / 2} y={y} width={w} height="16" rx="8" fill="#6fd060" stroke={INK} strokeWidth="3.5"/>
      <path d={`M${x - w / 2 + 6} ${y + 16}h${w - 12}l-10 34h${-(w - 32)}Z`} fill="#a8693c" stroke={INK} strokeWidth="3.5" strokeLinejoin="round"/></g>)}
    <Thing name="apple" x={210} y={140} size={40} cls="sc-float"/><Thing name="star" x={312} y={104} size={36} cls="sc-twinkle"/>
    <path d="M120 196q40-70 90-44" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="6 8"/>
  </>,
  stickers: () => <>
    {[[110, 170, 70, -12], [200, 130, 96, 0], [290, 176, 66, 12]].map(([x, y, s, r], i) => <Thing key={i} name="star" x={x} y={y} size={s} rot={r} cls="sc-twinkle"/>)}
  </>,
};


/** Ghaffi's playroom: the stage behind the animated mascot. */
function Playroom({label}: {label?: string}) {
  const block = (x: number, y: number, s: number, c: string, ch: string, rot = 0) =>
    <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x={-s / 2} y={-s} width={s} height={s} rx="5" fill={c} stroke={INK} strokeWidth="3"/>
      <text y={-s * .24} textAnchor="middle" fontSize={s * .7} fontWeight="800" fill="#fff" stroke={INK} strokeWidth="1.5" paintOrder="stroke" fontFamily="'Baloo 2',sans-serif">{ch}</text></g>;
  return <svg className="scene" viewBox="0 0 400 320" preserveAspectRatio="xMidYMax slice" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
    <defs>
      <linearGradient id="pr-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffeccc"/><stop offset="1" stopColor="#ffd6a3"/></linearGradient>
      <linearGradient id="pr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5cc8ff"/><stop offset="1" stopColor="#c8f0ff"/></linearGradient>
      <pattern id="pr-dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r="1.1" fill={INK} opacity=".1"/></pattern>
    </defs>
    <rect width="400" height="320" fill="url(#pr-wall)"/>
    <rect width="400" height="250" fill="url(#pr-dots)"/>
    <g><rect x="22" y="26" width="128" height="112" rx="14" fill="url(#pr-sky)" stroke={INK} strokeWidth="4"/>
      <circle cx="58" cy="60" r="15" fill="#ffd23f" stroke={INK} strokeWidth="3"/>
      <g className="sc-drift"><path d="M84 92c-10 0-11-14 0-15 2-11 18-13 22-4 5-7 19-5 20 5 11 0 12 14 0 14Z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round"/></g>
      <path d="M86 26v112M22 82h128" stroke={INK} strokeWidth="4"/><rect x="16" y="134" width="140" height="10" rx="5" fill="#fff" stroke={INK} strokeWidth="3"/></g>
    <g transform="translate(330 74)">{['#ff5a5f', '#ffd23f', '#5ccf6a', '#4fa9ff'].map((c, i) => <path key={c} d={`M${-46 + i * 9} 0a${46 - i * 9} ${46 - i * 9} 0 0 1 ${92 - i * 18} 0`} fill="none" stroke={c} strokeWidth="9"/>)}
      <path d="M-50 0h100" stroke={INK} strokeWidth="3"/></g>
    <g><rect x="262" y="150" width="128" height="10" rx="4" fill="#b9733e" stroke={INK} strokeWidth="3"/>
      {block(282, 150, 26, '#ff5a5f', 'A', -4)}{block(310, 150, 26, '#4fa9ff', 'B', 3)}{block(338, 150, 26, '#5ccf6a', 'C', -2)}
      <g transform="translate(372 150)"><circle cy="-17" r="15" fill="#4fa9ff" stroke={INK} strokeWidth="3"/><path d="M-9-24c6 2 6 8 0 11M4-30c6 4 3 12-3 13" stroke="#5ccf6a" strokeWidth="5" fill="none" strokeLinecap="round"/><path d="M0-2v4" stroke={INK} strokeWidth="3"/></g>
      <rect x="262" y="206" width="128" height="10" rx="4" fill="#b9733e" stroke={INK} strokeWidth="3"/>
      {[['#ff8fb1', 0], ['#ffd23f', 1], ['#a66bff', 2], ['#5ccf6a', 3]].map(([c, i]) => <rect key={String(c)} x={272 + Number(i) * 15} y={172} width="13" height="34" rx="3" fill={String(c)} stroke={INK} strokeWidth="2.5"/>)}
    </g>
    <path d="M0 244h400v76H0Z" fill="#e9b57f" stroke={INK} strokeWidth="4"/>
    <path d="M0 268h400M0 294h400M90 244v24M230 244v24M160 268v26M320 268v26M60 294v26M280 294v26" stroke="#c98d55" strokeWidth="2.5"/>
    <ellipse cx="200" cy="296" rx="160" ry="30" fill="#ff8fb1" stroke={INK} strokeWidth="3.5"/>
    <ellipse cx="200" cy="296" rx="118" ry="21" fill="#ffd23f" stroke={INK} strokeWidth="3"/>
    <ellipse cx="200" cy="296" rx="74" ry="13" fill="#7fdcff" stroke={INK} strokeWidth="3"/>
    <g transform="translate(40 262)"><path d="M-16 0h32l-5 28h-22Z" fill="#ff7a59" stroke={INK} strokeWidth="3" strokeLinejoin="round"/>
      <g className="sc-sway"><path d="M0 0c-4-20-22-26-28-18 10 2 16 10 28 18Zm0 0c2-24 18-34 26-26-10 4-18 14-26 26Zm0 0c-2-18 4-30 2-40-8 10-8 26-2 40Z" fill="#5ccf6a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round"/></g></g>
    {block(84, 300, 30, '#a66bff', '1', -6)}{block(108, 304, 22, '#ffd23f', '2', 8)}
    <g transform="translate(330 290)"><g className="sc-bob"><circle r="20" fill="#ff5a5f" stroke={INK} strokeWidth="3.5"/><path d="M-20 0h40M0-20c-10 10-10 30 0 40" stroke="#fff" strokeWidth="4" fill="none"/><circle r="20" fill="none" stroke={INK} strokeWidth="3.5"/></g></g>
  </svg>;
}

export function Scene({id, label, compact = false}: {id: string; label?: string; compact?: boolean}) {
  if (id === 'playroom') return <Playroom label={label}/>;
  const p = PALETTES[id] || PALETTES.read;
  const night = id === 'hijaiyah';
  const sid = `sc-${id}${compact ? '-c' : ''}`;
  return <svg className="scene" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
    <Defs id={sid} p={p}/>
    <Land id={sid} p={p} horizon={night ? 214 : 200}/>
    {night ? <Sun x={318} y={64} r={28} moon/> : <Sun x={id === 'math' ? 300 : 64} y={58}/>}
    {!night && <><Cloud x={id === 'math' ? 96 : 300} y={50}/><Cloud x={190} y={30} s={.7}/></>}
    {!compact && <><Tree x={14} y={300} s={1.05} p={p}/><Tree x={388} y={296} s={.95} p={p} flip/></>}
    {SUBJECTS[id]?.(p)}
    <Grass y={292} color={p.leafDark}/>
  </svg>;
}
