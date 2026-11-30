import { G, H, go, burst, particle, tween, wait, rand } from '../core.js';
import { C, paint, rr, circ, excavator, dumpTruck, mixerTruck, fireTruck, policeCar, ambulance, bulldozer, crane, shadow, bigText } from '../art.js';
import { UI, homeButton, hand, caption } from '../ui.js';
import { sfx, speak, siren, engine } from '../audio.js';

const LIST = [
  { id: 'excavator', name: 'Ekskavator', en: 'Excavator', color: C.yellow },
  { id: 'dump', name: 'Truk Jungkit', en: 'Dump truck', color: C.orange },
  { id: 'mixer', name: 'Truk Molen', en: 'Cement mixer', color: '#C9C3DA' },
  { id: 'bulldozer', name: 'Buldoser', en: 'Bulldozer', color: C.yellowD },
  { id: 'fire', name: 'Mobil Damkar', en: 'Fire truck', color: C.red },
  { id: 'police', name: 'Mobil Polisi', en: 'Police car', color: C.blue },
  { id: 'ambulance', name: 'Ambulans', en: 'Ambulance', color: C.white },
  { id: 'crane', name: 'Derek', en: 'Crane', color: C.yellow },
];

export default {
  bg: '#3a3350',
  enter() {
    this.ui = new UI();
    homeButton(this.ui, () => go('map'));
    this.ui.add({ x: 90, y: 400, r: 56, icon: 'left', color: C.white, onTap: () => this.shift(-1) });
    this.ui.add({ x: () => G.W - 90, y: 400, r: 56, icon: 'right', color: C.white, onTap: () => this.shift(1) });
    this.i = 0; this.v = { x: 0, wheel: 0, bob: 0, a1: -0.8, a2: 1.3, a3: 0.9, tilt: 0, load: 0.6, spin: 0, spinV: 1, ladderAng: 0, ladderExt: 0, lift: 0, lights: false, swing: 0, rope: 120, trolley: 0, jump: 0 };
    this.busy = false; this.idle = 0; this.swipe = null;
    wait(0.5).then(() => this.announce());
  },
  exit() { if (this.stopS) this.stopS(); },
  announce() {
    const it = LIST[this.i];
    speak(it.name);
    setTimeout(() => { if (G.sceneName === 'garage' && LIST[this.i] === it) speak(it.en, 'en-US'); }, 1400);
  },
  async shift(dir) {
    if (this.busy) return;
    this.busy = true; this.idle = 0;
    if (this.stopS) { this.stopS(); this.stopS = null; }
    this.v.lights = false;
    const eng = engine(0.05); eng.set(1);
    const out = { x: this.v.x };
    const spin = setInterval(() => { this.v.wheel += 0.35 * dir; }, 16);
    await tween(this.v, { x: -dir * (G.W / 2 + 380) }, 0.55, 'inQuad');
    this.i = (this.i + dir + LIST.length) % LIST.length;
    this.v.x = dir * (G.W / 2 + 380);
    Object.assign(this.v, { a1: -0.8, a2: 1.3, a3: 0.9, tilt: 0, ladderAng: 0, ladderExt: 0, lift: 0, spinV: 1, swing: 0, trolley: 0 });
    await tween(this.v, { x: 0 }, 0.7, 'outBack');
    clearInterval(spin); eng.stop(); void out;
    burst(G.W / 2, 600, 14, { color: ['#fff', '#FFD34D'], type: 'star', speed: 380, g: 500 });
    this.announce();
    this.busy = false;
  },
  async act() {
    if (this.busy) return;
    this.busy = true; this.idle = 0;
    const v = this.v, id = LIST[this.i].id;
    v.jump = 1; tween(v, { jump: 0 }, 0.6, 'outBounce');
    if (id === 'excavator') {
      sfx('dig');
      await tween(v, { a1: -1.2, a2: 0.6, a3: -0.6 }, 0.5); await tween(v, { a1: -0.4, a2: 1.6, a3: 0.8 }, 0.5); await tween(v, { a1: -0.8, a2: 1.3, a3: 0.9 }, 0.4);
    } else if (id === 'dump') {
      sfx('dump');
      await tween(v, { tilt: 0.75 }, 0.6);
      for (let i = 0; i < 20; i++) particle({ x: G.W / 2 - 170, y: 520 + rand(-20, 20), vx: rand(-160, -40), vy: rand(-40, 80), g: 1200, size: rand(7, 12), color: C.dirt, life: 0.7 });
      await wait(0.4); await tween(v, { tilt: 0 }, 0.5);
    } else if (id === 'mixer') {
      sfx('whoosh'); await tween(v, { spinV: 8 }, 0.4); await wait(0.8); await tween(v, { spinV: 1 }, 0.6);
    } else if (id === 'bulldozer') {
      sfx('thud'); await tween(v, { lift: 1 }, 0.5, 'outBack'); await wait(0.3); await tween(v, { lift: 0 }, 0.4); G.shake = 6;
    } else if (id === 'fire') {
      v.lights = true; this.stopS = siren('fire');
      sfx('ladder'); await tween(v, { ladderAng: -0.6 }, 0.7); await tween(v, { ladderExt: 140 }, 0.6);
      await wait(0.6); await tween(v, { ladderExt: 0 }, 0.5); await tween(v, { ladderAng: 0 }, 0.5);
      if (this.stopS) { this.stopS(); this.stopS = null; } v.lights = false;
    } else if (id === 'police') {
      v.lights = true; this.stopS = siren('police'); sfx('whistle');
      await wait(2); if (this.stopS) { this.stopS(); this.stopS = null; } v.lights = false;
    } else if (id === 'ambulance') {
      v.lights = true; this.stopS = siren('ambulance');
      await wait(2); if (this.stopS) { this.stopS(); this.stopS = null; } v.lights = false;
    } else if (id === 'crane') {
      sfx('whoosh'); await tween(v, { swing: 1.2, trolley: 1 }, 0.9); await tween(v, { rope: 220 }, 0.5); await tween(v, { rope: 120, swing: 0, trolley: 0 }, 0.9);
    }
    this.announce();
    this.busy = false;
  },
  down(p) {
    if (this.ui.down(p)) return;
    this.swipe = { x: p.x, used: false };
  },
  move(p) {
    const s = this.swipe;
    if (!s || s.used) return;
    if (Math.abs(p.x - s.x) > 80) { s.used = true; this.shift(p.x < s.x ? 1 : -1); }
  },
  up(p) {
    const s = this.swipe; this.swipe = null;
    if (!s || s.used) return;
    if (Math.abs(p.x - G.W / 2) < 280 && p.y > 220 && p.y < 650) this.act();
  },
  update(dt) {
    this.ui.update(dt);
    this.idle += dt;
    this.v.spin += dt * this.v.spinV;
  },
  draw(ctx) {
    const W = G.W, it = LIST[this.i], v = this.v;
    const g = ctx.createRadialGradient(W / 2, 260, 40, W / 2, 360, W * 0.6);
    g.addColorStop(0, '#6d5fa3'); g.addColorStop(1, '#2e2845');
    ctx.fillStyle = g; ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 9; i++) { const x = (i / 8) * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 40, 520); ctx.lineTo(x + 40, 520); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,240,180,0.18)';
    ctx.beginPath(); ctx.moveTo(W / 2 - 60, 0); ctx.lineTo(W / 2 + 60, 0); ctx.lineTo(W / 2 + 360, 620); ctx.lineTo(W / 2 - 360, 620); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4b4270'; ctx.fillRect(-40, 600, W + 80, 200);
    ctx.fillStyle = '#5a5185'; ctx.beginPath(); ctx.ellipse(W / 2, 612, 380, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke();
    bigText(ctx, it.name, W / 2, 110, 76, it.color === C.white ? '#FFFFFF' : it.color);
    bigText(ctx, it.en, W / 2, 180, 38, '#E9E3FF');
    ctx.save(); ctx.translate(W / 2 + v.x, 612 - Math.sin(v.jump * Math.PI) * 30); const k = it.id === 'crane' ? 0.85 : 1.05; ctx.scale(k, k);
    shadow(ctx, 0, 0, 360, 0.35);
    const o = { ...v, face: true, bob: Math.sin(G.t * 3) * 1.5, cannon: false };
    ({ excavator, dump: dumpTruck, mixer: mixerTruck, bulldozer, fire: fireTruck, police: policeCar, ambulance, crane })[it.id](ctx, o);
    ctx.restore();
    for (let i = 0; i < LIST.length; i++) { circ(ctx, W / 2 + (i - (LIST.length - 1) / 2) * 30, 690, i === this.i ? 10 : 7); paint(ctx, i === this.i ? C.yellow : 'rgba(255,255,255,0.5)', 3); }
    if (!this.busy && this.idle > 3) hand(ctx, W / 2 + 30, 420, 'tap');
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
  },
};
