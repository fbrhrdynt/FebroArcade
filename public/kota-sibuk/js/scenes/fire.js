import { G, H, go, burst, confetti, particle, tween, wait, rand, clamp, dist, drawFx } from '../core.js';
import { C, sky, sun, clouds, hills, tree, house, fireTruck, fireCannonTip, FIRE, cat, flame, shadow, heart } from '../art.js';
import { UI, homeButton, hand, caption } from '../ui.js';
import { sfx, speak, siren, spray, engine } from '../audio.js';

const GY = 620, TS = 0.9;

export default {
  bg: '#FFD9B8',
  enter() {
    const W = G.W;
    this.ui = new UI();
    homeButton(this.ui, () => go('map'));
    this.sirenBtn = this.ui.add({ x: () => G.W - 76, y: 640, r: 50, icon: 'siren', on: true, color: C.white, onTap: (b) => this.toggleSiren(b) });
    this.ladderBtn = this.ui.add({ x: () => G.W / 2, y: 120, r: 64, icon: 'ladder', color: C.yellow, pulse: true, visible: false, onTap: () => this.rescue() });
    this.truck = { x: -320, wheel: 0, bob: 0, lights: true, cannon: true, monAng: -0.35, ladderAng: 0, ladderExt: 0 };
    this.hx = W * 0.6; this.hw = 300; this.hh = 210;
    this.tx = W - 110;
    this.kitty = { x: this.tx - 46, y: GY - 205, s: 0.8, happy: false, rot: 0 };
    const hx = this.hx, w = this.hw, h = this.hh;
    this.flames = [
      { x: hx - 0.26 * w, y: GY - 0.78 * h + 0.16 * w, size: 80 },
      { x: hx + 0.28 * w, y: GY - 0.78 * h + 0.16 * w, size: 80 },
      { x: hx - 70, y: GY - h - 18, size: 95 },
      { x: hx + 60, y: GY - h - 40, size: 85 },
    ].map((f, i) => ({ ...f, hp: 1, out: false, seed: i * 1.7, smoke: rand(0, 0.3) }));
    this.drops = [];
    this.spraying = false; this.stopSpray = null;
    this.phase = 'arrive'; this.idle = 0;
    this.stopSiren = siren('fire');
    this.eng = engine(); this.eng.set(1);
    this.arrive();
  },
  exit() {
    if (this.stopSiren) this.stopSiren();
    if (this.stopSpray) this.stopSpray();
    if (this.eng) this.eng.stop();
  },
  toggleSiren(b) {
    b.on = !b.on; this.truck.lights = b.on;
    if (b.on) this.stopSiren = siren('fire'); else if (this.stopSiren) { this.stopSiren(); this.stopSiren = null; }
  },
  async arrive() {
    speak('Nguing nguing! Ada kebakaran!');
    await tween(this.truck, { x: G.W * 0.2 }, 2.4, 'outCubic');
    this.eng.set(0.1);
    await wait(0.4);
    if (this.stopSiren) { this.stopSiren(); this.stopSiren = null; }
    this.sirenBtn.on = false; this.truck.lights = true;
    this.phase = 'fire'; this.idle = 0;
    speak('Tekan dan tahan jarimu untuk menyemprot air!');
  },
  async allOut() {
    this.phase = 'cheer';
    this.endSpray();
    sfx('win'); confetti(this.hx, GY - 250, 70);
    speak('Hebat! Apinya padam semua!');
    await wait(2.2);
    sfx('meow'); speak('Meong! Ada kucing di pohon. Ayo kita tolong!');
    this.eng.set(0.8);
    await tween(this.truck, { x: this.tx - 380 }, 1.8, 'inOutQuad');
    this.eng.set(0.1);
    this.phase = 'cat'; this.idle = 0;
    this.ladderBtn.visible = true;
  },
  async rescue() {
    if (this.phase !== 'cat') return;
    this.phase = 'rescuing'; this.ladderBtn.visible = false;
    const tr = this.truck;
    const px = tr.x + FIRE.ladderX * TS, py = GY + FIRE.ladderY * TS;
    const gx = this.kitty.x - 18, gy = this.kitty.y + 4;
    const ang = Math.atan2(gy - py, gx - px), L = dist(px, py, gx, gy) / TS;
    sfx('ladder');
    await tween(tr, { ladderAng: ang }, 0.9, 'inOutCubic');
    sfx('ladder');
    await tween(tr, { ladderExt: L - 200 }, 1.0, 'inOutCubic');
    sfx('meow');
    const k = this.kitty, start = { x: k.x, y: k.y };
    const path = { u: 0 };
    const along = () => {
      const u = path.u;
      if (u < 0.15) { k.x = start.x + (gx - start.x) * (u / 0.15); k.y = start.y + (gy - start.y) * (u / 0.15); }
      else { const v = (u - 0.15) / 0.85; const d = L * TS * (1 - v); k.x = px + Math.cos(ang) * d; k.y = py + Math.sin(ang) * d - 14; }
    };
    const tick = setInterval(along, 16);
    await tween(path, { u: 1 }, 2.4, 'inOutQuad');
    clearInterval(tick); along();
    const fx = tr.x + 230, sx = k.x, sy = k.y;
    const jump = { v: 0 };
    const tick2 = setInterval(() => { k.x = sx + (fx - sx) * jump.v; k.y = sy + (GY - sy) * jump.v - Math.sin(jump.v * Math.PI) * 120; }, 16);
    sfx('boing');
    await tween(jump, { v: 1 }, 0.7, 'linear');
    clearInterval(tick2); k.x = fx; k.y = GY;
    k.happy = true; sfx('meow');
    for (let i = 0; i < 8; i++) particle({ x: fx + rand(-30, 30), y: GY - 80, vx: rand(-60, 60), vy: rand(-220, -120), g: -20, size: rand(14, 22), color: '#FF6B8A', type: 'heart', life: 1.6 });
    speak('Terima kasih, Damkar! Kucingnya selamat!');
    tween(tr, { ladderExt: 0 }, 1.0).then(() => tween(tr, { ladderAng: 0 }, 0.8));
    await wait(2.6);
    go('reward', { from: 'fire' });
  },
  startSpray() {
    if (this.spraying) return;
    this.spraying = true; this.idle = 0;
    this.stopSpray = spray();
  },
  endSpray() {
    this.spraying = false;
    if (this.stopSpray) { this.stopSpray(); this.stopSpray = null; }
  },
  down(p) {
    if (this.ui.down(p)) return;
    if (this.phase === 'fire') this.startSpray();
    else if (this.phase === 'cat') {
      if (dist(p.x, p.y, this.kitty.x, this.kitty.y - 60) < 110) { sfx('meow'); this.rescue(); }
    }
  },
  up() { this.endSpray(); },
  update(dt) {
    this.ui.update(dt);
    this.idle += dt;
    const tr = this.truck;
    if (this.phase === 'arrive' || (this.phase === 'cheer' && this.eng)) tr.wheel += dt * 7;
    tr.bob = Math.sin(G.t * 14) * (this.phase === 'arrive' ? 2 : 0.6);
    const base = { x: tr.x + FIRE.monX * TS, y: GY + FIRE.monY * TS };
    if (this.spraying) {
      const tx = G.pointer.x, ty = G.pointer.y;
      const d = dist(base.x, base.y, tx, ty), time = d / 1150, aimY = ty - 0.5 * 700 * time * time;
      tr.monAng = clamp(Math.atan2(aimY - base.y, tx - base.x), -1.35, 0.2);
      const tip = fireCannonTip(tr.monAng);
      const ox = tr.x + tip.x * TS, oy = GY + tip.y * TS;
      for (let i = 0; i < 3; i++) {
        const a = tr.monAng + rand(-0.03, 0.03), sp = rand(1080, 1200);
        this.drops.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.4 });
      }
    }
    for (const d of this.drops) {
      d.vy += 700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      for (const f of this.flames) {
        if (f.out) continue;
        const r = f.size * (0.35 + 0.65 * f.hp) * 0.7 + 12;
        if (dist(d.x, d.y, f.x, f.y - r * 0.6) < r) {
          d.life = 0; f.hp -= 0.022;
          if (Math.random() < 0.3) particle({ x: d.x, y: d.y, vx: rand(-120, 120), vy: rand(-200, -60), g: 600, size: rand(4, 7), color: '#BFE8FF', life: 0.4 });
          if (f.hp <= 0.06 && !f.out) {
            f.out = true; sfx('steam'); sfx('count', this.flames.filter((x) => x.out).length + 1);
            burst(f.x, f.y - 30, 22, { color: ['#EEF2F6', '#D8DEE6'], type: 'smoke', speed: 200, g: -160, drag: 1.5, size: 26, grow: 40, life: 1.4 });
            burst(f.x, f.y - 40, 8, { color: ['#FFD34D'], type: 'star', speed: 300, g: 300 });
          }
        }
      }
      if (d.y > GY && d.life > 0) { d.life = 0; if (Math.random() < 0.25) particle({ x: d.x, y: GY, vx: rand(-80, 80), vy: rand(-160, -60), g: 600, size: 5, color: '#BFE8FF', life: 0.3 }); }
    }
    this.drops = this.drops.filter((d) => d.life > 0);
    for (const f of this.flames) {
      if (f.out) continue;
      f.smoke -= dt;
      if (f.smoke <= 0) { f.smoke = 0.28; particle({ x: f.x + rand(-10, 10), y: f.y - f.size * f.hp, vx: rand(-15, 15), vy: rand(-90, -60), g: -10, size: 16, grow: 26, color: '#6F6A7E', type: 'smoke', life: 2.2, layer: 0 }); }
    }
    if (this.phase === 'fire' && this.flames.every((f) => f.out)) this.allOut();
  },
  draw(ctx) {
    const W = G.W, burning = this.flames.filter((f) => !f.out).length;
    sky(ctx, W, H, burning ? '#FFB98A' : '#7FD0FF', burning ? '#FFE9C9' : '#D9F3FF');
    sun(ctx, W * 0.32, 96, 40);
    clouds(ctx, W, 8, 70);
    hills(ctx, W, 520, '#A6E37F', 30, 0.005, 2);
    ctx.fillStyle = C.grass; ctx.fillRect(-40, GY - 40, W + 80, 60);
    ctx.fillStyle = '#C9C3DA'; ctx.fillRect(-40, GY, W + 80, H - GY + 40);
    ctx.fillStyle = C.ink; ctx.fillRect(-40, GY, W + 80, 5);
    tree(ctx, this.tx, GY, 1.5, 3);
    house(ctx, this.hx, GY, { w: this.hw, h: this.hh, wall: '#FFE3A3', roof: '#C9443C', progress: 4 });
    drawFx(ctx, 0);
    for (const f of this.flames) flame(ctx, f.x, f.y, f.size * (0.35 + 0.65 * Math.max(0, f.hp)) * (f.out ? 0 : 1), f.seed);
    {
      const k = this.kitty;
      ctx.save(); ctx.translate(k.x, k.y); cat(ctx, { s: k.s, happy: k.happy }); ctx.restore();
    }
    const tr = this.truck;
    ctx.save(); ctx.translate(tr.x, GY); ctx.scale(TS, TS); shadow(ctx, 0, 0, 340); fireTruck(ctx, { ...tr, face: true }); ctx.restore();
    ctx.fillStyle = '#7CC9FF';
    for (const d of this.drops) { ctx.beginPath(); ctx.ellipse(d.x, d.y, 9, 6, Math.atan2(d.vy, d.vx), 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const d of this.drops) { if (Math.random() < 0.3) { ctx.beginPath(); ctx.arc(d.x, d.y - 2, 3, 0, Math.PI * 2); ctx.fill(); } }
    // fire count
    if (this.phase === 'fire' || this.phase === 'arrive') {
      this.flames.forEach((f, i) => {
        const x = W / 2 + (i - 1.5) * 70, y = 112;
        ctx.save(); ctx.globalAlpha = f.out ? 0.35 : 1; flame(ctx, x, y + 26, 34, i); ctx.restore();
        if (f.out) { ctx.lineWidth = 6; ctx.strokeStyle = C.green; ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x - 2, y + 14); ctx.lineTo(x + 18, y - 14); ctx.stroke(); }
      });
    }
    if (this.phase === 'fire' && !this.spraying && this.idle > 1.5) {
      const f = this.flames.find((x) => !x.out);
      if (f) hand(ctx, f.x + 20, f.y - 20, 'hold');
    }
    if (this.phase === 'cat' && this.idle > 2) hand(ctx, G.W / 2 + 20, 150, 'tap');
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
    caption(ctx);
  },
};
