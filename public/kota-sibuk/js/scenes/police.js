import { G, H, go, burst, confetti, tween, wait, rand, pick } from '../core.js';
import { C, paint, rr, circ, sky, sun, clouds, tree, car, policeCar, ambulance, mixerTruck, duck, kid, cat, shadow } from '../art.js';
import { UI, homeButton, hand, caption } from '../ui.js';
import { sfx, speak, siren } from '../audio.js';

const ROAD_T = 290, ROAD_B = 500, CS = 0.5;
const LANES = { 1: 488, '-1': 392 };
const ROUNDS = [
  { kind: 'ducks', who: 'Keluarga bebek' },
  { kind: 'kids', who: 'Teman-teman sekolah' },
  { kind: 'cats', who: 'Keluarga kucing' },
];

export default {
  bg: C.sky1,
  enter() {
    this.ui = new UI();
    homeButton(this.ui, () => go('map'));
    this.light = 'green';
    this.cars = []; this.spawnT = { 1: 0.2, '-1': 1.2 };
    this.group = []; this.state = 'intro'; this.round = 0; this.idle = 0;
    this.pc = { lights: false, bob: 0 };
    for (let i = 0; i < 3; i++) { this.addCar(1, -200 + i * 420); this.addCar(-1, G.W + 200 - i * 420); }
    this.next();
  },
  exit() { if (this.stopSiren) this.stopSiren(); },
  get zx() { return G.W * 0.45; },
  get lx() { return G.W * 0.45 + 270; },
  addCar(dir, x) {
    const kind = pick(['car', 'car', 'car', 'ambulance', 'mixer']);
    this.cars.push({ dir, x, v: 220, wheel: 0, kind, color: pick([C.purple, C.blue, C.pink, C.green, C.orange, C.yellow]), bump: 0, mustStop: this.light !== 'green' });
  },
  stopX(dir) { return dir > 0 ? this.zx - 75 - 142 * CS : this.zx + 75 + 142 * CS; },
  zebraClear() { return this.cars.every((c) => Math.abs(c.x - this.zx) > 70 * CS * 2 + 70 && (!c.mustStop || c.v < 5 || Math.abs(c.x - this.zx) > 420)); },
  async next() {
    if (this.round >= ROUNDS.length) {
      this.state = 'done';
      sfx('win'); confetti(G.W / 2, 300, 80);
      speak('Hebat! Semua sudah menyeberang dengan aman!');
      await wait(2.4);
      go('reward', { from: 'police' });
      return;
    }
    const r = ROUNDS[this.round];
    this.state = 'arrive';
    const n = r.kind === 'ducks' ? 4 : r.kind === 'kids' ? 3 : 3;
    this.group = Array.from({ length: n }, (_, i) => ({ x: -80 - i * 70, y: 655, step: rand(0, 3), i, s: r.kind === 'ducks' ? (i === 0 ? 0.9 : 0.55) : r.kind === 'cats' ? (i === 0 ? 0.7 : 0.45) : 0.75 }));
    this.kind = r.kind;
    if (r.kind === 'ducks') sfx('quack'); else if (r.kind === 'cats') sfx('meow');
    await Promise.all(this.group.map((g, i) => tween(g, { x: this.zx - 30 - i * 62 }, 2.2, 'outQuad')));
    this.state = 'wait'; this.idle = 0;
    speak(r.who + ' mau menyeberang. Ketuk lampunya, jadikan merah!');
  },
  async tapLight() {
    if (this.state !== 'wait') { sfx('boing'); return; }
    this.state = 'stopping'; this.idle = 0;
    this.light = 'yellow'; sfx('pop'); speak('Kuning, pelan-pelan.');
    for (const c of this.cars) c.mustStop = (this.stopX(c.dir) - c.x) * c.dir > 40;
    await wait(1.1);
    this.light = 'red'; sfx('whistle'); speak('Merah! Mobil berhenti.');
    while (!this.zebraClear()) await wait(0.15);
    await wait(0.4);
    this.state = 'crossing';
    speak('Ayo menyeberang di zebra cross!');
    if (this.kind === 'ducks') sfx('quack'); else if (this.kind === 'cats') sfx('meow');
    await Promise.all(this.group.map((g, i) => wait(i * 0.25).then(() => tween(g, { y: 272, x: this.zx + 10 - i * 10 }, 3.2, 'inOutQuad'))));
    sfx('win'); burst(this.zx, 250, 24, { color: ['#FFD34D', '#fff'], type: 'star', speed: 420, g: 300 });
    speak('Hore! Sampai di seberang.');
    await wait(1.2);
    this.light = 'green'; sfx('count', 4); speak('Hijau. Mobil boleh jalan lagi.');
    for (const c of this.cars) c.mustStop = false;
    this.state = 'leave';
    await Promise.all(this.group.map((g, i) => tween(g, { x: G.W + 120 + i * 70 }, 3, 'inQuad')));
    this.round++;
    await wait(0.6);
    this.next();
  },
  down(p) {
    if (this.ui.down(p)) return;
    const lx = this.lx;
    if (p.x > lx - 150 && p.x < lx + 150 && p.y > 530 && p.y < 650) { this.tapLight(); return; }
    const px = this.zx - 330;
    if (Math.abs(p.x - px) < 90 && p.y > 600) {
      this.pc.lights = !this.pc.lights; sfx('whistle');
      if (this.pc.lights) this.stopSiren = siren('police', 0.06); else if (this.stopSiren) { this.stopSiren(); this.stopSiren = null; }
      return;
    }
    for (const c of this.cars) {
      const y = LANES[c.dir];
      if (Math.abs(p.x - c.x) < 80 && p.y > y - 90 && p.y < y + 10) { sfx('honk'); c.bump = 1; return; }
    }
  },
  update(dt) {
    this.ui.update(dt);
    this.idle += dt;
    for (const g of this.group) if (this.state === 'arrive' || this.state === 'crossing' || this.state === 'leave') g.step += dt * 9;
    for (const dir of [1, -1]) {
      this.spawnT[dir] -= dt;
      const lane = this.cars.filter((c) => c.dir === dir);
      const edge = dir > 0 ? -220 : G.W + 220;
      const clear = lane.every((c) => Math.abs(c.x - edge) > 240);
      if (this.light === 'green' && this.spawnT[dir] <= 0 && clear && lane.length < 5) { this.addCar(dir, edge); this.spawnT[dir] = rand(1.6, 3.2); }
    }
    const stopping = this.light !== 'green';
    for (const c of this.cars) {
      let target = 230;
      const sx = this.stopX(c.dir), before = (sx - c.x) * c.dir;
      if (stopping && c.mustStop) target = Math.min(target, Math.sqrt(Math.max(0, before) * 2 * 500));
      for (const o of this.cars) {
        if (o === c || o.dir !== c.dir) continue;
        const gap = (o.x - c.x) * c.dir;
        if (gap > 0) target = Math.min(target, Math.max(0, (gap - 175) * 2.6));
      }
      c.v = target < c.v ? target : c.v + (target - c.v) * Math.min(1, dt * 3);
      c.x += c.v * c.dir * dt;
      if (stopping && c.mustStop && (this.stopX(c.dir) - c.x) * c.dir < 0) { c.x = this.stopX(c.dir); c.v = 0; }
      c.wheel += (c.v * dt) / 15;
      c.bump = Math.max(0, c.bump - dt * 3);
    }
    this.cars = this.cars.filter((c) => c.x > -320 && c.x < G.W + 320);
  },
  draw(ctx) {
    const W = G.W, zx = this.zx, lx = this.lx;
    sky(ctx, W, H);
    sun(ctx, W - 120, 80, 38);
    clouds(ctx, W, 8, 50);
    const cols = ['#FF9E7A', '#8FC6FF', '#FFD36E', '#B9A2FF', '#9BE58B', '#FFA8C9'];
    for (let i = 0, x = -20; x < W + 40; i++) {
      const w = 150 + ((i * 37) % 60), h = 140 + ((i * 53) % 90);
      rr(ctx, x, 230 - h, w, h + 10, [12, 12, 0, 0]); paint(ctx, cols[i % cols.length]);
      for (let r = 0; r < Math.floor(h / 60); r++) for (let c2 = 0; c2 < Math.floor(w / 55); c2++) { rr(ctx, x + 16 + c2 * 50, 230 - h + 20 + r * 56, 30, 30, 5); paint(ctx, C.glass, 3); }
      x += w + 14;
    }
    ctx.fillStyle = '#DCD7E8'; ctx.fillRect(-40, 230, W + 80, 60); ctx.fillStyle = C.ink; ctx.fillRect(-40, 286, W + 80, 5);
    ctx.fillStyle = C.road; ctx.fillRect(-40, ROAD_T, W + 80, ROAD_B - ROAD_T);
    ctx.fillStyle = '#FFF8E7'; for (let x = -20; x < W; x += 110) { rr(ctx, x, 391, 60, 8, 4); ctx.fill(); }
    ctx.fillStyle = C.white; for (let y = ROAD_T + 10; y < ROAD_B - 10; y += 34) { rr(ctx, zx - 65, y, 130, 20, 4); ctx.fill(); }
    ctx.fillStyle = C.white; ctx.fillRect(zx - 75 - 18, 399, 8, ROAD_B - 399); ctx.fillRect(zx + 75 + 10, ROAD_T, 8, 391 - ROAD_T);
    ctx.fillStyle = '#DCD7E8'; ctx.fillRect(-40, ROAD_B, W + 80, H - ROAD_B + 40); ctx.fillStyle = C.ink; ctx.fillRect(-40, ROAD_B - 2, W + 80, 5);
    for (let i = 0; i < 3; i++) tree(ctx, 90 + i * (W / 3) + (i === 1 ? 260 : 0), 284, 0.45, i);
    const sorted = [...this.cars].sort((a, b) => LANES[a.dir] - LANES[b.dir]);
    for (const c of sorted) {
      const y = LANES[c.dir];
      ctx.save(); ctx.translate(c.x, y - c.bump * 10); ctx.scale(CS * c.dir, CS);
      shadow(ctx, 0, 0, 300);
      const o = { wheel: c.wheel, bob: Math.sin(G.t * 10 + c.x * 0.1) * (c.v > 20 ? 2 : 0), color: c.color, lights: true, spin: G.t * 2 };
      if (c.kind === 'ambulance') ambulance(ctx, o); else if (c.kind === 'mixer') mixerTruck(ctx, o); else car(ctx, o);
      ctx.restore();
    }
    // police car on the pavement
    ctx.save(); ctx.translate(zx - 330, 708); ctx.scale(0.46, 0.46); shadow(ctx, 0, 0, 300); policeCar(ctx, { lights: this.pc.lights, wheel: 0 }); ctx.restore();
    // crossers
    for (const g of this.group) {
      ctx.save(); ctx.translate(g.x, g.y);
      if (this.kind === 'ducks') duck(ctx, { s: g.s, step: g.step, color: g.i === 0 ? C.white : '#FFE066' });
      else if (this.kind === 'cats') { ctx.translate(0, Math.abs(Math.sin(g.step)) * -6); cat(ctx, { s: g.s, happy: this.state === 'crossing' || this.state === 'leave' }); }
      else kid(ctx, { s: g.s, step: g.step, shirt: [C.yellow, C.pink, C.blue][g.i % 3], bag: [C.red, C.green, C.orange][g.i % 3], hair: ['#3b2a20', '#1d1b38', '#7a4a2a'][g.i % 3], skin: ['#F5C9A0', '#C98B58', '#E8B48A'][g.i % 3], wave: this.state === 'leave' });
      ctx.restore();
    }
    // traffic light
    ctx.save(); ctx.translate(lx, 0);
    rr(ctx, -10, 600, 20, 116, 6); paint(ctx, C.grayD);
    const pulse = this.state === 'wait' ? 1 + Math.sin(G.t * 6) * 0.04 : 1;
    ctx.translate(0, 590); ctx.scale(pulse, pulse);
    rr(ctx, -140, -52, 280, 104, 30); paint(ctx, '#3a3350');
    [['red', -86, '#FF4D4D'], ['yellow', 0, '#FFD23F'], ['green', 86, '#4CD964']].forEach(([n, x, col]) => {
      const on = this.light === n;
      if (on) { ctx.fillStyle = col + '55'; circ(ctx, x, 0, 56); ctx.fill(); }
      circ(ctx, x, 0, 36); paint(ctx, on ? col : '#5a5470', 4);
      if (on) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; circ(ctx, x - 10, -12, 10); ctx.fill(); }
    });
    ctx.restore();
    if (this.state === 'wait' && this.idle > 2.5) hand(ctx, lx - 80, 600, 'tap');
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
    caption(ctx);
  },
};
