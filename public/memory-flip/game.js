/* Memory Flip — rebuilt view over the shared deterministic rules.
   Which cards are open or matched, and the score, come from
   arcade-engine.js — the same code the API replays to verify a round. */
import { api } from '/assets/arcade-api.js?v=3';
import { init, step } from '/assets/arcade-engine.js?v=3';

const GAME = 'memory-flip', $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };

/* Eight original icons, each with its own gradient. */
const ICONS = [
  ['Rocket', '#ff9a5a', '#ff4f8b', '<path d="M50 8c16 10 24 28 20 50l-8 10H38l-8-10C26 36 34 18 50 8z" fill="#fff"/><circle cx="50" cy="40" r="8" fill="#ff4f8b"/><path d="M30 58 16 74l18-2zM70 58l14 16-18-2zM42 72h16l-8 18z" fill="#ffd166"/>'],
  ['Planet', '#6ff0ff', '#4a6bff', '<circle cx="50" cy="50" r="22" fill="#fff"/><ellipse cx="50" cy="52" rx="40" ry="11" fill="none" stroke="#ffd166" stroke-width="6" transform="rotate(-18 50 52)"/><circle cx="43" cy="44" r="5" fill="#4a6bff" opacity=".5"/>'],
  ['Bolt', '#ffe066', '#ff9f1c', '<path d="M56 6 22 56h22l-6 38 36-52H52z" fill="#fff"/>'],
  ['Heart', '#ff86c8', '#e0245e', '<path d="M50 86S12 62 12 36a19 19 0 0 1 38-6 19 19 0 0 1 38 6c0 26-38 50-38 50z" fill="#fff"/>'],
  ['Leaf', '#8dffb0', '#18a86b', '<path d="M18 82C14 40 42 14 86 14c0 44-26 72-68 68z" fill="#fff"/><path d="M22 78 70 30" stroke="#18a86b" stroke-width="5" stroke-linecap="round"/>'],
  ['Gem', '#b58bff', '#6a3cff', '<path d="M28 16h44l18 24-40 46-40-46z" fill="#fff"/><path d="M10 40h80M36 16l14 70 14-70" stroke="#6a3cff" stroke-width="4" fill="none"/>'],
  ['Moon', '#a0b4ff', '#2b3a8f', '<path d="M64 12a38 38 0 1 0 24 62A30 30 0 0 1 64 12z" fill="#fff"/><circle cx="74" cy="26" r="4" fill="#ffd166"/><circle cx="84" cy="44" r="3" fill="#ffd166"/>'],
  ['Star', '#ffd166', '#ff7a45', '<path d="m50 8 12 26 28 3-21 19 6 28-25-15-25 15 6-28-21-19 28-3z" fill="#fff"/>'],
];
const svg = (i) => `<svg viewBox="0 0 100 100" aria-hidden="true">${ICONS[i][3]}</svg>`;

/* ---------- audio ---------- */
let ac = null, soundOn = store('memory:sound') !== false;
function tone(f, d = .1, type = 'triangle', v = .05) {
  if (!soundOn) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); } catch {}
}
function setSound(v) { soundOn = v; store('memory:sound', v); $('soundBtn').textContent = v ? '🔊' : '🔈'; $('soundBtn').setAttribute('aria-pressed', String(v)); }
setSound(soundOn);

/* ---------- round ---------- */
let state = null, session = null, online = false, actions = [], base = 0, running = false, ended = false;
let lockUntil = 0, moves = 0, streak = 0, bestStreak = 0, focusIndex = 0, timer = 0, lastAct = -1000;
const shown = new Set();             // cards visible on screen (open, or waiting to flip back)
const now = () => Math.round(performance.now() - base);
const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function buildBoard() {
  const board = $('board');
  board.replaceChildren(...state.tiles.map((icon, i) => {
    const [name, g1, g2] = ICONS[icon];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mf-card'; b.dataset.i = i; b.setAttribute('role', 'gridcell'); b.tabIndex = i === focusIndex ? 0 : -1;
    b.style.setProperty('--g1', g1); b.style.setProperty('--g2', g2);
    b.setAttribute('aria-label', `Card ${i + 1}, face down`);
    b.innerHTML = `<span class="mf-inner"><span class="mf-face mf-back"></span><span class="mf-face mf-front">${svg(icon)}</span></span>`;
    b.dataset.name = name;
    if (!reduce) { b.style.opacity = 0; b.style.transform = 'translateY(14px) scale(.9)'; setTimeout(() => { b.style.transition = 'opacity .35s, transform .45s cubic-bezier(.3,1.5,.5,1)'; b.style.opacity = ''; b.style.transform = ''; }, 40 + i * 35); }
    return b;
  }));
}
function paint() {
  for (const b of $('board').children) {
    const i = +b.dataset.i, done = state.matched.includes(i), open = shown.has(i);
    b.classList.toggle('done', done); b.classList.toggle('open', open && !done);
    b.setAttribute('aria-label', `Card ${i + 1}, ${done ? b.dataset.name + ', matched' : open ? b.dataset.name : 'face down'}`);
    b.setAttribute('aria-disabled', String(done));
  }
  $('score').textContent = state.score; $('pairs').textContent = `${state.pairs}/8`; $('moves').textContent = moves;
}

async function start() {
  $('startScreen').hidden = true; $('overScreen').hidden = true; $('onlineStatus').textContent = '';
  try { session = await api('start', { game: GAME }); online = true; state = init(GAME, session.seed); }
  catch { session = null; online = false; state = init(GAME, crypto.getRandomValues(new Uint32Array(1))[0]); }
  actions = []; shown.clear(); moves = 0; streak = 0; bestStreak = 0; lockUntil = 0; lastAct = -1000; ended = false; focusIndex = 0;
  buildBoard(); paint(); base = performance.now(); running = true;
  clearInterval(timer); timer = setInterval(() => { if (running) $('time').textContent = fmt(now()); }, 250);
  $('tip').textContent = 'Flip two cards. Match all eight pairs — the faster, the higher your score.';
  $('board').querySelector('.mf-card')?.focus();
}

function flip(i) {
  if (!running || ended || state.matched.includes(i) || shown.has(i)) return;
  const t = now();
  if (t < lockUntil || t - lastAct < 90) return;
  // The rules keep a mismatched pair "open" until a different card is flipped,
  // so one of those two cannot be the very next flip. Say so instead of ignoring the tap.
  if (state.open.length === 2 && state.open.includes(i)) {
    const card = $('board').children[i]; card.classList.remove('miss'); void card.offsetWidth; card.classList.add('nudge');
    setTimeout(() => card.classList.remove('nudge'), 400);
    $('tip').textContent = 'Flip a different card first — that one was just checked.'; tone(220, .08, 'square', .02); return;
  }
  if (state.open.length === 2) shown.clear();
  const before = state.pairs, openBefore = state.open.length;
  step(state, i, t);
  if (!state.open.includes(i) && !state.matched.includes(i)) return;   // rules ignored it
  actions.push({ a: i, t }); lastAct = t; shown.add(i);
  tone(520 + Math.random() * 60, .06, 'sine', .04);
  if (state.pairs > before) {
    moves++; streak++; bestStreak = Math.max(bestStreak, streak);
    state.matched.forEach((m) => shown.delete(m));
    setTimeout(() => { tone(660, .12, 'triangle', .06); tone(990, .2, 'sine', .04); }, 120);
    $('tip').innerHTML = streak > 1 ? `<span class="mf-streak">${streak} in a row!</span> Keep going.` : 'Match! Find the next pair.';
    if (state.over) win();
  } else if (openBefore === 1 && state.open.length === 2) {
    moves++; streak = 0; lockUntil = t + 700;
    const pair = [...state.open];
    pair.forEach((p) => $('board').children[p].classList.add('miss'));
    setTimeout(() => { tone(180, .15, 'square', .03); }, 260);
    setTimeout(() => { pair.forEach((p) => { shown.delete(p); $('board').children[p]?.classList.remove('miss'); }); paint(); }, 700);
    $('tip').textContent = 'Not a pair — remember where they were.';
  }
  paint();
}

async function win() {
  running = false; ended = true; clearInterval(timer);
  const t = now(), score = state.score, best = store('memory:best') || 0;
  if (score > best) store('memory:best', score);
  $('time').textContent = fmt(t);
  [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => tone(f, .18, 'triangle', .06), k * 110));
  confetti();
  setTimeout(() => {
    $('overTitle').textContent = score > best ? 'NEW BEST!' : moves <= 10 ? 'SHARP MIND!' : 'CLEARED!';
    $('overKicker').textContent = `BEST STREAK ×${bestStreak}`;
    $('overScore').textContent = score; $('overTime').textContent = fmt(t); $('overMoves').textContent = moves;
    $('overScreen').hidden = false; $('againBtn').focus();
  }, 1100);
  if (!online || !session) { $('onlineStatus').textContent = 'Offline practice — your local best is saved.'; updateBest(); return; }
  $('onlineStatus').textContent = 'Verifying your round…';
  try { const d = await api('finish', { runId: session.runId, actions }); $('onlineStatus').textContent = `✓ Verified ${d.score} points · Level ${d.profile.level} · ${d.profile.xp} XP`; }
  catch (e) { $('onlineStatus').textContent = 'Saved locally. Online: ' + e.message; }
  updateBest();
}
function updateBest() { const b = store('memory:best') || 0; $('bestLine').textContent = b ? `Your best: ${b} points` : 'Scores are replay-verified by the arcade server.'; }

/* ---------- confetti ---------- */
function confetti() {
  if (reduce) return;
  const c = $('confetti'), x = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * d; c.height = innerHeight * d; x.scale(d, d);
  const colors = ICONS.map((k) => k[1]), bits = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 900, vy: -Math.random() * 900 - 200, r: Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)], s: 4 + Math.random() * 6 }));
  let t0 = performance.now();
  (function tick(t) {
    const dt = .016, age = (t - t0) / 1000; x.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) { b.vy += 1400 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .99; b.r += .2; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.fillStyle = b.c; x.globalAlpha = Math.max(0, 1 - age / 2.4); x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore(); }
    if (age < 2.4) requestAnimationFrame(tick); else x.clearRect(0, 0, innerWidth, innerHeight);
  })(t0);
}

/* ---------- input ---------- */
$('board').addEventListener('click', (e) => { const b = e.target.closest('.mf-card'); if (b) { focusIndex = +b.dataset.i; flip(focusIndex); } });
$('board').addEventListener('keydown', (e) => {
  const moveBy = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key];
  if (moveBy === undefined) return;
  e.preventDefault();
  const next = focusIndex + moveBy;
  if (next < 0 || next > 15 || (Math.abs(moveBy) === 1 && Math.floor(next / 4) !== Math.floor(focusIndex / 4))) return;
  $('board').children[focusIndex].tabIndex = -1; focusIndex = next; const n = $('board').children[next]; n.tabIndex = 0; n.focus();
});
$('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start);
$('restartBtn').addEventListener('click', () => { if (!$('startScreen').hidden) return; start(); });
$('soundBtn').addEventListener('click', () => setSound(!soundOn));
state = init(GAME, 1); buildBoard(); paint(); updateBest();
window.__memory = { info: () => state && { tiles: state.tiles, matched: state.matched.length, pairs: state.pairs, score: state.score, running, over: state.over } };
