// Shared UI: big round buttons with drawn icons, the hint hand, caption bubble and star counter.
import { G, H, ease, clamp } from './core.js';
import { C, paint, rr, circ, stickerStar, bigText } from './art.js';
import { sfx, unlock } from './audio.js';

export class UI {
  constructor() { this.items = []; }
  add(b) {
    this.items.push(Object.assign({ r: 48, color: C.white, s: 1, press: 0, visible: true, pulse: false, enabled: true }, b));
    return this.items[this.items.length - 1];
  }
  down(p) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const b = this.items[i];
      if (!b.visible || !b.enabled) continue;
      const bx = typeof b.x === 'function' ? b.x() : b.x, by = typeof b.y === 'function' ? b.y() : b.y;
      if (Math.hypot(p.x - bx, p.y - by) <= b.r * 1.15) {
        unlock(); b.press = 1; if (!b.silent) sfx('tap');
        if (b.onTap) b.onTap(b);
        return true;
      }
    }
    return false;
  }
  update(dt) { for (const b of this.items) b.press = Math.max(0, b.press - dt * 5); }
  draw(ctx) {
    for (const b of this.items) {
      if (!b.visible) continue;
      const bx = typeof b.x === 'function' ? b.x() : b.x, by = typeof b.y === 'function' ? b.y() : b.y;
      const pulse = b.pulse ? 1 + Math.sin(G.t * 6) * 0.06 : 1;
      const s = b.s * pulse * (1 - b.press * 0.12);
      ctx.save(); ctx.translate(bx, by); ctx.scale(s, s);
      ctx.globalAlpha = b.enabled ? 1 : 0.45;
      circ(ctx, 0, 6, b.r); ctx.fillStyle = C.ink; ctx.fill();
      circ(ctx, 0, 0, b.r); paint(ctx, b.color, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(-b.r * 0.3, -b.r * 0.45, b.r * 0.35, b.r * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
      icon(ctx, b.icon, b.r * 0.55, b);
      ctx.restore();
    }
  }
}

export function icon(ctx, name, s, b = {}) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = s * 0.2;
  switch (name) {
    case 'home':
      ctx.beginPath(); ctx.moveTo(-s, -s * 0.05); ctx.lineTo(0, -s * 0.95); ctx.lineTo(s, -s * 0.05); ctx.stroke();
      rr(ctx, -s * 0.68, -s * 0.2, s * 1.36, s * 1.05, s * 0.12); paint(ctx, C.yellow, s * 0.18);
      rr(ctx, -s * 0.2, s * 0.25, s * 0.4, s * 0.6, s * 0.1); ctx.fillStyle = C.ink; ctx.fill();
      break;
    case 'play':
      ctx.beginPath(); ctx.moveTo(-s * 0.45, -s * 0.75); ctx.lineTo(s * 0.8, 0); ctx.lineTo(-s * 0.45, s * 0.75); ctx.closePath(); paint(ctx, C.white, s * 0.16); break;
    case 'right': case 'left': case 'up': case 'down': {
      const a = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[name];
      ctx.save(); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-s * 0.7, -s * 0.28); ctx.lineTo(0, -s * 0.28); ctx.lineTo(0, -s * 0.75); ctx.lineTo(s * 0.8, 0); ctx.lineTo(0, s * 0.75); ctx.lineTo(0, s * 0.28); ctx.lineTo(-s * 0.7, s * 0.28); ctx.closePath();
      paint(ctx, C.white, s * 0.16); ctx.restore(); break;
    }
    case 'siren': {
      const on = b.on && Math.floor(G.t * 6) % 2 === 0;
      ctx.beginPath(); ctx.moveTo(-s * 0.7, s * 0.55); ctx.lineTo(-s * 0.55, -s * 0.2); ctx.quadraticCurveTo(0, -s * 1.05, s * 0.55, -s * 0.2); ctx.lineTo(s * 0.7, s * 0.55); ctx.closePath();
      paint(ctx, on ? '#FF4D4D' : '#FF8A8A', s * 0.16);
      rr(ctx, -s * 0.9, s * 0.5, s * 1.8, s * 0.35, s * 0.1); paint(ctx, C.gray, s * 0.14);
      if (b.on) { ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.moveTo(-s * 1.05, -s * 0.6); ctx.lineTo(-s * 0.8, -s * 0.4); ctx.moveTo(s * 1.05, -s * 0.6); ctx.lineTo(s * 0.8, -s * 0.4); ctx.moveTo(0, -s * 1.25); ctx.lineTo(0, -s * 1.0); ctx.stroke(); }
      break;
    }
    case 'horn':
      ctx.beginPath(); ctx.moveTo(-s * 0.8, -s * 0.25); ctx.lineTo(-s * 0.2, -s * 0.25); ctx.lineTo(s * 0.6, -s * 0.75); ctx.lineTo(s * 0.6, s * 0.75); ctx.lineTo(-s * 0.2, s * 0.25); ctx.lineTo(-s * 0.8, s * 0.25); ctx.closePath(); paint(ctx, C.yellow, s * 0.16); break;
    case 'music':
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.5); ctx.lineTo(-s * 0.3, -s * 0.7); ctx.lineTo(s * 0.6, -s * 0.9); ctx.lineTo(s * 0.6, s * 0.3); ctx.stroke();
      circ(ctx, -s * 0.5, s * 0.55, s * 0.28); ctx.fill(); circ(ctx, s * 0.4, s * 0.35, s * 0.28); ctx.fill();
      if (!b.on) { ctx.strokeStyle = C.red; ctx.beginPath(); ctx.moveTo(-s * 0.9, -s * 0.9); ctx.lineTo(s * 0.9, s * 0.9); ctx.stroke(); }
      break;
    case 'sound':
      ctx.beginPath(); ctx.moveTo(-s * 0.8, -s * 0.3); ctx.lineTo(-s * 0.4, -s * 0.3); ctx.lineTo(s * 0.1, -s * 0.8); ctx.lineTo(s * 0.1, s * 0.8); ctx.lineTo(-s * 0.4, s * 0.3); ctx.lineTo(-s * 0.8, s * 0.3); ctx.closePath(); ctx.fill();
      if (b.on) { ctx.beginPath(); ctx.arc(s * 0.15, 0, s * 0.45, -0.8, 0.8); ctx.moveTo(s * 0.45, -s * 0.6); ctx.arc(s * 0.15, 0, s * 0.75, -0.8, 0.8); ctx.stroke(); }
      else { ctx.strokeStyle = C.red; ctx.beginPath(); ctx.moveTo(-s * 0.9, -s * 0.9); ctx.lineTo(s * 0.9, s * 0.9); ctx.stroke(); }
      break;
    case 'ladder':
      ctx.lineWidth = s * 0.16;
      ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.9); ctx.lineTo(-s * 0.1, -s * 0.9); ctx.moveTo(s * 0.4, s * 0.9); ctx.lineTo(s * 0.7, -s * 0.9);
      for (let i = 0; i < 4; i++) { const y = s * 0.7 - i * s * 0.45; ctx.moveTo(-s * 0.37 + i * 0.07 * s, y); ctx.lineTo(s * 0.43 + i * 0.07 * s, y); }
      ctx.stroke(); break;
    case 'check':
      ctx.lineWidth = s * 0.3; ctx.beginPath(); ctx.moveTo(-s * 0.7, 0); ctx.lineTo(-s * 0.15, s * 0.55); ctx.lineTo(s * 0.75, -s * 0.55); ctx.strokeStyle = C.white; ctx.stroke();
      ctx.lineWidth = s * 0.12; ctx.strokeStyle = C.ink; ctx.stroke(); break;
    case 'swatch':
      circ(ctx, 0, 0, s * 0.85); paint(ctx, b.swatch, s * 0.14); break;
    default: break;
  }
}

/** Animated pointing hand. mode 'tap' bobs; 'hold' presses; 'swipe' moves along dx,dy. */
export function hand(ctx, x, y, mode = 'tap', dx = 0, dy = 0) {
  const t = G.t;
  let ox = 0, oy = 0, s = 1;
  if (mode === 'tap') { const k = (t * 1.6) % 1; oy = k < 0.5 ? -26 * ease.outQuad(k * 2) : -26 * (1 - ease.inQuad((k - 0.5) * 2)); s = k > 0.85 ? 0.92 : 1; }
  else if (mode === 'hold') { s = 0.92 + Math.sin(t * 5) * 0.03; }
  else if (mode === 'swipe') { const k = (t * 0.8) % 1; ox = dx * ease.inOutQuad(clamp(k * 1.3, 0, 1)); oy = dy * ease.inOutQuad(clamp(k * 1.3, 0, 1)); ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; }
  ctx.save(); ctx.translate(x + ox, y + oy); ctx.scale(s, s); ctx.rotate(-0.35);
  if (mode === 'tap' && (t * 1.6) % 1 > 0.85) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5; circ(ctx, 0, -4, 30); ctx.stroke(); }
  rr(ctx, -10, -6, 20, 46, 10); paint(ctx, C.white, 5);
  rr(ctx, -26, 26, 54, 52, 20); paint(ctx, C.white, 5);
  ctx.beginPath(); ctx.moveTo(-10, 34); ctx.lineTo(-10, 46); ctx.moveTo(6, 34); ctx.lineTo(6, 46); ctx.lineWidth = 4; ctx.stroke();
  rr(ctx, -22, 72, 46, 22, 8); paint(ctx, C.blue, 5);
  ctx.restore(); ctx.globalAlpha = 1;
}

export function caption(ctx) {
  const c = G.caption;
  if (!c) return;
  const age = G.t - c.t;
  if (age > 5) return;
  const a = Math.min(1, age * 4, (5 - age) * 2);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = '800 26px "Baloo 2", "Arial Rounded MT Bold", sans-serif';
  const w = Math.min(G.W - 380, ctx.measureText(c.text).width + 50);
  const x = G.W / 2, y = 40 - (1 - Math.min(1, age * 5)) * 30;
  rr(ctx, x - w / 2, y - 25, w, 50, 25); ctx.fillStyle = 'rgba(43,37,64,0.82)'; ctx.fill();
  ctx.fillStyle = C.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.text, x, y + 2, w - 40);
  ctx.restore();
}

export function starCounter(ctx, n, pop = 0) {
  const x = G.W - 110, y = 62;
  rr(ctx, x - 64, y - 34, 150, 68, 34); paint(ctx, C.white, 5);
  ctx.save(); ctx.translate(x - 30, y); ctx.scale(1 + pop * 0.4, 1 + pop * 0.4); ctx.rotate(Math.sin(G.t * 2) * 0.1);
  stickerStar(ctx, 0, 0, 28); ctx.restore();
  bigText(ctx, String(n), x + 34, y + 2, 40, C.white);
}

export function homeButton(ui, onTap) {
  return ui.add({ x: 70, y: 66, r: 44, icon: 'home', color: C.white, onTap });
}
