import {describe,it,expect} from 'vitest';
import {levelLayout,levelRng,PHYS,WORLDS} from '../src/games/skyhop';

/** Every island must be reachable with one jump, so a 3–4 year old is never stuck. */
describe('Skyhop levels',()=>{
 for(let w=0;w<WORLDS.length;w++) it(`${WORLDS[w].name}: real gaps that one jump always clears`,()=>{
  const L=levelLayout(w,levelRng(w));
  expect(L.length).toBeGreaterThanOrEqual(14);
  for(let i=1;i<L.length;i++){
   const a=L[i-1],b=L[i];const gap=(b.x-b.w/2)-(a.x+a.w/2);const climb=b.top-a.top;
   expect(gap,`gap ${i}`).toBeGreaterThanOrEqual(.79);expect(gap,`gap ${i}`).toBeLessThanOrEqual(1.56);
   expect(climb,`climb ${i}`).toBeLessThanOrEqual(.51);
   // flight time until the jump comes back down to the next island's height, then distance covered walking speed
   const v=PHYS.JUMP,g=PHYS.G;const t=(v+Math.sqrt(v*v-2*g*Math.max(0,climb)))/g;
   expect(PHYS.SPEED*t,`reach ${i}`).toBeGreaterThan(gap+.2);
  }
 });
 it('levels are the same every time (seeded) and differ per world',()=>{
  expect(levelLayout(0,levelRng(0))).toEqual(levelLayout(0,levelRng(0)));
  expect(levelLayout(1,levelRng(1))[3].x).not.toBe(levelLayout(0,levelRng(0))[3].x);
 });
});
