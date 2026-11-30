import { G, H, go, burst, confetti, particle, tween, wait, rand, persist } from '../core.js';
import { C, paint, rr, sky, sun, clouds, hills, tree, excavator, excavatorTip, dumpTruck, crane, house, shadow, ell } from '../art.js';
import { UI, homeButton, hand, caption } from '../ui.js';
import { sfx, speak, engine } from '../audio.js';

const GY = 612, ES = 0.85, TS = 0.85;
const P = {
  REST: { a1: -0.8, a2: 1.3, a3: 0.9 },
  DIG: { a1: -0.3, a2: 1.55, a3: 0.5 },
  SCOOP: { a1: -0.32, a2: 1.45, a3: -0.5 },
  LIFT: { a1: -0.9, a2: 1.1, a3: -0.6 },
  OVER: { a1: -0.5, a2: 0.95, a3: -0.5 },
  DUMP: { a1: -0.5, a2: 0.95, a3: 1.7 },
};
const WORDS = ['satu', 'dua', 'tiga', 'empat', 'lima'];
const WALLS = ['#FFD36E', '#8FD3FF', '#FF9EC4', '#9BE58B'];
const ROOFS = ['#F2524A', '#4F7BFF', '#A67CFF', '#FF8A3D'];

export default {
  bg: C.sky1,
  enter(params) {
    this.phase = params.phase || 'dig';
    this.ui = new UI();
    homeButton(this.ui, () => go('map'));
    this.idle = 0; this.busy = false;
    this.eng = null;
    if (this.phase === 'dig') this.enterDig(); else this.enterHouse();
  },
  exit() { if (this.eng) { this.eng.stop(); this.eng = null; } },

  // ---------------- phase 1: dig & load ----------------
  enterDig() {
    const W = G.W;
    this.ex = { x: W * 0.52, face: 1, wheel: 0, bob: 0, load: 0, ...P.REST };
    const tip = excavatorTip(P.DUMP);
    const bedX = this.ex.x - tip.x * ES;
    this.truck = { x: bedX - 56 * TS, load: 0, tilt: 0, wheel: 0, bob: 0, face: -1 };
    this.mound = { x: this.ex.x + excavatorTip(P.DIG).x * ES, h: 1 };
    this.count = 0;
    this.goBtn = this.ui.add({ x: () => G.W / 2, y: 270, r: 70, icon: 'left', color: C.green, pulse: true, visible: false, onTap: () => this.driveAway() });
    wait(0.6).then(() => speak('Ketuk tanahnya! Ekskavator akan menggali.'));
  },
  async pose(target, dur, e = 'inOutQuad') { await tween(this.ex, target, dur, e); },
  async digOnce() {
    if (this.busy || this.count >= 5) return;
    this.busy = true; this.idle = 0;
    const ex = this.ex;
    await this.pose(P.DIG, 0.5);
    sfx('dig'); G.shake = 6;
    burst(this.mound.x, GY - 30, 18, { color: [C.dirt, C.dirtL], speed: 380, g: 900, angle: -Math.PI / 2, spread: 1.2, size: 12 });
    this.mound.h = Math.max(0.25, 1 - (this.count + 1) * 0.15);
    await this.pose(P.SCOOP, 0.3); ex.load = 1;
    await this.pose(P.LIFT, 0.45);
    sfx('whoosh');
    await tween(ex, { face: -1 }, 0.5, 'inOutCubic');
    await this.pose(P.OVER, 0.3);
    await this.pose(P.DUMP, 0.35);
    sfx('dump');
    const t = excavatorTip(ex);
    const wx = ex.x + t.x * ES * ex.face, wy = GY + t.y * ES;
    for (let i = 0; i < 26; i++) particle({ x: wx + rand(-20, 20), y: wy + rand(-10, 10), vx: rand(-60, 60), vy: rand(0, 120), g: 1400, size: rand(7, 13), color: Math.random() < 0.5 ? C.dirt : C.dirtL, life: 0.5 });
    ex.load = 0;
    this.count++;
    tween(this.truck, { load: this.count / 5 }, 0.4, 'outBack');
    this.truck.bob = 6; tween(this.truck, { bob: 0 }, 0.5, 'outElastic');
    sfx('count', this.count - 1);
    speak(this.count < 5 ? WORDS[this.count - 1] + '!' : 'Lima! Truknya penuh!');
    burst(this.truck.x, GY - 200, 6, { color: ['#FFD34D'], type: 'star', speed: 260, g: 200 });
    await wait(0.2);
    await this.pose(P.LIFT, 0.35);
    await tween(ex, { face: 1 }, 0.5, 'inOutCubic');
    await this.pose(P.REST, 0.4);
    this.busy = false;
    if (this.count >= 5) {
      this.goBtn.visible = true;
      await wait(0.8);
      speak('Ayo antar tanahnya! Ketuk panah hijau.');
    }
  },
  async driveAway() {
    if (this.leaving) return;
    this.leaving = true; this.goBtn.visible = false;
    sfx('honk2');
    this.eng = engine(); this.eng.set(1);
    this.ex.a1 = P.REST.a1;
    tween(this.ex, { a1: -1.2 }, 0.3).then(() => tween(this.ex, { a1: -0.8 }, 0.3));
    await tween(this.truck, { x: -420 }, 2.2, 'inQuad');
    go('build', { phase: 'house' });
  },

  // ---------------- phase 2: build a house ----------------
  enterHouse() {
    const W = G.W;
    this.hx = W * 0.42;
    this.home = { progress: 0, wall: WALLS[0], roof: ROOFS[0], wallY: -700, roofY: -700, doorA: 0, winA: 0 };
    this.truck = { x: W + 300, load: 1, tilt: 0, wheel: 0, bob: 0, face: -1 };
    this.pile = 0;
    this.step = 'arrive';
    this.swatches = [];
    this.craneO = { swing: 0.3, trolley: 0, rope: 120 };
    this.intro();
  },
  async intro() {
    this.eng = engine(); this.eng.set(0.8);
    await tween(this.truck, { x: G.W * 0.74 }, 1.8, 'outQuad');
    this.eng.set(0.2);
    await wait(0.2);
    sfx('dump');
    await tween(this.truck, { tilt: 0.7 }, 0.8, 'inOutQuad');
    tween(this.truck, { load: 0 }, 0.8);
    tween(this, { pile: 1 }, 0.9, 'outQuad');
    for (let i = 0; i < 30; i++) particle({ x: this.truck.x + 140 + rand(-10, 10), y: GY - 90 + rand(-20, 20), vx: rand(20, 120), vy: rand(-60, 60), g: 1200, size: rand(7, 12), color: C.dirt, life: 0.7 });
    await wait(0.8);
    await tween(this.truck, { tilt: 0 }, 0.6);
    this.eng.stop(); this.eng = null;
    this.askColor('wall');
  },
  askColor(kind) {
    this.step = kind;
    this.swatches.forEach((b) => (b.visible = false));
    const cols = kind === 'wall' ? WALLS : ROOFS;
    this.swatches = cols.map((c, i) => this.ui.add({
      x: () => G.W / 2 + (i - 1.5) * 130, y: 650, r: 52, icon: 'swatch', swatch: c, color: C.white, pulse: true,
      onTap: () => this.choose(kind, c),
    }));
    speak(kind === 'wall' ? 'Pilih warna dinding rumahnya!' : 'Sekarang pilih warna atapnya!');
  },
  async choose(kind, color) {
    if (this.busy) return;
    this.busy = true; this.idle = 0;
    this.swatches.forEach((b) => (b.visible = false));
    const hm = this.home;
    tween(this.craneO, { swing: 0, trolley: 0.6 }, 0.6);
    if (kind === 'wall') {
      hm.wall = color; hm.progress = 1; hm.wallY = -700;
      await tween(hm, { wallY: 0 }, 0.9, 'outBounce');
      sfx('thud'); G.shake = 10;
      burst(this.hx, GY, 24, { color: ['#E9DCC8', '#fff'], type: 'smoke', speed: 300, g: -40, drag: 2, size: 26, grow: 20, life: 1 });
      await wait(0.5);
      this.busy = false;
      this.askColor('roof');
    } else {
      hm.roof = color; hm.progress = 2; hm.roofY = -700;
      await tween(hm, { roofY: 0 }, 0.9, 'outBounce');
      sfx('thud'); G.shake = 8;
      await wait(0.3);
      hm.progress = 3; sfx('pop'); await tween(hm, { doorA: 1 }, 0.3);
      hm.progress = 4; sfx('pop'); await tween(hm, { winA: 1 }, 0.3);
      sfx('win'); confetti(this.hx, GY - 260, 80);
      speak('Rumahnya jadi! Bagus sekali!');
      G.save.houses = (G.save.houses || []).concat([{ wall: hm.wall, roof: hm.roof }]).slice(-12);
      persist();
      this.step = 'done';
      await wait(2.4);
      go('reward', { from: 'build' });
    }
  },

  // ---------------- shared ----------------
  update(dt) {
    this.ui.update(dt);
    this.idle += dt;
    if (this.ex) { this.ex.wheel = 0; }
    if (this.truck) { if (this.leaving || (this.phase === 'house' && this.step === 'arrive')) this.truck.wheel -= dt * 8; }
    if (this.phase === 'house') this.craneO.rope = 120 + Math.sin(G.t * 1.2) * 14;
    if (this.leaving && Math.random() < 0.5) particle({ x: this.truck.x + 140, y: GY - 10, vx: rand(40, 120), vy: rand(-40, -10), g: -30, size: rand(10, 18), grow: 30, color: '#E9DCC8', type: 'smoke', life: 0.9 });
  },
  down(p) {
    if (this.ui.down(p)) return;
    if (this.phase === 'dig' && !this.leaving) {
      if (this.count < 5) this.digOnce();
      else sfx('boing');
    }
  },
  draw(ctx) {
    const W = G.W;
    sky(ctx, W, H);
    sun(ctx, W - 130, 100, 44);
    clouds(ctx, W, 10, 70);
    hills(ctx, W, 500, '#A6E37F', 36, 0.004, 1);
    for (let i = 0; i < 4; i++) tree(ctx, 80 + i * (W / 3.6), 520, 0.55, i);
    ctx.fillStyle = '#D9A066'; ctx.fillRect(-40, GY, W + 80, H - GY + 40);
    ctx.fillStyle = C.ink; ctx.fillRect(-40, GY, W + 80, 5);
    ctx.fillStyle = 'rgba(160,100,58,0.35)';
    for (let i = 0; i < 18; i++) { ell(ctx, (i * 173) % W, GY + 30 + ((i * 47) % 70), 14, 6); ctx.fill(); }

    if (this.phase === 'dig') {
      const m = this.mound;
      ctx.beginPath(); ctx.moveTo(m.x - 150 * m.h - 40, GY + 2); ctx.quadraticCurveTo(m.x, GY - 190 * m.h, m.x + 150 * m.h + 40, GY + 2); ctx.closePath(); paint(ctx, C.dirt);
      ctx.fillStyle = C.dirtL; for (let i = 0; i < 6; i++) { ell(ctx, m.x - 60 + i * 24, GY - 30 - (i % 3) * 14 * m.h, 6, 4); ctx.fill(); }
      const tr = this.truck;
      ctx.save(); ctx.translate(tr.x, GY); ctx.scale(TS * tr.face, TS); shadow(ctx, 0, 0, 320); dumpTruck(ctx, { ...tr, face: true }); ctx.restore();
      const ex = this.ex;
      ctx.save(); ctx.translate(ex.x, GY); ctx.scale(ES * (Math.abs(ex.face) < 0.05 ? 0.05 * Math.sign(ex.face || 1) : ex.face), ES);
      shadow(ctx, 0, 0, 260); excavator(ctx, { ...ex, face: true }); ctx.restore();
      // counter
      for (let i = 0; i < 5; i++) {
        const x = W / 2 + (i - 2) * 76, y = 118, on = i < this.count;
        ctx.save(); ctx.translate(x, y); if (on) ctx.scale(1.08, 1.08);
        ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); paint(ctx, on ? C.orange : 'rgba(255,255,255,0.75)', 5);
        ctx.fillStyle = C.ink; ctx.font = '800 32px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), 0, 2);
        ctx.restore();
      }
      if (!this.busy && this.count === 0 && this.idle > 1) hand(ctx, m.x + 10, GY - 120, 'tap');
      else if (!this.busy && this.count < 5 && this.idle > 6) hand(ctx, m.x + 10, GY - 100, 'tap');
      if (this.goBtn.visible && this.idle > 4) hand(ctx, W / 2 + 20, 300, 'tap');
    } else {
      ctx.save(); ctx.translate(W * 0.12, GY); ctx.scale(0.9, 0.9); crane(ctx, this.craneO); ctx.restore();
      rr(ctx, this.hx - 140, GY - 18, 280, 22, 6); paint(ctx, '#B8B3C6');
      const pileX = this.truck.x + 200;
      if (this.pile > 0) { ctx.beginPath(); ctx.moveTo(pileX - 90 * this.pile, GY + 2); ctx.quadraticCurveTo(pileX, GY - 110 * this.pile, pileX + 90 * this.pile, GY + 2); ctx.closePath(); paint(ctx, C.dirt); }
      house(ctx, this.hx, GY - 18, { w: 230, h: 170, ...this.home });
      const tr = this.truck;
      ctx.save(); ctx.translate(tr.x, GY); ctx.scale(TS * tr.face, TS); shadow(ctx, 0, 0, 320); dumpTruck(ctx, { ...tr, face: true }); ctx.restore();
      if ((this.step === 'wall' || this.step === 'roof') && !this.busy && this.idle > 3) hand(ctx, W / 2 - 195, 640, 'tap');
    }
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
    caption(ctx);
  },
};
