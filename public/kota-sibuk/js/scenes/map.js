import { G, H, go, burst, tween, rand, pick } from '../core.js';
import {
  C, paint, rr, circ, sky, sun, clouds, hills, tree, road, house, excavator, crane, fireTruck, policeCar, ambulance, car,
  mixerTruck, shadow, bigText, flame, duck, heart,
} from '../art.js';
import { UI, starCounter, caption } from '../ui.js';
import { sfx, speak, applySettings } from '../audio.js';
import { persist } from '../core.js';

const PLACES = [
  { id: 'build', name: 'Proyek Bangun', say: 'Proyek bangunan! Ayo bangun rumah.' },
  { id: 'fire', name: 'Pos Damkar', say: 'Ada kebakaran! Ayo, Damkar!' },
  { id: 'police', name: 'Kantor Polisi', say: 'Ayo bantu menyeberang!' },
  { id: 'ambulance', name: 'Rumah Sakit', say: 'Ambulans, ayo antar pasien!' },
  { id: 'garage', name: 'Garasi', say: 'Garasi kendaraan!' },
];

function sign(ctx, text, y, color) {
  ctx.font = '800 24px "Baloo 2", "Arial Rounded MT Bold", sans-serif';
  const w = ctx.measureText(text).width + 30;
  rr(ctx, -w / 2, y - 20, w, 40, 12); paint(ctx, color, 4);
  ctx.fillStyle = C.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, y + 1);
}
function drawBuild(ctx) {
  ctx.save(); ctx.translate(-70, 0); ctx.scale(0.5, 0.5); crane(ctx, { swing: Math.sin(G.t * 0.6) * 0.5, trolley: Math.sin(G.t * 0.8), rope: 140 + Math.sin(G.t * 1.3) * 30 }); ctx.restore();
  ctx.lineWidth = 8; ctx.strokeStyle = '#B27B4C';
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(10, -120); ctx.moveTo(100, 0); ctx.lineTo(100, -120); ctx.moveTo(4, -120); ctx.lineTo(106, -120); ctx.moveTo(10, -60); ctx.lineTo(100, -60); ctx.stroke();
  ctx.save(); ctx.translate(40, 0); ctx.scale(0.42, 0.42); excavator(ctx, { a1: -0.7 + Math.sin(G.t * 1.5) * 0.25, a2: 1.3, a3: 0.8 + Math.sin(G.t * 1.5) * 0.3, face: true }); ctx.restore();
  for (let i = -1; i < 2; i++) { rr(ctx, -120 + (i + 1) * 90, -40, 80, 16, 4); paint(ctx, C.yellow, 4); }
  sign(ctx, 'PROYEK', 30, C.orange);
}
function drawFireStation(ctx) {
  rr(ctx, -104, -236, 70, 236, 8); paint(ctx, '#C9443C');
  rr(ctx, -96, -226, 54, 40, 6); paint(ctx, C.yellow, 4);
  rr(ctx, -40, -196, 150, 196, 10); paint(ctx, '#E2554B');
  rr(ctx, -40, -196, 150, 26, [10, 10, 0, 0]); paint(ctx, C.ink, 0); ctx.fillStyle = '#B23A33'; ctx.fill();
  rr(ctx, -24, -150, 118, 150, [14, 14, 0, 0]); paint(ctx, '#3a3350', 4);
  ctx.save(); rr(ctx, -24, -150, 118, 150, [14, 14, 0, 0]); ctx.clip(); ctx.translate(40, 2); ctx.scale(0.36, 0.36); fireTruck(ctx, { lights: true, face: true }); ctx.restore();
  sign(ctx, 'DAMKAR', 30, C.red);
}
function drawPolice(ctx) {
  rr(ctx, -104, -200, 208, 200, 10); paint(ctx, '#6E9BFF');
  rr(ctx, -116, -216, 232, 30, 8); paint(ctx, C.navy);
  for (let i = 0; i < 3; i++) { rr(ctx, -84 + i * 62, -168, 44, 44, 6); paint(ctx, C.glass, 4); }
  rr(ctx, -26, -92, 52, 92, [12, 12, 0, 0]); paint(ctx, '#3a3350', 4);
  ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.beginPath(); ctx.moveTo(124, 0); ctx.lineTo(124, -270); ctx.stroke();
  const wv = (x) => Math.sin(G.t * 5 + x * 0.06) * 6;
  ctx.beginPath(); ctx.moveTo(124, -268); for (let x = 0; x <= 70; x += 10) ctx.lineTo(124 + x, -268 + wv(x)); for (let x = 70; x >= 0; x -= 10) ctx.lineTo(124 + x, -244 + wv(x)); ctx.closePath(); ctx.fillStyle = '#E8343A'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(124, -244); for (let x = 0; x <= 70; x += 10) ctx.lineTo(124 + x, -244 + wv(x)); for (let x = 70; x >= 0; x -= 10) ctx.lineTo(124 + x, -220 + wv(x)); ctx.closePath(); ctx.fillStyle = C.white; ctx.fill();
  ctx.beginPath(); ctx.moveTo(124, -268); for (let x = 0; x <= 70; x += 10) ctx.lineTo(124 + x, -268 + wv(x)); for (let x = 70; x >= 0; x -= 10) ctx.lineTo(124 + x, -220 + wv(x)); ctx.closePath(); ctx.lineWidth = 3; ctx.stroke();
  sign(ctx, 'POLISI', 30, C.navy);
}
function drawHospital(ctx) {
  rr(ctx, -110, -230, 220, 230, 10); paint(ctx, C.white);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { if (r === 2 && c === 1) continue; rr(ctx, -86 + c * 62, -170 + r * 52, 38, 34, 6); paint(ctx, C.glass, 4); }
  rr(ctx, -28, -70, 56, 70, [10, 10, 0, 0]); paint(ctx, C.glass, 4);
  circ(ctx, 0, -236, 34); paint(ctx, C.white, 5);
  ctx.fillStyle = C.red; rr(ctx, -22, -244, 44, 16, 3); ctx.fill(); rr(ctx, -8, -258, 16, 44, 3); ctx.fill();
  sign(ctx, 'RUMAH SAKIT', 30, '#E0484F');
}
function drawGarage(ctx) {
  rr(ctx, -110, -200, 220, 200, 12); paint(ctx, C.purple);
  ctx.beginPath(); ctx.moveTo(-124, -196); ctx.lineTo(0, -262); ctx.lineTo(124, -196); ctx.closePath(); paint(ctx, '#7E57D9');
  rr(ctx, -84, -150, 168, 150, [12, 12, 0, 0]); paint(ctx, '#E9E3FF', 4);
  ctx.strokeStyle = 'rgba(43,37,64,0.3)'; ctx.lineWidth = 3; for (let y = -130; y < 0; y += 18) { ctx.beginPath(); ctx.moveTo(-80, y); ctx.lineTo(80, y); ctx.stroke(); }
  ctx.save(); ctx.translate(0, 0); ctx.scale(0.32, 0.32); mixerTruck(ctx, { spin: G.t * 2 }); ctx.restore();
  sign(ctx, 'GARASI', 30, '#7E57D9');
}
const DRAW = { build: drawBuild, fire: drawFireStation, police: drawPolice, ambulance: drawHospital, garage: drawGarage };

function alertIcon(ctx, id) {
  if (id === 'fire') flame(ctx, 0, 18, 34, 2);
  else if (id === 'build') { ctx.save(); ctx.scale(0.3, 0.3); house(ctx, 0, 70, { w: 150, h: 110, progress: 4 }); ctx.restore(); }
  else if (id === 'police') { ctx.save(); ctx.translate(0, 24); duck(ctx, { s: 0.55, step: G.t * 8, color: C.yellow }); ctx.restore(); }
  else if (id === 'ambulance') heart(ctx, 0, 6, 26);
  else { ctx.save(); ctx.translate(0, 26); ctx.scale(0.18, 0.18); car(ctx, { color: C.blue, wheel: G.t * 4 }); ctx.restore(); }
}

export default {
  bg: C.sky1,
  enter() {
    this.ui = new UI();
    this.pop = 0;
    this.bounce = {};
    const s = G.save;
    this.music = this.ui.add({ x: 60, y: 60, r: 36, icon: 'music', on: s.music, color: C.white, onTap: (b) => { s.music = !s.music; b.on = s.music; persist(); applySettings(); } });
    this.sound = this.ui.add({ x: 146, y: 60, r: 36, icon: 'sound', on: s.sound, color: C.white, onTap: (b) => { s.sound = !s.sound; b.on = s.sound; persist(); applySettings(); } });
    const counts = PLACES.slice(0, 4).map((p) => s.done[p.id] || 0);
    const min = Math.min(...counts);
    this.alert = pick(PLACES.slice(0, 4).filter((p) => (s.done[p.id] || 0) === min)).id;
    this.traffic = [];
    for (let i = 0; i < 4; i++) this.spawnCar(i * 420 - 200, i % 2 ? -1 : 1);
    if (!this.greeted) { this.greeted = true; }
    setTimeout(() => { if (G.sceneName === 'map') speak('Mau main di mana? Ketuk tempatnya!'); }, 700);
  },
  spawnCar(x, dir) {
    const kinds = ['car', 'car', 'police', 'ambulance', 'fire', 'mixer'];
    this.traffic.push({ x, dir, speed: rand(110, 170), kind: pick(kinds), color: pick([C.purple, C.blue, C.pink, C.green, C.orange]) });
  },
  slots() {
    const W = G.W, sw = (W - 40) / 5;
    return PLACES.map((p, i) => ({ ...p, x: 20 + sw * (i + 0.5), w: sw, k: Math.min(1, sw / 250) }));
  },
  update(dt) {
    this.ui.update(dt);
    this.pop = Math.max(0, this.pop - dt * 2);
    for (const c of this.traffic) c.x += c.speed * c.dir * dt;
    this.traffic = this.traffic.filter((c) => c.x > -300 && c.x < G.W + 300);
    while (this.traffic.length < 4) { const dir = Math.random() < 0.5 ? 1 : -1; this.spawnCar(dir > 0 ? -280 : G.W + 280, dir); }
  },
  down(p) {
    if (this.ui.down(p)) return;
    for (const s of this.slots()) {
      if (Math.abs(p.x - s.x) < s.w / 2 && p.y > 300 && p.y < 610) {
        const b = (this.bounce[s.id] = { v: 0 });
        tween(b, { v: 1 }, 0.5, 'outElastic');
        sfx('pop'); speak(s.say);
        burst(s.x, 420, 16, { color: ['#FFD34D', '#fff'], type: 'star', speed: 420, g: 400 });
        const target = s.id;
        setTimeout(() => go(target, {}, s.x, 430), 450);
        return;
      }
    }
  },
  draw(ctx) {
    const W = G.W, s = G.save;
    sky(ctx, W, H);
    sun(ctx, W * 0.5, 96, 46);
    clouds(ctx, W, 10, 60);
    hills(ctx, W, 400, '#A6E37F', 40, 0.005, 2);
    (s.houses || []).slice(-12).forEach((hs, i) => {
      const x = 70 + i * ((W - 140) / 11);
      ctx.save(); ctx.translate(x, 398 - Math.sin(x * 0.005 + 2) * 40 - Math.sin(x * 0.0115 + 2) * 16); ctx.scale(0.32, 0.32);
      house(ctx, 0, 0, { w: 190, h: 140, wall: hs.wall, roof: hs.roof, progress: 4 }); ctx.restore();
    });
    hills(ctx, W, 470, C.grass, 18, 0.008, 0);
    ctx.fillStyle = C.grassD; ctx.fillRect(-40, 520, W + 80, 30);
    for (const sl of this.slots().slice(0, 4)) tree(ctx, sl.x + sl.w / 2, 486, 0.42 * sl.k + 0.1, sl.x);
    for (const sl of this.slots()) {
      const b = this.bounce[sl.id], k = sl.k * (b ? 1 + Math.sin(b.v * Math.PI) * 0.12 : 1);
      ctx.save(); ctx.translate(sl.x, 530); ctx.scale(k, k);
      DRAW[sl.id](ctx);
      ctx.restore();
      if (sl.id === this.alert) {
        const y = 230 + Math.sin(G.t * 4) * 12, x = sl.x + 40 * sl.k;
        ctx.save(); ctx.translate(x, y);
        circ(ctx, 0, 0, 44); paint(ctx, C.white, 5);
        ctx.beginPath(); ctx.moveTo(-12, 40); ctx.lineTo(0, 62); ctx.lineTo(12, 40); ctx.fillStyle = C.white; ctx.fill();
        alertIcon(ctx, sl.id);
        circ(ctx, 30, -30, 16); paint(ctx, C.red, 4);
        ctx.fillStyle = C.white; ctx.font = '800 24px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 30, -28);
        ctx.restore();
      }
    }
    road(ctx, W, 584, 136, 0);
    for (const c of this.traffic) {
      const y = c.dir > 0 ? 690 : 640;
      ctx.save(); ctx.translate(c.x, y); ctx.scale(0.36 * c.dir, 0.36);
      shadow(ctx, 0, 0, 300);
      const o = { wheel: G.t * c.speed * 0.05, bob: Math.sin(G.t * 10 + c.x) * 2, lights: true, color: c.color, spin: G.t * 2 };
      if (c.kind === 'police') policeCar(ctx, o); else if (c.kind === 'ambulance') ambulance(ctx, o);
      else if (c.kind === 'fire') fireTruck(ctx, o); else if (c.kind === 'mixer') mixerTruck(ctx, o); else car(ctx, o);
      ctx.restore();
    }
    starCounter(ctx, s.stickers, this.pop);
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
    caption(ctx);
  },
};
