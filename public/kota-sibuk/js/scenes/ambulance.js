import { G, H, go, burst, confetti, particle, tween, wait, rand, pick, clamp } from '../core.js';
import { C, paint, rr, circ, topAmbulance, topCar, cone, puddle, heart, stickerStar } from '../art.js';
import { UI, homeButton, hand, caption } from '../ui.js';
import { sfx, speak, siren, engine } from '../audio.js';

const LANES = [235, 390, 545], ROAD_T = 155, ROAD_B = 625, TOTAL = 9000, AX = 250;

export default {
  bg: '#7ED957',
  enter() {
    this.ui = new UI();
    homeButton(this.ui, () => go('map'));
    this.btnUp = this.ui.add({ x: 70, y: 300, r: 46, icon: 'up', color: C.white, onTap: () => this.lane(-1) });
    this.btnDn = this.ui.add({ x: 70, y: 480, r: 46, icon: 'down', color: C.white, onTap: () => this.lane(1) });
    this.sirenBtn = this.ui.add({ x: () => G.W - 80, y: 640, r: 54, icon: 'siren', on: false, color: C.white, onTap: (b) => this.toggleSiren(b) });
    this.amb = { lane: 1, y: LANES[1], wob: 0, slow: 0 };
    this.d = 0; this.speed = 0; this.objs = []; this.nextSpawn = 900;
    this.state = 'drive'; this.idle = 0; this.hosp = null; this.swipe = null;
    this.eng = engine(0.06); this.eng.set(0.7);
    tween(this, { speed: 430 }, 1.2, 'outQuad');
    wait(0.5).then(() => speak('Antar pasien ke rumah sakit! Geser ke atas atau ke bawah, hindari kerucut.'));
  },
  exit() { if (this.stopSiren) this.stopSiren(); if (this.eng) this.eng.stop(); },
  toggleSiren(b) {
    b.on = !b.on;
    if (b.on) { this.stopSiren = siren('ambulance'); speak('Tit tut! Mobil lain minggir.'); this.clearWay(); }
    else if (this.stopSiren) { this.stopSiren(); this.stopSiren = null; }
  },
  lane(dir) {
    if (this.state !== 'drive') return;
    const a = this.amb, n = clamp(a.lane + dir, 0, 2);
    if (n === a.lane) { sfx('boing'); return; }
    a.lane = n; this.idle = 0; sfx('whoosh');
    tween(a, { y: LANES[n] }, 0.28, 'outQuad');
    a.wob = dir * 0.25; tween(a, { wob: 0 }, 0.4, 'outElastic');
  },
  clearWay() {
    for (const o of this.objs) {
      if (o.type !== 'car' || o.x < AX || o.x > AX + 900 || o.lane !== this.amb.lane) continue;
      const free = [0, 1, 2].filter((l) => l !== this.amb.lane && !this.objs.some((p) => p !== o && p.lane === l && Math.abs(p.x - o.x) < 200));
      if (!free.length) continue;
      o.lane = pick(free); sfx('honk2');
      tween(o, { y: LANES[o.lane] }, 0.6, 'inOutQuad');
    }
  },
  spawn() {
    const x = G.W + 120;
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const n = Math.random() < 0.4 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const type = pick(['cone', 'cone', 'puddle', 'car', 'car']);
      const l = lanes[i];
      this.objs.push({ type, lane: l, x: x + rand(0, 120), y: LANES[l], v: type === 'car' ? rand(150, 230) : 0, color: pick([C.purple, C.blue, C.pink, C.green, C.yellow]), hit: false, rot: 0, vy: 0, vx: 0 });
    }
  },
  down(p) {
    if (this.ui.down(p)) return;
    this.swipe = { y: p.y, x: p.x, used: false };
  },
  move(p) {
    const s = this.swipe;
    if (!s || s.used) return;
    if (Math.abs(p.y - s.y) > 50) { s.used = true; this.lane(p.y < s.y ? -1 : 1); }
  },
  up(p) {
    const s = this.swipe; this.swipe = null;
    if (!s || s.used || this.state !== 'drive') return;
    if (p.y < this.amb.y - 70) this.lane(-1); else if (p.y > this.amb.y + 70) this.lane(1); else sfx('honk');
  },
  async arrive() {
    this.state = 'arrive';
    if (this.stopSiren) { this.stopSiren(); this.stopSiren = null; this.sirenBtn.on = false; }
    await tween(this, { speed: 0 }, 1.0, 'outQuad');
    this.eng.set(0.3);
    const h = this.hosp;
    await tween(this.amb, { y: h.y + 40 }, 0.6, 'inOutQuad');
    await tween(h, { x: AX + 330 }, 0.9, 'inOutQuad');
    this.eng.stop(); this.eng = null;
    sfx('win'); confetti(AX + 200, 250, 70);
    for (let i = 0; i < 10; i++) particle({ x: AX + rand(-40, 120), y: this.amb.y - 40, vx: rand(-80, 80), vy: rand(-260, -140), g: -20, size: rand(14, 24), color: '#FF6B8A', type: 'heart', life: 1.8, layer: 2 });
    speak('Sampai di rumah sakit! Terima kasih, Ambulans!');
    await wait(2.6);
    go('reward', { from: 'ambulance' });
  },
  update(dt) {
    this.ui.update(dt);
    this.idle += dt;
    const a = this.amb;
    a.slow = Math.max(0, a.slow - dt);
    const sp = this.speed * (a.slow > 0 ? 0.45 : 1);
    this.d += sp * dt;
    if (this.state === 'drive') {
      if (this.d >= this.nextSpawn && this.d < TOTAL - 1400) { this.spawn(); this.nextSpawn = this.d + rand(520, 760); }
      if (!this.hosp && this.d >= TOTAL - 900) this.hosp = { x: G.W + 260, y: 390 };
    }
    if (this.hosp) { if (this.state === 'drive') { this.hosp.x -= sp * dt; if (this.hosp.x < AX + 560) this.arrive(); } }
    for (const o of this.objs) {
      if (o.hit && o.type === 'cone') { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 900 * dt; o.rot += dt * 12; continue; }
      o.x -= (sp - o.v) * dt;
      if (o.hit || this.state !== 'drive') continue;
      if (Math.abs(o.x - AX) < (o.type === 'car' ? 140 : 110) && Math.abs(o.y - a.y) < 62) {
        o.hit = true;
        if (o.type === 'puddle') {
          sfx('whoosh');
          for (let i = 0; i < 24; i++) particle({ x: AX + rand(-40, 40), y: a.y + rand(-30, 30), vx: rand(-260, 120), vy: rand(-260, 260), drag: 3, size: rand(6, 12), color: pick(['#8FD3FF', '#CDEEFF']), life: 0.6 });
          speak('Byur! Basah!');
        } else {
          sfx('bonk'); G.shake = 8; a.slow = 1; a.wob = 0.4; tween(a, { wob: 0 }, 0.6, 'outElastic');
          if (o.type === 'cone') { o.vx = rand(100, 300); o.vy = (o.y < a.y ? -1 : 1) * rand(-500, -300); }
          else sfx('honk');
          if (Math.random() < 0.5) speak('Hati-hati!');
        }
      }
    }
    this.objs = this.objs.filter((o) => o.x > -200 && o.y < H + 200);
    if (this.sirenBtn.on && Math.random() < dt * 2) this.clearWay();
    if (this.state === 'drive' && Math.random() < 0.6) particle({ x: AX - 90, y: a.y + rand(-20, 20), vx: rand(-200, -120), vy: rand(-20, 20), g: 0, size: rand(5, 9), grow: 16, color: 'rgba(255,255,255,0.6)', type: 'smoke', life: 0.5, layer: 0 });
  },
  draw(ctx) {
    const W = G.W, a = this.amb, sc = this.d;
    ctx.fillStyle = C.grass; ctx.fillRect(-40, -40, W + 80, H + 80);
    for (let i = 0; i < 16; i++) {
      const x = ((i * 233 - sc) % (W + 300) + (W + 300)) % (W + 300) - 150;
      const top = i % 2 === 0, y = top ? 80 + (i % 3) * 14 : 675 + (i % 3) * 8;
      circ(ctx, x, y, 44); paint(ctx, C.greenD); circ(ctx, x - 8, y - 8, 28); ctx.fillStyle = C.green; ctx.fill();
      ctx.fillStyle = ['#FF8AC2', '#FFD34D', '#fff'][i % 3]; circ(ctx, x + 70, y + (top ? 40 : -30), 8); ctx.fill();
    }
    ctx.fillStyle = '#C9C3DA'; ctx.fillRect(-40, ROAD_T - 16, W + 80, ROAD_B - ROAD_T + 32);
    ctx.fillStyle = C.road; ctx.fillRect(-40, ROAD_T, W + 80, ROAD_B - ROAD_T);
    ctx.fillStyle = '#FFF8E7';
    const off = ((sc % 130) + 130) % 130;
    for (const y of [312, 468]) for (let x = -off; x < W + 130; x += 130) { rr(ctx, x, y - 5, 70, 10, 5); ctx.fill(); }
    if (this.hosp) {
      const h = this.hosp;
      rr(ctx, h.x - 40, ROAD_T - 30, 520, ROAD_B - ROAD_T + 60, 30); paint(ctx, C.white);
      rr(ctx, h.x + 80, ROAD_T + 20, 300, ROAD_B - ROAD_T - 40, 24); paint(ctx, '#EAF3FF', 4);
      ctx.fillStyle = C.red; rr(ctx, h.x + 170, 360, 120, 60, 8); ctx.fill(); rr(ctx, h.x + 200, 330, 60, 120, 8); ctx.fill();
      ctx.fillStyle = C.ink; ctx.font = '800 34px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('RUMAH SAKIT', h.x + 230, ROAD_T + 70);
    }
    for (const o of this.objs) {
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
      if (o.type === 'cone') cone(ctx, 0.9);
      else if (o.type === 'puddle') puddle(ctx);
      else { ctx.scale(-1, 1); topCar(ctx, o.color); }
      ctx.restore();
    }
    ctx.save(); ctx.translate(AX, a.y); ctx.rotate(a.wob + Math.sin(G.t * 20) * 0.01);
    ctx.fillStyle = 'rgba(30,20,60,0.2)'; rr(ctx, -76, -32, 160, 80, 16); ctx.fill();
    topAmbulance(ctx, this.sirenBtn.on && Math.floor(G.t * 6) % 2 === 0);
    ctx.restore();
    // progress
    const px = 150, pw = W - 420, k = clamp(this.d / TOTAL, 0, 1);
    rr(ctx, px, 658, pw, 26, 13); paint(ctx, C.white, 5);
    rr(ctx, px + 4, 662, Math.max(18, (pw - 8) * k), 18, 9); ctx.fillStyle = C.orange; ctx.fill();
    ctx.save(); ctx.translate(px + pw + 34, 671); circ(ctx, 0, 0, 26); paint(ctx, C.white, 5);
    ctx.fillStyle = C.red; rr(ctx, -15, -5, 30, 10, 2); ctx.fill(); rr(ctx, -5, -15, 10, 30, 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(px + (pw - 8) * k, 671); ctx.scale(0.32, 0.32); topAmbulance(ctx, false); ctx.restore();
    if (this.state === 'drive' && this.idle > 5) hand(ctx, AX + 40, a.y + (a.lane === 0 ? 60 : -60), 'swipe', 0, a.lane === 0 ? 110 : -110);
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
    caption(ctx);
  },
};
