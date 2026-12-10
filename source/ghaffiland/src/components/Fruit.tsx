import {useId, type ReactElement} from 'react';

/**
 * Semi-realistic fruit drawings for counting: shaded with gradients, a light glint and a soft shadow,
 * so a 3–4 year old recognises them instantly (the small round photos were too dark).
 */
export type FruitKind = 'apple' | 'orange' | 'strawberry' | 'banana' | 'grape';
export const FRUIT_LABEL: Record<FruitKind, string> = {apple: 'apel', orange: 'jeruk', strawberry: 'stroberi', banana: 'pisang', grape: 'anggur'};

export function Fruit({kind = 'apple', size = 64, wobble = true, label}: {kind?: FruitKind; size?: number; wobble?: boolean; label?: string}) {
  const id = useId().replace(/:/g, '');
  const g = (n: string) => `url(#${id}-${n})`;
  const shade = <ellipse cx="50" cy="94" rx="30" ry="5" fill="rgba(40,20,10,.18)"/>;
  const leaf = (x: number, y: number, r: number) => <path d={`M${x} ${y}c6-12 22-16 32-10-6 12-20 16-32 10Z`} transform={`rotate(${r} ${x} ${y})`} fill={g('leaf')} stroke="#2f6b25" strokeWidth="1.5"/>;
  const body: Record<FruitKind, ReactElement> = {
    apple: <>
      {shade}
      <path d="M50 28c-14-10-38-6-40 20-2 22 14 42 28 44 6 1 9-2 12-2s6 3 12 2c14-2 30-22 28-44-2-26-26-30-40-20Z" fill={g('apple')}/>
      <path d="M50 28c-14-10-38-6-40 20-2 22 14 42 28 44 6 1 9-2 12-2s6 3 12 2c14-2 30-22 28-44-2-26-26-30-40-20Z" fill={g('rim')}/>
      <ellipse cx="32" cy="44" rx="7" ry="11" fill="rgba(255,255,255,.55)" transform="rotate(-20 32 44)"/>
      <path d="M50 30c0-8 2-14 6-20" stroke="#6b4021" strokeWidth="4" strokeLinecap="round" fill="none"/>
      {leaf(55, 16, -20)}
    </>,
    orange: <>
      {shade}
      <circle cx="50" cy="54" r="38" fill={g('orange')}/>
      <circle cx="50" cy="54" r="38" fill={g('dimple')} opacity=".35"/>
      <circle cx="50" cy="54" r="38" fill={g('rim')}/>
      <ellipse cx="36" cy="40" rx="8" ry="11" fill="rgba(255,255,255,.5)" transform="rotate(-25 36 40)"/>
      <circle cx="50" cy="18" r="3.5" fill="#6b8f2a"/>{leaf(51, 17, -30)}
    </>,
    strawberry: <>
      {shade}
      <path d="M50 92C30 84 14 60 16 42c2-14 16-18 34-16 18-2 32 2 34 16 2 18-14 42-34 50Z" fill={g('straw')}/>
      <path d="M50 92C30 84 14 60 16 42c2-14 16-18 34-16 18-2 32 2 34 16 2 18-14 42-34 50Z" fill={g('rim')}/>
      {[[30, 44], [42, 40], [58, 40], [70, 44], [26, 56], [38, 54], [50, 52], [62, 54], [74, 56], [34, 66], [46, 66], [58, 66], [68, 66], [42, 78], [56, 78], [50, 86]].map(([x, y], i) =>
        <ellipse key={i} cx={x} cy={y} rx="1.8" ry="2.6" fill="#ffe07a" stroke="rgba(120,40,20,.35)" strokeWidth=".6"/>)}
      <ellipse cx="32" cy="42" rx="5" ry="8" fill="rgba(255,255,255,.45)" transform="rotate(-30 32 42)"/>
      <path d="M50 30l-16-6 10 10-14 4 16 2-6 10 10-8 10 8-6-10 16-2-14-4 10-10Z" fill={g('leaf')} stroke="#2f6b25" strokeWidth="1.5" strokeLinejoin="round"/>
    </>,
    banana: <>
      {shade}
      <path d="M18 30c-6 34 18 60 56 56 8-1 12-6 10-10-30 6-52-12-56-44-1-6-9-6-10-2Z" fill={g('banana')}/>
      <path d="M18 30c-6 34 18 60 56 56 8-1 12-6 10-10-30 6-52-12-56-44-1-6-9-6-10-2Z" fill={g('rim')}/>
      <path d="M26 40c4 22 20 38 46 40" stroke="rgba(160,110,20,.45)" strokeWidth="2" fill="none"/>
      <path d="M18 30c0-6 6-10 10-6" stroke="#5b3a1a" strokeWidth="5" strokeLinecap="round" fill="none"/>
      <circle cx="84" cy="77" r="3" fill="#5b3a1a"/>
      <ellipse cx="30" cy="54" rx="4" ry="12" fill="rgba(255,255,255,.4)" transform="rotate(-30 30 54)"/>
    </>,
    grape: <>
      {shade}
      {[[50, 32], [38, 42], [62, 42], [28, 54], [50, 52], [72, 54], [38, 64], [62, 64], [50, 74], [44, 84], [56, 84]].map(([x, y], i) =>
        <g key={i}><circle cx={x} cy={y} r="11" fill={g('grape')}/><circle cx={x - 3.5} cy={y - 4} r="3" fill="rgba(255,255,255,.55)"/></g>)}
      <path d="M50 22c0-6 2-10 6-14" stroke="#6b4021" strokeWidth="3.5" strokeLinecap="round" fill="none"/>{leaf(54, 14, -10)}
    </>,
  };
  return <svg className={`fruit fruit-${kind} ${wobble ? 'wobble' : ''}`} width={size} height={size} viewBox="0 0 100 100" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
    <defs>
      <radialGradient id={`${id}-apple`} cx="35%" cy="35%" r="75%"><stop offset="0" stopColor="#ff7a64"/><stop offset=".45" stopColor="#e8322c"/><stop offset="1" stopColor="#8f1414"/></radialGradient>
      <radialGradient id={`${id}-orange`} cx="38%" cy="35%" r="72%"><stop offset="0" stopColor="#ffd27a"/><stop offset=".5" stopColor="#ff9b1f"/><stop offset="1" stopColor="#d1650a"/></radialGradient>
      <radialGradient id={`${id}-straw`} cx="38%" cy="32%" r="78%"><stop offset="0" stopColor="#ff7f8a"/><stop offset=".5" stopColor="#e3263a"/><stop offset="1" stopColor="#9c0f20"/></radialGradient>
      <linearGradient id={`${id}-banana`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff08a"/><stop offset=".55" stopColor="#ffd23f"/><stop offset="1" stopColor="#e0a31a"/></linearGradient>
      <radialGradient id={`${id}-grape`} cx="35%" cy="32%" r="75%"><stop offset="0" stopColor="#b48cff"/><stop offset=".55" stopColor="#6d3fc4"/><stop offset="1" stopColor="#3d1f78"/></radialGradient>
      <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8fdc5a"/><stop offset="1" stopColor="#3c9a2e"/></linearGradient>
      <radialGradient id={`${id}-rim`} cx="50%" cy="50%" r="55%"><stop offset=".75" stopColor="rgba(0,0,0,0)"/><stop offset="1" stopColor="rgba(60,10,0,.28)"/></radialGradient>
      <pattern id={`${id}-dimple`} width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#b85a06"/></pattern>
    </defs>
    {body[kind]}
  </svg>;
}
