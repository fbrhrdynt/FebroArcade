import {describe,it,expect} from 'vitest';
import {levelLayout,levelRng,PHYS,LEVELS} from '../src/games/skyhop';

/** Every island must be reachable with one jump in its worst position, so a 3–4 year old is never stuck. */
const reach=(climb:number)=>{const v=PHYS.JUMP,g=PHYS.G;if(climb>v*v/(2*g))return 0;const t=(v+Math.sqrt(v*v-2*g*Math.max(0,climb)))/g;return PHYS.SPEED*t;};
describe('Skyhop levels',()=>{
 it('has eight levels, getting longer',()=>{expect(LEVELS).toHaveLength(8);for(let i=1;i<LEVELS.length;i++)expect(LEVELS[i].islands).toBeGreaterThanOrEqual(LEVELS[i-1].islands);});
 for(const L of LEVELS) it(`${L.name}: every gap clears with one jump, also next to moving islands`,()=>{
  const P=levelLayout(L,levelRng(L));
  expect(P.length).toBe(L.islands);
  for(let i=1;i<P.length;i++){
   const a=P[i-1],b=P[i];
   const ax=a.move?.axis==='x'?a.move.amp:0,bx=b.move?.axis==='x'?b.move.amp:0,ay=a.move?.axis==='y'?a.move.amp:0,by=b.move?.axis==='y'?b.move.amp:0;
   const gap=(b.x-b.w/2)-(a.x+a.w/2);
   expect(gap-ax-bx,`never overlapping ${i}`).toBeGreaterThan(.15);
   const worstGap=gap+ax+bx,worstClimb=b.top-a.top+ay+by;
   expect(gap,`gap ${i}`).toBeGreaterThanOrEqual(.79);
   expect(worstClimb,`climb ${i}`).toBeLessThanOrEqual(1.01);
   expect(reach(worstClimb),`reach ${i}`).toBeGreaterThan(worstGap+.2);
   // the way back is reachable too
   expect(reach(a.top-b.top+ay+by),`back ${i}`).toBeGreaterThan(worstGap+.2);
  }
 });
 it('levels are the same every time (seeded) and differ per level',()=>{
  expect(levelLayout(LEVELS[0],levelRng(LEVELS[0]))).toEqual(levelLayout(LEVELS[0],levelRng(LEVELS[0])));
  expect(levelLayout(LEVELS[1],levelRng(LEVELS[1]))[3].x).not.toBe(levelLayout(LEVELS[0],levelRng(LEVELS[0]))[3].x);
 });
 it('later levels have moving islands and mushroom springs',()=>{
  const all=LEVELS.map(L=>levelLayout(L,levelRng(L)));
  expect(all.slice(2).some(P=>P.some(p=>p.move))).toBe(true);
  expect(all.some(P=>P.some(p=>p.spring!==undefined))).toBe(true);
 });
});
