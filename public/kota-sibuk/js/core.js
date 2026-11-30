// Kota Sibuk — tiny 2D engine: logical 720-high canvas, scenes, tweens, particles, input.
export const H = 720;
export const G = {
  canvas: null, ctx: null, W: 1280, scale: 1, offY: 0, dpr: 1,
  t: 0, scene: null, scenes: {}, tweens: [], timers: [], fx: [], shake: 0,
  trans: null, pointer: { x: 0, y: 0, down: false }, save: null,
};

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => t * (2 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  outBounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

/** Animate numeric props of obj. Resolves when done; cancelled (never resolves) on scene change. */
export function tween(obj, props, dur, easing = 'inOutQuad') {
  return new Promise((resolve) => {
    const from = {};
    for (const k in props) from[k] = obj[k];
    G.tweens.push({ obj, props, from, dur: Math.max(0.001, dur), t: 0, ease: ease[easing] || ease.inOutQuad, resolve });
  });
}
export function wait(sec) {
  return new Promise((resolve) => G.timers.push({ t: sec, resolve }));
}

// ---------- particles ----------
export function particle(p) {
  G.fx.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 1, max: 1, size: 8, grow: 0, color: '#fff', type: 'circle', rot: 0, vr: 0, alpha: 1, layer: 1 }, p, { max: p.life || 1 }));
}
export function burst(x, y, n, opt = {}) {
  for (let i = 0; i < n; i++) {
    const a = opt.angle !== undefined ? opt.angle + rand(-(opt.spread || 0.6), opt.spread || 0.6) : rand(0, Math.PI * 2);
    const sp = rand(opt.speedMin || 120, opt.speed || 360);
    particle({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: opt.g ?? 600, drag: opt.drag ?? 0.6,
      life: rand(opt.lifeMin || 0.5, opt.life || 1.1), size: rand(opt.sizeMin || 6, opt.size || 14),
      color: Array.isArray(opt.color) ? pick(opt.color) : (opt.color || '#fff'), type: opt.type || 'circle',
      vr: rand(-8, 8), grow: opt.grow || 0, layer: opt.layer ?? 1,
    });
  }
}
export const CONFETTI = ['#FF5C5C', '#FFC83D', '#4CD38A', '#4FA9FF', '#B07CFF', '#FF8AC2'];
export function confetti(x, y, n = 60) {
  burst(x, y, n, { color: CONFETTI, type: 'confetti', speed: 900, speedMin: 300, g: 900, drag: 1.2, life: 2.2, lifeMin: 1.2, size: 18, sizeMin: 10, angle: -Math.PI / 2, spread: 1.1, layer: 2 });
}
function updateFx(dt) {
  for (const p of G.fx) {
    p.life -= dt;
    p.vy += p.g * dt;
    const d = Math.max(0, 1 - p.drag * dt);
    p.vx *= d; p.vy *= d;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.rot += p.vr * dt; p.size = Math.max(0, p.size + p.grow * dt);
  }
  G.fx = G.fx.filter((p) => p.life > 0);
}
export function drawFx(ctx, layer) {
  for (const p of G.fx) {
    if (p.layer !== layer) continue;
    const k = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = p.alpha * (p.type === 'smoke' ? k * 0.7 : Math.min(1, k * 3));
    ctx.fillStyle = p.color;
    if (p.type === 'confetti') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * (0.4 + Math.abs(Math.sin(p.rot * 2))));
      ctx.restore();
    } else if (p.type === 'star') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); starPath(ctx, 0, 0, p.size, p.size * 0.45, 5); ctx.fill(); ctx.restore();
    } else if (p.type === 'heart') {
      ctx.save(); ctx.translate(p.x, p.y); heartPath(ctx, p.size); ctx.fill(); ctx.restore();
    } else if (p.type === 'drop') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.1, p.size), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
export function starPath(ctx, x, y, r1, r2, n) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + (i * Math.PI) / n;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
export function heartPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.45, -s * 1.1, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.45, -s * 1.1, s * 1.1, -s * 0.35, 0, s * 0.35);
  ctx.closePath();
}

// ---------- scenes ----------
export function addScene(name, scene) { G.scenes[name] = scene; }
function clearSceneWork() { G.tweens = []; G.timers = []; G.fx = []; G.shake = 0; }
export function startScene(name, params) {
  if (G.scene && G.scene.exit) G.scene.exit();
  clearSceneWork();
  G.scene = G.scenes[name];
  G.sceneName = name;
  if (G.scene.enter) G.scene.enter(params || {});
}
/** Iris-wipe to another scene; cx,cy is where the circle closes. */
export function go(name, params, cx, cy) {
  if (G.trans) return;
  G.trans = { phase: 'out', t: 0, name, params, cx: cx ?? G.W / 2, cy: cy ?? H / 2 };
}
function updateTrans(dt) {
  const tr = G.trans;
  if (!tr) return;
  tr.t += dt / 0.45;
  if (tr.phase === 'out' && tr.t >= 1) {
    startScene(tr.name, tr.params);
    tr.phase = 'in'; tr.t = 0; tr.cx = G.W / 2; tr.cy = H / 2;
  } else if (tr.phase === 'in' && tr.t >= 1) {
    G.trans = null;
  }
}
function drawTrans(ctx) {
  const tr = G.trans;
  if (!tr) return;
  const maxR = Math.hypot(G.W, H);
  const k = tr.phase === 'out' ? 1 - ease.inOutCubic(Math.min(1, tr.t)) : ease.inOutCubic(Math.min(1, tr.t));
  ctx.save();
  ctx.fillStyle = '#1d1b38';
  ctx.beginPath();
  ctx.rect(-50, -50, G.W + 100, H + 100);
  ctx.arc(tr.cx, tr.cy, Math.max(0.5, maxR * k), 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.restore();
}

// ---------- canvas & loop ----------
export function resize() {
  const c = G.canvas, cw = window.innerWidth, ch = window.innerHeight;
  G.dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(cw * G.dpr); c.height = Math.round(ch * G.dpr);
  c.style.width = cw + 'px'; c.style.height = ch + 'px';
  let s = ch / H, W = cw / s, offY = 0;
  if (W < 1100) { s = cw / 1100; W = 1100; offY = (ch - H * s) / 2; }
  G.scale = s; G.W = W; G.offY = offY;
  if (G.scene && G.scene.resize) G.scene.resize();
}
function toLogical(e) {
  return { x: e.clientX / G.scale, y: (e.clientY - G.offY) / G.scale, id: e.pointerId };
}
export function init(canvas) {
  G.canvas = canvas; G.ctx = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = toLogical(e); Object.assign(G.pointer, p, { down: true });
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* not all browsers */ }
    if (!G.trans && G.scene && G.scene.down) G.scene.down(p);
    if (G.onFirstInput) G.onFirstInput();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e); Object.assign(G.pointer, p);
    if (!G.trans && G.scene && G.scene.move) G.scene.move(p);
  });
  const up = (e) => {
    const p = toLogical(e); Object.assign(G.pointer, p, { down: false });
    if (!G.trans && G.scene && G.scene.up) G.scene.up(p);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
export function step(dt) {
  G.t += dt;
  for (const tw of G.tweens) {
    tw.t += dt / tw.dur;
    const k = tw.ease(Math.min(1, tw.t));
    for (const p in tw.props) tw.obj[p] = tw.from[p] + (tw.props[p] - tw.from[p]) * k;
    if (tw.t >= 1) tw.done = true;
  }
  const done = G.tweens.filter((t) => t.done);
  G.tweens = G.tweens.filter((t) => !t.done);
  done.forEach((t) => t.resolve());
  for (const tm of G.timers) { tm.t -= dt; if (tm.t <= 0) tm.done = true; }
  const fired = G.timers.filter((t) => t.done);
  G.timers = G.timers.filter((t) => !t.done);
  fired.forEach((t) => t.resolve());
  if (G.scene && G.scene.update) G.scene.update(dt);
  updateFx(dt);
  updateTrans(dt);
  G.shake = Math.max(0, G.shake - dt * 30);

  const ctx = G.ctx, s = G.scale * G.dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = (G.scene && G.scene.bg) || '#8fd6ff';
  ctx.fillRect(0, 0, G.canvas.width, G.canvas.height);
  const sx = G.shake ? rand(-G.shake, G.shake) : 0, sy = G.shake ? rand(-G.shake, G.shake) : 0;
  ctx.setTransform(s, 0, 0, s, sx * s, G.offY * G.dpr + sy * s);
  if (G.scene && G.scene.draw) G.scene.draw(ctx);
  drawFx(ctx, 1);
  if (G.scene && G.scene.drawTop) G.scene.drawTop(ctx);
  drawFx(ctx, 2);
  drawTrans(ctx);
}

// ---------- save ----------
const KEY = 'kota-sibuk-v1';
export function loadSave() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) { s = {}; }
  G.save = Object.assign({ stickers: 0, houses: [], done: {}, sound: true, music: true }, s);
  return G.save;
}
export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (_) { /* private mode */ }
}
