/* Tower Stack — rebuilt view over the shared deterministic rules.
   The block position, overlap and score come from arcade-engine.js (the
   same code the API replays), so verified scores stay valid. Only the
   presentation is new: isometric blocks, falling offcuts, camera, sound. */
import { api } from '/assets/arcade-api.js?v=3';
import { init, step } from '/assets/arcade-engine.js?v=3';

const GAME = 'tower-stack', RANGE_W = 320, DEPTH = 150, FLOOR = 26;
const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };

let dpr = 1, cw = 0, ch = 0;
function resize() { dpr = Math.min(2, devicePixelRatio || 1); cw = innerWidth; ch = innerHeight; canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
addEventListener('resize', resize); resize();

/* ---------- audio ---------- */
let ac = null, soundOn = store('tower:sound') !== false;
function tone(f, d = .12, type = 'triangle', v = .06, slide = 0) {
  if (!soundOn) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); } catch {}
}
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880];
function setSound(v) { soundOn = v; store('tower:sound', v); $('soundBtn').textContent = v ? '🔊' : '🔈'; $('soundBtn').setAttribute('aria-pressed', String(v)); }
setSound(soundOn);

/* ---------- round state ---------- */
let state = null, session = null, online = false, actions = [], base = 0, pausedMs = 0, pausedAt = 0;
let running = false, paused = false, ended = false, lastDrop = -1000, perfects = 0, streak = 0;
let blocks = [], falling = [], parts = [], rings = [], cam = 0, camTarget = 0, flash = 0, wobble = 0;
const now = () => performance.now() - base - pausedMs;
const hue = (i) => (200 + i * 9) % 360;

function reset() {
  state = init(GAME, 1); actions = []; pausedMs = 0; lastDrop = -1000; perfects = 0; streak = 0; ended = false;
  blocks = [{ left: state.left, width: state.width, i: 0, land: 1 }]; falling = []; parts = []; rings = []; cam = camTarget = 0;
}
async function start() {
  reset();
  $('startScreen').hidden = true; $('overScreen').hidden = true; $('onlineStatus').textContent = '';
  try { session = await api('start', { game: GAME }); online = true; state = init(GAME, session.seed); }
  catch { session = null; online = false; state = init(GAME, crypto.getRandomValues(new Uint32Array(1))[0]); }
  blocks = [{ left: state.left, width: state.width, i: 0, land: 1 }];
  base = performance.now(); running = true; paused = false; $('hint').textContent = 'TAP · SPACE';
  updateScore();
}
const sliderPos = (t) => { const range = RANGE_W - state.width; return (Math.sin(t / 650 * (1 + state.level * .05)) + 1) / 2 * range; };

function drop() {
  if (!running || paused || ended) return;
  const t = Math.round(now());
  if (t - lastDrop < 90) return;                      // API rejects actions closer than 80 ms
  const pos = sliderPos(t), prevLeft = state.left, prevWidth = state.width, level = state.level;
  step(state, 'drop', t); actions.push({ a: 'drop', t }); lastDrop = t;
  const y = level + 1;
  if (state.over) {                                   // missed: the whole block falls
    falling.push({ left: pos, width: prevWidth, y, vy: 0, rot: 0, vr: (pos < prevLeft ? -1 : 1) * 2.4, i: y, dx: pos < prevLeft ? -60 : 60 });
    tone(140, .5, 'sawtooth', .06, -90); wobble = 1; finish(); return;
  }
  const kept = state.width, cut = prevWidth - kept;
  if (cut > .5) {
    const offLeft = pos < prevLeft ? pos : state.left + kept;
    falling.push({ left: offLeft, width: cut, y, vy: 0, rot: 0, vr: (pos < prevLeft ? -1 : 1) * (1.5 + Math.random()), i: y, dx: pos < prevLeft ? -40 : 40 });
    streak = 0; tone(SCALE[Math.min(SCALE.length - 1, Math.floor(level / 3))] , .13, 'triangle', .06);
  } else {
    perfects++; streak++; flash = .5;
    rings.push({ left: state.left, width: kept, y, life: .6 });
    tone(SCALE[Math.min(SCALE.length - 1, streak + 2)], .2, 'sine', .08); tone(SCALE[Math.min(SCALE.length - 1, streak + 4)] * 2, .25, 'sine', .03);
  }
  blocks.push({ left: state.left, width: kept, i: y, land: 0 });
  burst(state.left + kept / 2, y, hue(y), cut > .5 ? 10 : 26);
  camTarget = Math.max(0, y - 4) * FLOOR;
  updateScore();
}

async function finish() {
  ended = true; running = false;
  const score = state.score, floors = state.level, best = store('tower:best') || 0;
  if (score > best) store('tower:best', score);
  setTimeout(() => {
    $('overTitle').textContent = score > best && score > 0 ? 'NEW BEST!' : floors >= 15 ? 'SKYSCRAPER!' : floors >= 6 ? 'NICE STACK' : 'TOPPLED';
    $('overKicker').textContent = `${floors} FLOOR${floors === 1 ? '' : 'S'} HIGH`;
    $('overFloors').textContent = floors; $('overScore').textContent = score; $('overPerfect').textContent = perfects;
    $('overScreen').hidden = false; $('againBtn').focus();
  }, 900);
  if (!score) { $('onlineStatus').textContent = 'Stack at least one floor to post a score.'; return; }
  if (!online || !session) { $('onlineStatus').textContent = 'Offline practice — your local best is saved.'; return; }
  $('onlineStatus').textContent = 'Verifying your tower…';
  try { const d = await api('finish', { runId: session.runId, actions }); $('onlineStatus').textContent = `✓ Verified ${d.score} points · Level ${d.profile.level} · ${d.profile.xp} XP`; }
  catch (e) { $('onlineStatus').textContent = 'Saved locally. Online: ' + e.message; }
  updateBest();
}

function togglePause() {
  if (!running || ended) return;
  if (paused) { pausedMs += performance.now() - pausedAt; paused = false; } else { pausedAt = performance.now(); paused = true; }
  $('pauseScreen').hidden = !paused; $('pauseBtn').textContent = paused ? '▶' : '⏸';
  if (paused) $('resumeBtn').focus();
}
function updateScore() { $('score').textContent = state ? state.level : 0; }
function updateBest() { const b = store('tower:best') || 0; $('bestLine').textContent = b ? `Your best: ${b / 100} floors · ${b} pts` : 'Scores are replay-verified by the arcade server.'; }

/* ---------- effects ---------- */
function burst(x, y, h, n) { if (reduce) n = Math.ceil(n / 3); for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 160; parts.push({ x, z: DEPTH / 2 + (Math.random() - .5) * DEPTH, y: y * FLOOR, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 60 + Math.random() * 120, life: .8, h }); } }

/* ---------- isometric projection ---------- */
let S = 1, OX = 0, OY = 0;
function frameView() {
  S = Math.min(cw / 560, ch / 820) * 1.05;
  OX = cw / 2; OY = ch * .52 + cam * S * .9;
}
const iso = (x, z, y) => [OX + (x - z) * .866 * S - (RANGE_W / 2 - DEPTH / 2) * .866 * S, OY + (x + z) * .5 * S - y * S - (RANGE_W / 2 + DEPTH / 2) * .5 * S + 120 * S];
function box(left, width, y, h, c, alpha = 1) {
  const x0 = left, x1 = left + width, z0 = 0, z1 = DEPTH, y0 = y * FLOOR, y1 = y0 + h;
  const P = (x, z, yy) => iso(x, z, yy);
  ctx.globalAlpha = alpha;
  // top
  ctx.fillStyle = `hsl(${c} 85% 68%)`; poly([P(x0, z0, y1), P(x1, z0, y1), P(x1, z1, y1), P(x0, z1, y1)]);
  // front-right (x face)
  ctx.fillStyle = `hsl(${c} 70% 46%)`; poly([P(x1, z0, y1), P(x1, z1, y1), P(x1, z1, y0), P(x1, z0, y0)]);
  // front-left (z face)
  ctx.fillStyle = `hsl(${c} 75% 56%)`; poly([P(x0, z1, y1), P(x1, z1, y1), P(x1, z1, y0), P(x0, z1, y0)]);
  ctx.globalAlpha = 1;
}
function poly(pts) { ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]); ctx.closePath(); ctx.fill(); }

/* ---------- loop ---------- */
let last = performance.now();
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.033, (t - last) / 1000); last = t;
  if (!paused) {
    cam += (camTarget - cam) * Math.min(1, dt * 4);
    for (const f of falling) { f.vy += 900 * dt; f.y -= f.vy * dt / FLOOR; f.rot += f.vr * dt; f.left += f.dx * dt; }
    falling = falling.filter((f) => f.y > -60);
    for (const p of parts) { p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= 400 * dt; p.life -= dt; }
    parts = parts.filter((p) => p.life > 0);
    for (const r of rings) r.life -= dt; rings = rings.filter((r) => r.life > 0);
    for (const b of blocks) b.land = Math.min(1, b.land + dt * 6);
    flash = Math.max(0, flash - dt * 2); wobble = Math.max(0, wobble - dt);
  }
  draw(t / 1000);
}
function draw(time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); frameView();
  const lvl = state ? state.level : 0, sky = 250 - Math.min(lvl, 40) * 3.5;
  const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, `hsl(${sky} 60% ${Math.max(6, 16 - lvl * .25)}%)`); g.addColorStop(1, `hsl(${sky + 30} 65% ${Math.max(14, 30 - lvl * .3)}%)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  // stars fade in as you climb
  ctx.fillStyle = '#fff';
  for (let k = 0; k < 70; k++) { const x = (k * 97.13 % 1) * cw || (k * 53 % cw), y = ((k * 37.7 + cam * .2) % ch); ctx.globalAlpha = Math.min(.8, lvl / 20) * (.3 + (k % 5) / 7); ctx.fillRect((k * 131) % cw, y, 1.6, 1.6); }
  ctx.globalAlpha = 1;
  // soft glow behind tower
  const top = iso(RANGE_W / 2, DEPTH / 2, (lvl + 1) * FLOOR);
  const glow = ctx.createRadialGradient(top[0], top[1], 10, top[0], top[1], 340 * S); glow.addColorStop(0, `hsla(${hue(lvl)} 90% 70% / .25)`); glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, cw, ch);
  // pedestal
  box(-40, RANGE_W + 80, -4, 4 * FLOOR, 250, 1);
  ctx.save(); if (wobble && !reduce) { ctx.translate(Math.sin(time * 60) * wobble * 4, 0); }
  for (const b of blocks) box(b.left, b.width, b.i - (1 - b.land) * .6, FLOOR, hue(b.i), 1);
  ctx.restore();
  for (const r of rings) { const a = Math.max(0, r.life / .6), grow = (1 - a) * 24; ctx.strokeStyle = `hsla(0 0% 100% / ${a})`; ctx.lineWidth = 3; const P = (x, z) => iso(x, z, (r.y + 1) * FLOOR + 2);
    ctx.beginPath(); const p = [P(r.left - grow, -grow), P(r.left + r.width + grow, -grow), P(r.left + r.width + grow, DEPTH + grow), P(r.left - grow, DEPTH + grow)]; ctx.moveTo(...p[0]); p.slice(1).forEach((q) => ctx.lineTo(...q)); ctx.closePath(); ctx.stroke(); }
  for (const f of falling) { ctx.save(); const c = iso(f.left + f.width / 2, DEPTH / 2, f.y * FLOOR); ctx.translate(c[0], c[1]); ctx.rotate(f.rot * .3); ctx.translate(-c[0], -c[1]); box(f.left, f.width, f.y, FLOOR, hue(f.i), .9); ctx.restore(); }
  // the sliding block
  if (running && state && !ended) { const t = paused ? pausedAt - base - pausedMs : now(); box(sliderPos(t), state.width, state.level + 1, FLOOR, hue(state.level + 1), 1); }
  for (const p of parts) { const q = iso(p.x, p.z, p.y); ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = `hsl(${p.h} 90% 75%)`; ctx.fillRect(q[0] - 2, q[1] - 2, 4, 4); }
  ctx.globalAlpha = 1;
  if (flash) { ctx.fillStyle = `rgba(255,255,255,${flash * .18})`; ctx.fillRect(0, 0, cw, ch);
    ctx.font = `900 ${Math.round(26 * Math.min(1.4, S + .3))}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(255,255,255,${flash * 1.6})`; ctx.fillText(streak > 1 ? `PERFECT ×${streak}` : 'PERFECT', cw / 2, ch * .3); }
}
requestAnimationFrame(loop);

/* ---------- input ---------- */
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') { if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return; e.preventDefault(); if (!running && !$('startScreen').hidden) start(); else drop(); }
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'KeyM') setSound(!soundOn);
});
$('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start);
$('resumeBtn').addEventListener('click', togglePause); $('pauseBtn').addEventListener('click', togglePause);
$('soundBtn').addEventListener('click', () => setSound(!soundOn));
document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused) togglePause(); });
state = init(GAME, 1); blocks = [{ left: state.left, width: state.width, i: 0, land: 1 }]; updateBest();
window.__tower = { info: () => state && { level: state.level, score: state.score, over: state.over, width: state.width, left: state.left, running, actions: actions.length, pos: running ? sliderPos(now()) : null } };
