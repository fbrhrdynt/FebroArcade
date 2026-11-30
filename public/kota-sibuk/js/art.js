// Vector art for Kota Sibuk. Vehicles face right; origin is the ground under their centre (y grows down).
import { G, starPath, heartPath } from './core.js';

export const C = {
  ink: '#2b2540', yellow: '#FFC83D', yellowD: '#E3A020', orange: '#FF8A3D', red: '#F2524A', redL: '#FF8079',
  blue: '#4FA9FF', navy: '#2F4A9A', green: '#4CD38A', greenD: '#2FB06C', white: '#FFFFFF', cream: '#FFF8E7',
  glass: '#A8E6FF', tire: '#35304a', rim: '#ECE9F5', gray: '#9C98B0', grayD: '#6E6A85', dirt: '#A0643A', dirtL: '#C78452',
  sky1: '#7FD0FF', sky2: '#D9F3FF', grass: '#7ED957', grassD: '#5CBF3E', road: '#5E5A72', purple: '#A67CFF', pink: '#FF8AC2',
};

if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rr = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rr, y); this.arcTo(x + w, y, x + w, y + h, rr); this.arcTo(x + w, y + h, x, y + h, rr);
    this.arcTo(x, y + h, x, y, rr); this.arcTo(x, y, x + w, y, rr); this.closePath();
  };
}

export function paint(ctx, fill, lw = 5) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); }
export function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }
function shine(ctx, x, y, w, h) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; rr(ctx, x, y, w, h, h / 2); ctx.fill(); }

export function wheel(ctx, x, y, r, rot) {
  circ(ctx, x, y, r); paint(ctx, C.tire);
  circ(ctx, x, y, r * 0.56); paint(ctx, C.rim, 4);
  ctx.fillStyle = C.grayD;
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    circ(ctx, x + Math.cos(a) * r * 0.33, y + Math.sin(a) * r * 0.33, r * 0.07); ctx.fill();
  }
  circ(ctx, x, y, r * 0.14); paint(ctx, C.gray, 3);
}
export function shadow(ctx, x, y, w, alpha = 0.2) {
  ctx.fillStyle = `rgba(30,20,60,${alpha})`; ell(ctx, x, y, w / 2, w * 0.07); ctx.fill();
}
function beacon(ctx, x, y, w, on1, c1 = C.red, c2 = C.blue) {
  rr(ctx, x, y, w, 16, 8); paint(ctx, C.gray, 4);
  rr(ctx, x + 3, y + 3, w / 2 - 3, 10, 5); ctx.fillStyle = on1 ? c1 : '#7a3b48'; ctx.fill();
  rr(ctx, x + w / 2, y + 3, w / 2 - 3, 10, 5); ctx.fillStyle = on1 ? '#33416e' : c2; ctx.fill();
  const gx = on1 ? x + w * 0.25 : x + w * 0.75, gc = on1 ? 'rgba(255,80,80,0.35)' : 'rgba(80,150,255,0.35)';
  ctx.fillStyle = gc; circ(ctx, gx, y + 8, 34); ctx.fill();
}

// ---------------- vehicles ----------------
export const EXC = { P0x: 40, P0y: -112, L1: 170, L2: 130, B: 34 };
export function excavatorTip(o) {
  const a1 = o.a1, a12 = o.a1 + o.a2, a123 = a12 + o.a3;
  return {
    x: EXC.P0x + Math.cos(a1) * EXC.L1 + Math.cos(a12) * EXC.L2 + Math.cos(a123) * EXC.B,
    y: EXC.P0y + Math.sin(a1) * EXC.L1 + Math.sin(a12) * EXC.L2 + Math.sin(a123) * EXC.B,
  };
}
export function excavator(ctx, o) {
  const rot = o.wheel || 0;
  rr(ctx, -122, -58, 214, 54, 27); paint(ctx, C.tire);
  rr(ctx, -110, -48, 190, 34, 17); paint(ctx, '#4b4763', 3);
  [-88, -44, 0, 44].forEach((x) => wheel(ctx, x, -31, 15, rot));
  wheel(ctx, 70, -31, 19, rot);
  ctx.save(); ctx.translate(0, o.bob || 0);
  rr(ctx, -132, -122, 36, 60, 12); paint(ctx, C.yellowD);
  rr(ctx, -112, -130, 172, 74, 16); paint(ctx, C.yellow);
  ctx.save(); rr(ctx, -112, -74, 172, 14, 0); ctx.clip();
  for (let i = -130; i < 80; i += 26) { ctx.beginPath(); ctx.moveTo(i, -60); ctx.lineTo(i + 14, -74); ctx.lineTo(i + 26, -74); ctx.lineTo(i + 12, -60); ctx.fillStyle = C.ink; ctx.fill(); }
  ctx.restore();
  rr(ctx, -46, -156, 12, 30, 5); paint(ctx, C.grayD, 4);
  rr(ctx, -94, -218, 86, 92, 18); paint(ctx, C.yellow);
  rr(ctx, -82, -206, 62, 54, 10); paint(ctx, C.glass, 4);
  ctx.save(); rr(ctx, -82, -206, 62, 54, 10); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.moveTo(-70, -206); ctx.lineTo(-52, -206); ctx.lineTo(-82, -166); ctx.lineTo(-82, -186); ctx.fill(); ctx.restore();
  if (o.face) { circ(ctx, -60, -178, 4); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, -42, -178, 4); ctx.fill(); }
  shine(ctx, -100, -124, 60, 8);
  // arm
  ctx.save(); ctx.translate(EXC.P0x, EXC.P0y); ctx.rotate(o.a1);
  rr(ctx, -20, -18, EXC.L1 + 20, 36, 18); paint(ctx, C.yellow);
  rr(ctx, 16, 12, 100, 10, 5); paint(ctx, C.gray, 3);
  circ(ctx, 0, 0, 9); paint(ctx, C.gray, 4);
  ctx.translate(EXC.L1, 0); ctx.rotate(o.a2);
  rr(ctx, -16, -15, EXC.L2 + 16, 30, 15); paint(ctx, C.yellow);
  circ(ctx, 0, 0, 8); paint(ctx, C.gray, 4);
  ctx.translate(EXC.L2, 0); ctx.rotate(o.a3);
  if (o.load > 0) { ell(ctx, 24, -12, 26 * o.load + 4, 16 * o.load + 2); paint(ctx, C.dirt, 4); }
  ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(44, -10); ctx.lineTo(54, 30); ctx.quadraticCurveTo(14, 48, -8, 16); ctx.closePath(); paint(ctx, '#B4B0C6');
  ctx.beginPath(); ctx.moveTo(44, 30); ctx.lineTo(62, 34); ctx.lineTo(50, 40); ctx.moveTo(30, 36); ctx.lineTo(46, 46); ctx.lineTo(32, 46); ctx.fillStyle = C.ink; ctx.fill();
  circ(ctx, 0, 0, 7); paint(ctx, C.gray, 4);
  ctx.restore();
  ctx.restore();
}

export function dumpTruck(ctx, o) {
  const rot = o.wheel || 0, tilt = o.tilt || 0, load = o.load || 0;
  ctx.save(); ctx.translate(0, o.bob || 0);
  rr(ctx, -156, -70, 304, 18, 8); paint(ctx, '#4b4763');
  // bed
  ctx.save(); ctx.translate(-156, -76); ctx.rotate(-tilt);
  if (load > 0) {
    ctx.beginPath(); ctx.moveTo(8, -84); ctx.quadraticCurveTo(104, -84 - load * 90, 200, -84); ctx.closePath(); paint(ctx, C.dirt, 4);
    ctx.fillStyle = C.dirtL;
    for (let i = 0; i < 6 * load; i++) { circ(ctx, 30 + ((i * 37) % 160), -88 - ((i * 13) % 20) * load, 4); ctx.fill(); }
  }
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, -88); ctx.lineTo(206, -88); ctx.lineTo(198, 0); ctx.closePath(); paint(ctx, o.color || C.orange);
  for (let x = 40; x < 200; x += 44) { ctx.beginPath(); ctx.moveTo(x, -82); ctx.lineTo(x, -6); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(43,37,64,0.35)'; ctx.stroke(); }
  shine(ctx, 6, -80, 120, 8);
  ctx.restore();
  // cab
  ctx.beginPath(); ctx.moveTo(56, -64); ctx.lineTo(56, -176); ctx.lineTo(116, -176); ctx.lineTo(152, -118); ctx.lineTo(152, -64); ctx.closePath(); paint(ctx, C.yellow);
  ctx.beginPath(); ctx.moveTo(68, -164); ctx.lineTo(110, -164); ctx.lineTo(136, -122); ctx.lineTo(68, -122); ctx.closePath(); paint(ctx, C.glass, 4);
  if (o.face) { circ(ctx, 92, -144, 4); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, 110, -144, 4); ctx.fill(); }
  rr(ctx, 146, -86, 18, 26, 6); paint(ctx, C.gray, 4);
  circ(ctx, 150, -104, 8); paint(ctx, '#FFF3A0', 4);
  ctx.restore();
  [-110, -46, 100].forEach((x) => wheel(ctx, x, -34, 32, rot));
}

export const FIRE = { ladderX: -150, ladderY: -164, monX: -6, monY: -172, monL: 66 };
export function fireTruck(ctx, o) {
  const rot = o.wheel || 0, on = Math.floor(G.t * 4) % 2 === 0 && o.lights;
  ctx.save(); ctx.translate(0, o.bob || 0);
  rr(ctx, -166, -156, 252, 104, 14); paint(ctx, C.red);
  ['-150', '-86', '-22'].forEach((x) => { rr(ctx, +x, -142, 56, 36, 7); paint(ctx, C.redL, 4); rr(ctx, +x + 6, -128, 20, 6, 3); ctx.fillStyle = C.ink; ctx.fill(); });
  rr(ctx, -166, -96, 252, 12, 0); ctx.fillStyle = C.white; ctx.fill();
  rr(ctx, -166, -156, 252, 104, 14); paint(ctx, null);
  ctx.beginPath(); ctx.moveTo(86, -52); ctx.lineTo(86, -170); ctx.lineTo(138, -170); ctx.lineTo(168, -112); ctx.lineTo(168, -52); ctx.closePath(); paint(ctx, C.red);
  rr(ctx, 86, -96, 82, 12, 0); ctx.fillStyle = C.white; ctx.fill();
  ctx.beginPath(); ctx.moveTo(86, -52); ctx.lineTo(86, -170); ctx.lineTo(138, -170); ctx.lineTo(168, -112); ctx.lineTo(168, -52); ctx.closePath(); paint(ctx, null);
  ctx.beginPath(); ctx.moveTo(98, -158); ctx.lineTo(132, -158); ctx.lineTo(154, -116); ctx.lineTo(98, -116); ctx.closePath(); paint(ctx, C.glass, 4);
  if (o.face) { circ(ctx, 116, -138, 4); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, 134, -138, 4); ctx.fill(); }
  beacon(ctx, 98, -188, 52, on, C.red, C.blue);
  rr(ctx, 162, -84, 18, 28, 6); paint(ctx, C.gray, 4);
  circ(ctx, 166, -104, 8); paint(ctx, '#FFF3A0', 4);
  shine(ctx, -150, -150, 120, 8);
  // ladder
  const L = 200 + (o.ladderExt || 0);
  ctx.save(); ctx.translate(FIRE.ladderX, FIRE.ladderY); ctx.rotate(o.ladderAng || 0);
  ctx.lineWidth = 6; ctx.strokeStyle = C.ink;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(L, -10); ctx.moveTo(0, 10); ctx.lineTo(L, 10); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = '#D7D3E4';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(L, -10); ctx.moveTo(0, 10); ctx.lineTo(L, 10); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = C.ink;
  for (let x = 14; x < L; x += 22) { ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x, 10); ctx.stroke(); }
  ctx.restore();
  rr(ctx, FIRE.ladderX - 18, FIRE.ladderY - 12, 40, 24, 8); paint(ctx, C.gray, 4);
  // water cannon
  if (o.cannon) {
    ctx.save(); ctx.translate(FIRE.monX, FIRE.monY); ctx.rotate(o.monAng || -0.4);
    rr(ctx, 0, -9, FIRE.monL, 18, 8); paint(ctx, '#E9E6F2', 4);
    rr(ctx, FIRE.monL - 8, -12, 16, 24, 5); paint(ctx, C.yellow, 4);
    ctx.restore();
    circ(ctx, FIRE.monX, FIRE.monY, 14); paint(ctx, C.gray, 4);
  }
  ctx.restore();
  [-104, 112].forEach((x) => wheel(ctx, x, -34, 34, rot));
}
export function fireCannonTip(ang) {
  return { x: FIRE.monX + Math.cos(ang) * (FIRE.monL + 8), y: FIRE.monY + Math.sin(ang) * (FIRE.monL + 8) };
}

function carBody(ctx) {
  ctx.beginPath(); ctx.moveTo(-132, -48); ctx.lineTo(-132, -92); ctx.quadraticCurveTo(-130, -108, -104, -110);
  ctx.lineTo(-62, -112); ctx.lineTo(-28, -158); ctx.lineTo(56, -158); ctx.lineTo(94, -112); ctx.lineTo(124, -106);
  ctx.quadraticCurveTo(142, -102, 142, -84); ctx.lineTo(142, -48); ctx.closePath();
}
export function policeCar(ctx, o) {
  const rot = o.wheel || 0, on = Math.floor(G.t * 5) % 2 === 0 && o.lights;
  ctx.save(); ctx.translate(0, o.bob || 0);
  carBody(ctx); ctx.fillStyle = C.white; ctx.fill();
  ctx.save(); carBody(ctx); ctx.clip(); ctx.fillStyle = C.navy; ctx.fillRect(-140, -86, 290, 40); ctx.restore();
  carBody(ctx); paint(ctx, null);
  ctx.beginPath(); ctx.moveTo(-18, -148); ctx.lineTo(10, -148); ctx.lineTo(10, -116); ctx.lineTo(-44, -116); ctx.closePath(); paint(ctx, C.glass, 4);
  ctx.beginPath(); ctx.moveTo(20, -148); ctx.lineTo(50, -148); ctx.lineTo(78, -116); ctx.lineTo(20, -116); ctx.closePath(); paint(ctx, C.glass, 4);
  ctx.fillStyle = C.white; ctx.font = '800 22px "Baloo 2", "Arial Rounded MT Bold", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('POLISI', 4, -66);
  beacon(ctx, -18, -176, 56, on);
  circ(ctx, 136, -94, 7); paint(ctx, '#FFF3A0', 3);
  shine(ctx, -120, -104, 70, 7);
  ctx.restore();
  [-80, 88].forEach((x) => wheel(ctx, x, -32, 30, rot));
}
export function car(ctx, o) {
  const rot = o.wheel || 0;
  ctx.save(); ctx.translate(0, o.bob || 0);
  carBody(ctx); paint(ctx, o.color || C.purple);
  ctx.beginPath(); ctx.moveTo(-18, -148); ctx.lineTo(10, -148); ctx.lineTo(10, -116); ctx.lineTo(-44, -116); ctx.closePath(); paint(ctx, C.glass, 4);
  ctx.beginPath(); ctx.moveTo(20, -148); ctx.lineTo(50, -148); ctx.lineTo(78, -116); ctx.lineTo(20, -116); ctx.closePath(); paint(ctx, C.glass, 4);
  circ(ctx, 136, -94, 7); paint(ctx, '#FFF3A0', 3);
  shine(ctx, -120, -104, 70, 7);
  ctx.restore();
  [-80, 88].forEach((x) => wheel(ctx, x, -32, 30, rot));
}
export function ambulance(ctx, o) {
  const rot = o.wheel || 0, on = Math.floor(G.t * 4) % 2 === 0 && o.lights;
  ctx.save(); ctx.translate(0, o.bob || 0);
  rr(ctx, -158, -198, 210, 148, 18); paint(ctx, C.white);
  rr(ctx, -156, -116, 206, 16, 0); ctx.fillStyle = C.orange; ctx.fill();
  ctx.beginPath(); ctx.moveTo(52, -50); ctx.lineTo(52, -174); ctx.lineTo(112, -174); ctx.lineTo(156, -112); ctx.lineTo(156, -50); ctx.closePath(); paint(ctx, C.white);
  rr(ctx, 54, -116, 100, 16, 0); ctx.fillStyle = C.orange; ctx.fill();
  ctx.beginPath(); ctx.moveTo(64, -162); ctx.lineTo(106, -162); ctx.lineTo(138, -120); ctx.lineTo(64, -120); ctx.closePath(); paint(ctx, C.glass, 4);
  if (o.face) { circ(ctx, 84, -142, 4); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, 102, -142, 4); ctx.fill(); }
  ctx.beginPath(); const cx = -54, cy = -160, a = 13, b = 36;
  ctx.moveTo(cx - a, cy - b / 1.2); ctx.lineTo(cx + a, cy - b / 1.2); ctx.lineTo(cx + a, cy - a); ctx.lineTo(cx + b / 1.2, cy - a); ctx.lineTo(cx + b / 1.2, cy + a);
  ctx.lineTo(cx + a, cy + a); ctx.lineTo(cx + a, cy + b / 1.2); ctx.lineTo(cx - a, cy + b / 1.2); ctx.lineTo(cx - a, cy + a); ctx.lineTo(cx - b / 1.2, cy + a);
  ctx.lineTo(cx - b / 1.2, cy - a); ctx.lineTo(cx - a, cy - a); ctx.closePath(); paint(ctx, C.red, 4);
  beacon(ctx, -40, -214, 56, on, C.red, C.blue);
  rr(ctx, 150, -84, 16, 26, 6); paint(ctx, C.gray, 4);
  circ(ctx, 152, -100, 7); paint(ctx, '#FFF3A0', 3);
  ctx.restore();
  [-100, 100].forEach((x) => wheel(ctx, x, -32, 32, rot));
}
export function mixerTruck(ctx, o) {
  const rot = o.wheel || 0, spin = o.spin || 0;
  ctx.save(); ctx.translate(0, o.bob || 0);
  rr(ctx, -156, -70, 304, 18, 8); paint(ctx, '#4b4763');
  ctx.save(); ctx.translate(-46, -138); ctx.rotate(-0.22);
  ell(ctx, 0, 0, 104, 64); paint(ctx, '#ECE9F5');
  ctx.save(); ell(ctx, 0, 0, 104, 64); ctx.clip();
  ctx.lineWidth = 14; ctx.strokeStyle = C.orange;
  for (let i = -3; i < 5; i++) { const x = ((i * 50 + spin * 60) % 400) - 150; ctx.beginPath(); ctx.moveTo(x, -70); ctx.quadraticCurveTo(x + 40, 0, x, 70); ctx.stroke(); }
  ctx.restore(); ell(ctx, 0, 0, 104, 64); paint(ctx, null);
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(56, -64); ctx.lineTo(56, -176); ctx.lineTo(116, -176); ctx.lineTo(152, -118); ctx.lineTo(152, -64); ctx.closePath(); paint(ctx, C.orange);
  ctx.beginPath(); ctx.moveTo(68, -164); ctx.lineTo(110, -164); ctx.lineTo(136, -122); ctx.lineTo(68, -122); ctx.closePath(); paint(ctx, C.glass, 4);
  circ(ctx, 150, -104, 8); paint(ctx, '#FFF3A0', 4);
  ctx.restore();
  [-110, -46, 100].forEach((x) => wheel(ctx, x, -34, 32, rot));
}
export function bulldozer(ctx, o) {
  const rot = o.wheel || 0, lift = o.lift || 0;
  rr(ctx, -120, -58, 200, 54, 27); paint(ctx, C.tire);
  [-90, -45, 0, 45].forEach((x) => wheel(ctx, x, -31, 16, rot));
  ctx.save(); ctx.translate(0, o.bob || 0);
  rr(ctx, -108, -128, 170, 72, 16); paint(ctx, C.yellow);
  rr(ctx, -96, -214, 84, 92, 16); paint(ctx, C.yellow);
  rr(ctx, -84, -202, 60, 54, 10); paint(ctx, C.glass, 4);
  rr(ctx, 60, -90, 54, 12, 6); paint(ctx, C.gray, 4);
  ctx.save(); ctx.translate(110, -60 - lift * 40);
  ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(26, -30, 0, 20); ctx.lineTo(16, 20); ctx.quadraticCurveTo(44, -24, 14, -64); ctx.closePath(); paint(ctx, C.yellowD);
  ctx.restore();
  ctx.restore();
}
export function crane(ctx, o) {
  const swing = o.swing || 0;
  rr(ctx, -40, -40, 80, 40, 8); paint(ctx, C.grayD);
  ctx.lineWidth = 5; ctx.strokeStyle = C.ink;
  for (let y = -40; y > -380; y -= 34) {
    rr(ctx, -18, y - 34, 36, 34, 0); paint(ctx, C.yellow, 4);
    ctx.beginPath(); ctx.moveTo(-18, y); ctx.lineTo(18, y - 34); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.save(); ctx.translate(0, -384); ctx.scale(Math.cos(swing) || 0.001, 1);
  rr(ctx, -80, -16, 300, 22, 6); paint(ctx, C.yellow, 4);
  rr(ctx, -96, -12, 40, 34, 6); paint(ctx, C.grayD, 4);
  const hx = 120 + (o.trolley || 0) * 80;
  ctx.beginPath(); ctx.moveTo(hx, 6); ctx.lineTo(hx, 6 + (o.rope || 120)); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
  rr(ctx, hx - 14, 2 + (o.rope || 120), 28, 18, 6); paint(ctx, C.red, 4);
  ctx.restore();
  rr(ctx, -26, -410, 52, 30, 8); paint(ctx, C.yellow, 4);
  rr(ctx, -18, -404, 36, 18, 5); paint(ctx, C.glass, 3);
}

// top-down vehicles for the ambulance road
export function topCar(ctx, color, w = 120, h = 66) {
  rr(ctx, -w / 2, -h / 2, w, h, 18); paint(ctx, color);
  rr(ctx, -w / 2 + 24, -h / 2 + 8, w * 0.42, h - 16, 10); paint(ctx, C.glass, 4);
  rr(ctx, -w / 2 + 34, -h / 2 + 12, w * 0.22, h - 24, 6); paint(ctx, color, 3);
}
export function topAmbulance(ctx, on) {
  const w = 160, h = 80;
  rr(ctx, -w / 2, -h / 2, w, h, 16); paint(ctx, C.white);
  rr(ctx, 30, -h / 2 + 8, 34, h - 16, 8); paint(ctx, C.glass, 4);
  ctx.fillStyle = C.red; rr(ctx, -40, -8, 46, 16, 3); ctx.fill(); rr(ctx, -25, -23, 16, 46, 3); ctx.fill();
  rr(ctx, 4, -h / 2 + 4, 18, h - 8, 6); paint(ctx, C.gray, 3);
  ctx.fillStyle = on ? C.red : '#7a3b48'; rr(ctx, 7, -h / 2 + 8, 12, (h - 16) / 2, 4); ctx.fill();
  ctx.fillStyle = on ? '#33416e' : C.blue; rr(ctx, 7, 0, 12, (h - 16) / 2, 4); ctx.fill();
  if (on) { ctx.fillStyle = 'rgba(255,90,90,0.3)'; circ(ctx, 13, -18, 40); ctx.fill(); } else { ctx.fillStyle = 'rgba(90,150,255,0.3)'; circ(ctx, 13, 18, 40); ctx.fill(); }
}
export function cone(ctx, s = 1) {
  ctx.save(); ctx.scale(s, s);
  rr(ctx, -34, -34, 68, 68, 12); paint(ctx, C.orange);
  circ(ctx, 0, 0, 20); paint(ctx, C.white, 4); circ(ctx, 0, 0, 9); paint(ctx, C.orange, 4);
  ctx.restore();
}
export function puddle(ctx) {
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.bezierCurveTo(-60, -40, -10, -36, 10, -30); ctx.bezierCurveTo(50, -40, 70, -10, 56, 14);
  ctx.bezierCurveTo(40, 40, -30, 40, -48, 22); ctx.closePath(); paint(ctx, '#6fb9e6', 4);
  shine(ctx, -30, -18, 40, 8);
}

// ---------------- characters ----------------
export function kid(ctx, o) {
  const st = o.step || 0, sw = Math.sin(st) * 0.5;
  ctx.save(); ctx.scale(o.s || 1, o.s || 1);
  ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.strokeStyle = C.ink;
  [sw, -sw].forEach((a, i) => { ctx.save(); ctx.translate(i ? 8 : -8, -40); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 38); ctx.stroke(); ctx.restore(); });
  if (o.bag) { rr(ctx, -30, -92, 20, 40, 6); paint(ctx, o.bag, 4); }
  rr(ctx, -20, -96, 40, 58, 14); paint(ctx, o.shirt || C.yellow);
  ctx.save(); ctx.translate(14, -86); ctx.rotate(-sw * 0.8 + (o.wave ? -2.4 + Math.sin(G.t * 10) * 0.4 : 0)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.lineWidth = 8; ctx.stroke(); ctx.restore();
  circ(ctx, 0, -122, 26); paint(ctx, o.skin || '#F5C9A0');
  ctx.beginPath(); ctx.arc(0, -126, 26, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(20, -136); ctx.closePath(); paint(ctx, o.hair || '#3b2a20', 4);
  circ(ctx, -8, -120, 3.5); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, 9, -120, 3.5); ctx.fill();
  ctx.beginPath(); ctx.arc(1, -112, 8, 0.2, Math.PI - 0.2); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
export function duck(ctx, o) {
  const st = o.step || 0, s = o.s || 1;
  ctx.save(); ctx.scale(s, s); ctx.rotate(Math.sin(st) * 0.08);
  ctx.lineWidth = 5; ctx.strokeStyle = C.orange; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-6 + Math.sin(st) * 8, 0); ctx.moveTo(8, -10); ctx.lineTo(8 - Math.sin(st) * 8, 0); ctx.stroke();
  ell(ctx, 0, -32, 34, 24); paint(ctx, o.color || C.white, 4);
  ctx.beginPath(); ctx.moveTo(-34, -40); ctx.lineTo(-48, -52); ctx.lineTo(-30, -30); ctx.closePath(); paint(ctx, o.color || C.white, 4);
  circ(ctx, 22, -60, 18); paint(ctx, o.color || C.white, 4);
  ctx.beginPath(); ctx.moveTo(36, -62); ctx.lineTo(54, -58); ctx.lineTo(36, -52); ctx.closePath(); paint(ctx, C.orange, 3);
  circ(ctx, 27, -65, 3.5); ctx.fillStyle = C.ink; ctx.fill();
  ell(ctx, -4, -32, 16, 10, -0.3); paint(ctx, 'rgba(0,0,0,0.06)', 3);
  ctx.restore();
}
export function cat(ctx, o) {
  const s = o.s || 1, tail = Math.sin(G.t * 3) * 0.3;
  ctx.save(); ctx.scale(s, s);
  ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-26, -14); ctx.quadraticCurveTo(-64, -20 + tail * 30, -56, -60 + tail * 20); ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeStyle = '#FFA94D'; ctx.stroke();
  ell(ctx, 0, -30, 32, 30); paint(ctx, '#FFA94D', 4);
  circ(ctx, 0, -74, 28); paint(ctx, '#FFA94D', 4);
  ctx.beginPath(); ctx.moveTo(-24, -88); ctx.lineTo(-20, -114); ctx.lineTo(-4, -98); ctx.closePath(); paint(ctx, '#FFA94D', 4);
  ctx.beginPath(); ctx.moveTo(24, -88); ctx.lineTo(20, -114); ctx.lineTo(4, -98); ctx.closePath(); paint(ctx, '#FFA94D', 4);
  ctx.strokeStyle = '#D9772A'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-14, -98); ctx.lineTo(-10, -88); ctx.moveTo(0, -101); ctx.lineTo(0, -91); ctx.moveTo(14, -98); ctx.lineTo(10, -88); ctx.stroke();
  ctx.fillStyle = C.ink;
  if (o.happy) { ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; ctx.beginPath(); ctx.arc(-10, -74, 5, Math.PI, 0); ctx.moveTo(15, -74); ctx.arc(10, -74, 5, Math.PI, 0); ctx.stroke(); }
  else { ell(ctx, -10, -76, 4, 6); ctx.fill(); ell(ctx, 10, -76, 4, 6); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-4, -66); ctx.lineTo(4, -66); ctx.lineTo(0, -61); ctx.closePath(); ctx.fillStyle = C.pink; ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-8, -62); ctx.lineTo(-34, -66); ctx.moveTo(-8, -60); ctx.lineTo(-34, -56); ctx.moveTo(8, -62); ctx.lineTo(34, -66); ctx.moveTo(8, -60); ctx.lineTo(34, -56); ctx.stroke();
  ctx.restore();
}

// ---------------- fire ----------------
export function flame(ctx, x, y, size, seed = 0) {
  if (size <= 1) return;
  const t = G.t * 8 + seed, w = Math.sin(t) * 0.12, h = 1 + Math.sin(t * 1.3) * 0.08;
  const layers = [[1, '#FF5A26'], [0.72, '#FFA62B'], [0.45, '#FFE66B']];
  for (const [k, col] of layers) {
    const s = size * k;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.55, y);
    ctx.bezierCurveTo(x - s * 0.7, y - s * 0.6 * h, x - s * (0.15 - w), y - s * 0.9 * h, x + s * w * 2, y - s * 1.5 * h);
    ctx.bezierCurveTo(x + s * (0.25 + w), y - s * 0.9 * h, x + s * 0.75, y - s * 0.6 * h, x + s * 0.55, y);
    ctx.quadraticCurveTo(x, y + s * 0.25, x - s * 0.55, y);
    ctx.fillStyle = col; ctx.fill();
    if (k === 1) { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(43,37,64,0.55)'; ctx.stroke(); }
  }
}

// ---------------- scenery ----------------
export function sky(ctx, W, H, top = C.sky1, bottom = C.sky2) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(-40, -40, W + 80, H + 80);
}
export function sun(ctx, x, y, r = 54) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(G.t * 0.25);
  ctx.fillStyle = 'rgba(255,214,90,0.35)';
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(r * 1.1, -10); ctx.lineTo(r * 1.7, 0); ctx.lineTo(r * 1.1, 10); ctx.fill(); }
  ctx.restore();
  circ(ctx, x, y, r); paint(ctx, '#FFD95A', 5);
  circ(ctx, x - 16, y - 6, 5); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, x + 16, y - 6, 5); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + 6, 16, 0.2, Math.PI - 0.2); ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,120,0.5)'; circ(ctx, x - 30, y + 10, 8); ctx.fill(); circ(ctx, x + 30, y + 10, 8); ctx.fill();
}
export function cloud(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(-50, 10, 34, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(-14, -16, 40, Math.PI, Math.PI * 1.9);
  ctx.arc(36, -6, 34, Math.PI * 1.2, Math.PI * 0.2); ctx.arc(30, 22, 22, Math.PI * 1.8, Math.PI * 0.5); ctx.lineTo(-50, 44); ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
  ctx.restore();
}
export function clouds(ctx, W, speed = 12, y0 = 80) {
  for (let i = 0; i < 5; i++) {
    const span = W + 400, x = ((i * 337 + G.t * speed * (1 + i * 0.15)) % span) - 200;
    cloud(ctx, x, y0 + ((i * 53) % 110), 0.7 + ((i * 7) % 5) * 0.12);
  }
}
export function hills(ctx, W, y, color, amp = 40, freq = 0.006, phase = 0) {
  ctx.beginPath(); ctx.moveTo(-40, 800);
  for (let x = -40; x <= W + 40; x += 20) ctx.lineTo(x, y - Math.sin(x * freq + phase) * amp - Math.sin(x * freq * 2.3 + phase) * amp * 0.4);
  ctx.lineTo(W + 40, 800); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
export function tree(ctx, x, y, s = 1, seed = 0) {
  const sway = Math.sin(G.t * 1.5 + seed) * 0.04;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(sway);
  rr(ctx, -10, -70, 20, 72, 6); paint(ctx, '#9B6A43', 4);
  ctx.beginPath(); ctx.arc(-26, -86, 34, 0, Math.PI * 2); ctx.arc(24, -90, 36, 0, Math.PI * 2); ctx.arc(0, -124, 40, 0, Math.PI * 2);
  ctx.fillStyle = C.greenD; ctx.fill();
  ctx.beginPath(); ctx.arc(-26, -86, 34, 0, Math.PI * 2); ctx.arc(24, -90, 36, 0, Math.PI * 2); ctx.arc(0, -124, 40, 0, Math.PI * 2);
  ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke();
  ctx.beginPath(); ctx.arc(-26, -86, 30, 0, Math.PI * 2); ctx.arc(24, -90, 32, 0, Math.PI * 2); ctx.arc(0, -124, 36, 0, Math.PI * 2);
  ctx.fillStyle = C.green; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; circ(ctx, -12, -140, 10); ctx.fill();
  ctx.restore();
}
export function road(ctx, W, y, h, scroll = 0) {
  ctx.fillStyle = '#C9C3DA'; ctx.fillRect(-40, y - 16, W + 80, 16);
  ctx.fillStyle = C.road; ctx.fillRect(-40, y, W + 80, h);
  ctx.fillStyle = C.ink; ctx.fillRect(-40, y, W + 80, 5); ctx.fillRect(-40, y + h - 5, W + 80, 5);
  ctx.fillStyle = '#FFF8E7';
  const dash = 120, off = ((scroll % dash) + dash) % dash;
  for (let x = -dash - off + dash; x < W + dash; x += dash) { rr(ctx, x - dash, y + h / 2 - 5, 64, 10, 5); ctx.fill(); }
}
export function house(ctx, x, y, o) {
  const w = o.w || 200, h = o.h || 150, k = o.progress ?? 4;
  ctx.save(); ctx.translate(x, y);
  if (k >= 1) {
    ctx.save(); ctx.translate(0, o.wallY || 0);
    rr(ctx, -w / 2, -h, w, h, 8); paint(ctx, o.wall || '#FFD36E');
    ctx.strokeStyle = 'rgba(43,37,64,0.18)'; ctx.lineWidth = 3;
    for (let yy = -h + 24; yy < 0; yy += 24) { ctx.beginPath(); ctx.moveTo(-w / 2 + 6, yy); ctx.lineTo(w / 2 - 6, yy); ctx.stroke(); }
    ctx.restore();
  }
  if (k >= 2) {
    ctx.save(); ctx.translate(0, o.roofY || 0);
    rr(ctx, w * 0.2, -h - 92, 30, 60, 4); paint(ctx, '#B45A4A');
    ctx.beginPath(); ctx.moveTo(-w / 2 - 24, -h + 6); ctx.lineTo(0, -h - 96); ctx.lineTo(w / 2 + 24, -h + 6); ctx.closePath(); paint(ctx, o.roof || C.red);
    ctx.restore();
  }
  if (k >= 3) {
    ctx.save(); ctx.translate(0, o.doorY || 0); ctx.globalAlpha = o.doorA ?? 1;
    rr(ctx, -w * 0.12 - 4, -h * 0.55, w * 0.26, h * 0.55, [16, 16, 0, 0]); paint(ctx, '#9B6A43');
    circ(ctx, w * 0.08, -h * 0.27, 4); ctx.fillStyle = C.yellow; ctx.fill();
    ctx.restore();
  }
  if (k >= 4) {
    ctx.save(); ctx.globalAlpha = o.winA ?? 1;
    [-w * 0.34, w * 0.2].forEach((wx) => {
      rr(ctx, wx, -h * 0.78, w * 0.16, w * 0.16, 6); paint(ctx, C.glass, 4);
      ctx.beginPath(); ctx.moveTo(wx + w * 0.08, -h * 0.78); ctx.lineTo(wx + w * 0.08, -h * 0.78 + w * 0.16); ctx.moveTo(wx, -h * 0.78 + w * 0.08); ctx.lineTo(wx + w * 0.16, -h * 0.78 + w * 0.08); ctx.lineWidth = 3; ctx.stroke();
    });
    ctx.restore();
  }
  ctx.restore();
}
export function stickerStar(ctx, x, y, r, fill = '#FFD34D') {
  starPath(ctx, x, y, r, r * 0.5, 5); paint(ctx, fill, Math.max(3, r * 0.08));
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; starPath(ctx, x - r * 0.08, y - r * 0.1, r * 0.45, r * 0.22, 5); ctx.fill();
}
export function heart(ctx, x, y, s, color = '#FF6B8A') { ctx.save(); ctx.translate(x, y); heartPath(ctx, s); paint(ctx, color, 4); ctx.restore(); }
export function bigText(ctx, text, x, y, size = 56, fill = C.white, align = 'center') {
  ctx.font = `800 ${size}px "Baloo 2", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.22; ctx.strokeStyle = C.ink; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
