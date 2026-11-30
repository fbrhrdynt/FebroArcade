/* Flux Breaker — original Febro Arcade game. Plain canvas + WebAudio, no dependencies. */
(() => {
  'use strict';
  const W = 640, H = 900;                       // logical board
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };

  /* ---------- view ---------- */
  let scale = 1, ox = 0, oy = 0, dpr = 1, cw = 0, ch = 0;
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    cw = innerWidth; ch = innerHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    const top = 104, bottom = 14;
    scale = Math.min(cw / W, (ch - top - bottom) / H);
    ox = (cw - W * scale) / 2; oy = top + (ch - top - bottom - H * scale) / 2;
  }
  addEventListener('resize', resize); resize();
  const toBoard = (clientX) => (clientX - ox) / scale;

  /* ---------- audio ---------- */
  let audio = null, soundOn = store('flux:sound') !== false;
  function tone(freq, dur = .08, type = 'square', vol = .05, slide = 0) {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .02);
    } catch {}
  }
  const sfx = {
    paddle: () => tone(196, .09, 'triangle', .07, 90),
    hit: (c) => tone(330 + Math.min(c, 20) * 38, .06, 'square', .035),
    pop: () => { tone(880, .09, 'sawtooth', .03, -500); tone(140, .12, 'triangle', .05, -60); },
    steel: () => tone(1200, .04, 'square', .02),
    power: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .09, 'triangle', .05), i * 55)),
    lose: () => tone(330, .45, 'sawtooth', .05, -280),
    clear: () => [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .06), i * 85)),
    laser: () => tone(1500, .05, 'sawtooth', .015, -900),
    boom: () => { tone(90, .3, 'sawtooth', .07, -50); tone(60, .35, 'square', .05, -30); },
  };
  function setSound(v) { soundOn = v; store('flux:sound', v); $('soundBtn').textContent = v ? '🔊' : '🔈'; $('soundBtn').setAttribute('aria-pressed', String(v)); $('soundBtn').setAttribute('aria-label', v ? 'Sound on' : 'Sound off'); }
  setSound(soundOn);

  /* ---------- state ---------- */
  const COLS = 10, BW = 56, BH = 24, GAP = 6, LEFT = (W - (COLS * BW + (COLS - 1) * GAP)) / 2, TOP = 110;
  const POWERS = { multi: '#4ff3ff', wide: '#7dff8a', laser: '#ff5fd2', slow: '#ffd84f', shield: '#8ea2ff', life: '#ff6b6b' };
  const LABEL = { multi: '◎', wide: '↔', laser: '⚡', slow: '◷', shield: '▁', life: '♥' };
  let S = null, running = false, paused = false, round = null, last = 0, raf = 0;
  const best = () => store('flux:best') || 0;

  function newGame() {
    S = { score: 0, level: 1, lives: 3, combo: 0, bestCombo: 1, balls: [], bricks: [], drops: [], shots: [], parts: [], floats: [], rings: [],
      paddle: { x: W / 2, w: 120, target: W / 2, squash: 0 }, wideT: 0, laserT: 0, slowT: 0, shield: 0, fireCD: 0, shake: 0, flash: 0, timeScale: 1, slowmoT: 0, t: 0, keys: { l: false, r: false }, stars: makeStars() };
    buildLevel(); serveBall();
  }
  function makeStars() { return Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), z: .2 + Math.random() * .8 })); }
  function speed() { return Math.min(860, 470 * Math.pow(1.045, S.level - 1)) * (S.slowT > 0 ? .68 : 1); }
  function serveBall() { S.balls = [{ x: S.paddle.x, y: H - 92, vx: 0, vy: 0, r: 9, stuck: true, trail: [] }]; S.combo = 0; }

  /* Eight layouts, cycling with rising toughness. hp: 1-3, steel: unbreakable, bomb: clears neighbours. */
  function buildLevel() {
    const L = S.level, kind = (L - 1) % 8, rows = Math.min(10, 6 + Math.floor((L - 1) / 2)), tough = Math.floor((L - 1) / 3);
    const bricks = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
      const cx = c - 4.5, cy = r - rows / 2 + .5;
      let on = true;
      if (kind === 1) on = Math.abs(cx) <= r * .55 + .5;                         // pyramid
      if (kind === 2) on = Math.abs(cx) + Math.abs(cy) <= rows / 2 + .4;           // diamond
      if (kind === 3) on = (r + c) % 2 === 0 || r === 0;                           // checker
      if (kind === 4) on = !(r > 1 && Math.abs(cx) < 2.6 && r < rows - 1);          // arch
      if (kind === 5) on = r % 2 === 0 || c === 0 || c === COLS - 1;                // stripes
      if (kind === 6) on = [0, 1, 3, 4].includes(r % 5) && !(r % 5 === 1 && (c === 2 || c === 7)) && !(r % 5 === 3 && Math.abs(cx) < 1); // invaders
      if (kind === 7) on = c % 3 !== 1 || r < 2;                                     // tunnels
      if (!on) continue;
      let hp = 1 + Math.min(2, Math.floor((rows - 1 - r) / 3) + tough);
      let type = 'brick';
      if (L >= 3 && ((kind === 7 && c % 3 === 1 && r === 2) || (kind === 4 && r === rows - 1 && (c === 0 || c === COLS - 1)) || (kind === 2 && r === Math.floor(rows / 2) && (c === 1 || c === 8)))) type = 'steel';
      if (L >= 2 && type === 'brick' && Math.random() < .045 + L * .004) type = 'bomb';
      bricks.push({ x: LEFT + c * (BW + GAP), y: TOP + r * (BH + GAP), w: BW, h: BH, hp, max: hp, type, hitT: 0, born: (r + c) * .025 });
    }
    S.bricks = bricks;
  }

  /* ---------- input ---------- */
  let pointerDown = false, downAt = 0;
  canvas.addEventListener('pointermove', (e) => { if (S) S.paddle.target = toBoard(e.clientX); });
  canvas.addEventListener('pointerdown', (e) => { pointerDown = true; downAt = performance.now(); if (S) S.paddle.target = toBoard(e.clientX); canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointerup', () => { if (pointerDown && performance.now() - downAt < 260) action(); pointerDown = false; });
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input,textarea,[contenteditable]')) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { if (S) S.keys.l = true; e.preventDefault(); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { if (S) S.keys.r = true; e.preventDefault(); }
    if (e.code === 'Space') { e.preventDefault(); if (!running && !$('startScreen').hidden) start(); else action(); }
    if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    if (e.code === 'KeyM') setSound(!soundOn);
  });
  addEventListener('keyup', (e) => { if (!S) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') S.keys.l = false; if (e.code === 'ArrowRight' || e.code === 'KeyD') S.keys.r = false; });
  function action() {
    if (!running || paused) return;
    const stuck = S.balls.filter((b) => b.stuck);
    if (stuck.length) { stuck.forEach((b) => { const a = (Math.random() - .5) * .5; b.stuck = false; b.vx = Math.sin(a) * speed(); b.vy = -Math.cos(a) * speed(); }); sfx.paddle(); return; }
    if (S.laserT > 0 && S.fireCD <= 0) fire();
  }
  function fire() { const p = S.paddle, y = H - 74; S.shots.push({ x: p.x - p.w / 2 + 10, y }, { x: p.x + p.w / 2 - 10, y }); S.fireCD = .22; sfx.laser(); }

  /* ---------- helpers ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  function burst(x, y, color, n = 14, power = 1) {
    if (reduce) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = rand(80, 360) * power; S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.35, .8), max: .8, color, size: rand(2, 5) }); }
  }
  function float(x, y, text, color = '#fff') { S.floats.push({ x, y, text, color, life: .9 }); }
  function shake(v) { if (!reduce) S.shake = Math.min(18, S.shake + v); }
  function mult() { return Math.min(5, 1 + Math.floor(S.combo / 4)); }
  function brickColor(b) {
    if (b.type === 'steel') return '#9aa3c7';
    if (b.type === 'bomb') return '#ffb547';
    return ['#4ff3ff', '#a17bff', '#ff5fd2'][Math.min(2, b.hp - 1)];
  }
  function addScore(n, x, y) { const v = n * mult(); S.score += v; if (x !== undefined) float(x, y, '+' + v, mult() > 1 ? '#ffd84f' : '#e8e9ff'); }

  function damage(b, fromLaser = false) {
    if (b.type === 'steel') { b.hitT = .15; sfx.steel(); burst(b.x + b.w / 2, b.y + b.h / 2, '#c7cde8', 4, .5); return; }
    S.combo++; S.bestCombo = Math.max(S.bestCombo, mult());
    b.hp--; b.hitT = .15;
    if (b.hp > 0 && b.type !== 'bomb') { addScore(10); sfx.hit(S.combo); burst(b.x + b.w / 2, b.y + b.h / 2, brickColor(b), 5, .5); return; }
    destroy(b, fromLaser);
  }
  function destroy(b) {
    const i = S.bricks.indexOf(b); if (i < 0) return;
    S.bricks.splice(i, 1);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    addScore(10 + b.max * 10, cx, cy);
    burst(cx, cy, brickColor(b), 16); shake(3); sfx.pop();
    S.rings.push({ x: cx, y: cy, r: 6, life: .35, color: brickColor(b) });
    if (b.type === 'bomb') {
      sfx.boom(); shake(10); S.flash = .25; S.rings.push({ x: cx, y: cy, r: 10, life: .5, color: '#ffb547', big: true });
      [...S.bricks].filter((o) => o.type !== 'steel' && Math.abs(o.x - b.x) <= BW + GAP + 1 && Math.abs(o.y - b.y) <= BH + GAP + 1).forEach((o) => { o.hp = 1; o.type = o.type === 'bomb' ? 'bomb' : 'brick'; setTimeout(() => S && destroy(o), 60); });
    }
    if (Math.random() < .13 + Math.min(.06, S.level * .006)) {
      const pool = ['multi', 'multi', 'wide', 'wide', 'laser', 'slow', 'shield', S.lives < 5 ? 'life' : 'wide'];
      S.drops.push({ x: cx, y: cy, type: pool[Math.floor(Math.random() * pool.length)], spin: 0 });
    }
    if (!S.bricks.some((o) => o.type !== 'steel')) levelClear();
  }
  function levelClear() {
    if (S.clearing) return; S.clearing = true;
    const bonus = 250 * S.level; S.score += bonus; float(W / 2, H / 2, `LEVEL ${S.level} CLEAR  +${bonus}`, '#7dff8a');
    sfx.clear(); S.flash = .4; S.slowmoT = reduce ? 0 : .9;
    setTimeout(() => { if (!S || !running) return; S.level++; S.drops = []; S.shots = []; buildLevel(); serveBall(); S.clearing = false; }, 900);
  }
  function grant(type) {
    sfx.power(); float(S.paddle.x, H - 110, { multi: 'MULTI BALL', wide: 'WIDE', laser: 'LASER', slow: 'SLOW', shield: 'SHIELD', life: '+1 LIFE' }[type], POWERS[type]);
    if (type === 'multi') { const src = S.balls.find((b) => !b.stuck) || S.balls[0]; if (!src) return; const sp = speed(); [-.45, .45].forEach((a) => { if (S.balls.length < 12) { const ang = Math.atan2(src.vx || .01, -(src.vy || -sp)) + a; S.balls.push({ x: src.x, y: src.y, vx: Math.sin(ang) * sp, vy: -Math.cos(ang) * sp, r: 9, stuck: false, trail: [] }); } }); }
    if (type === 'wide') S.wideT = 14;
    if (type === 'laser') S.laserT = 10;
    if (type === 'slow') { S.slowT = 9; S.balls.forEach((b) => { const k = speed() / Math.hypot(b.vx, b.vy || 1); if (!b.stuck) { b.vx *= k; b.vy *= k; } }); }
    if (type === 'shield') S.shield = 1;
    if (type === 'life') S.lives = Math.min(5, S.lives + 1);
  }

  /* ---------- simulation ---------- */
  function update(dt) {
    S.t += dt;
    const p = S.paddle;
    p.w += ((S.wideT > 0 ? 190 : 120) - p.w) * Math.min(1, dt * 10);
    if (S.keys.l || S.keys.r) p.target = p.x + (S.keys.r - S.keys.l) * 900 * dt;
    p.target = Math.max(p.w / 2 + 4, Math.min(W - p.w / 2 - 4, p.target));
    const prevX = p.x; p.x += (p.target - p.x) * Math.min(1, dt * 22); p.vx = (p.x - prevX) / dt;
    p.squash = Math.max(0, p.squash - dt * 4);
    for (const k of ['wideT', 'laserT', 'slowT', 'fireCD']) S[k] = Math.max(0, S[k] - dt);
    if (S.laserT > 0 && pointerDown && S.fireCD <= 0 && !S.balls.some((b) => b.stuck)) fire();

    for (const b of S.balls) {
      if (b.stuck) { b.x = p.x; b.y = H - 92; continue; }
      const sp = Math.hypot(b.vx, b.vy), target = speed();
      if (Math.abs(sp - target) > 4) { b.vx *= target / sp; b.vy *= target / sp; }
      const steps = Math.ceil(sp * dt / 4);
      for (let i = 0; i < steps; i++) { step(b, dt / steps); if (b.dead) break; }
      b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 12) b.trail.shift();
    }
    const before = S.balls.length;
    S.balls = S.balls.filter((b) => !b.dead);
    if (before && !S.balls.length) loseLife();

    for (const s of S.shots) { s.y -= 900 * dt; for (const b of S.bricks) if (s.x > b.x && s.x < b.x + b.w && s.y > b.y && s.y < b.y + b.h) { s.dead = true; damage(b, true); break; } if (s.y < 40) s.dead = true; }
    S.shots = S.shots.filter((s) => !s.dead);
    for (const d of S.drops) {
      d.y += 210 * dt; d.spin += dt * 4;
      if (d.y > H - 80 && d.y < H - 50 && Math.abs(d.x - p.x) < p.w / 2 + 16) { d.dead = true; grant(d.type); burst(d.x, d.y, POWERS[d.type], 18, .8); }
      if (d.y > H + 20) d.dead = true;
    }
    S.drops = S.drops.filter((d) => !d.dead);
    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 520 * dt; q.vx *= .985; q.life -= dt; }
    S.parts = S.parts.filter((q) => q.life > 0);
    for (const f of S.floats) { f.y -= 50 * dt; f.life -= dt; }
    S.floats = S.floats.filter((f) => f.life > 0);
    for (const r of S.rings) { r.r += (r.big ? 360 : 160) * dt; r.life -= dt; }
    S.rings = S.rings.filter((r) => r.life > 0);
    for (const b of S.bricks) b.hitT = Math.max(0, b.hitT - dt);
    S.shake = Math.max(0, S.shake - dt * 40); S.flash = Math.max(0, S.flash - dt);
  }
  function step(b, dt) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
    if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
    if (b.y < 60 + b.r) { b.y = 60 + b.r; b.vy = Math.abs(b.vy); }
    const p = S.paddle, py = H - 72;
    if (b.vy > 0 && b.y + b.r >= py && b.y + b.r <= py + 18 + b.vy * dt && Math.abs(b.x - p.x) <= p.w / 2 + b.r) {
      const off = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2))), ang = off * 1.05 + Math.max(-.2, Math.min(.2, p.vx / 4000)), sp = speed();
      b.vx = Math.sin(ang) * sp; b.vy = -Math.abs(Math.cos(ang) * sp); b.y = py - b.r;
      p.squash = 1; S.combo = 0; sfx.paddle(); burst(b.x, py, '#8b6cff', 6, .4);
    }
    if (S.shield && b.vy > 0 && b.y + b.r >= H - 34) { b.vy = -Math.abs(b.vy); b.y = H - 34 - b.r; S.shield = 0; burst(b.x, H - 34, '#8ea2ff', 24); sfx.power(); }
    if (b.y - b.r > H) { b.dead = true; return; }
    for (const k of S.bricks) {
      const nx = Math.max(k.x, Math.min(b.x, k.x + k.w)), ny = Math.max(k.y, Math.min(b.y, k.y + k.h)), dx = b.x - nx, dy = b.y - ny;
      if (dx * dx + dy * dy > b.r * b.r) continue;
      const ol = b.x + b.r - k.x, or = k.x + k.w - (b.x - b.r), ot = b.y + b.r - k.y, ob = k.y + k.h - (b.y - b.r);
      const m = Math.min(ol, or, ot, ob);
      if (m === ol) { b.x = k.x - b.r; b.vx = -Math.abs(b.vx); } else if (m === or) { b.x = k.x + k.w + b.r; b.vx = Math.abs(b.vx); }
      else if (m === ot) { b.y = k.y - b.r; b.vy = -Math.abs(b.vy); } else { b.y = k.y + k.h + b.r; b.vy = Math.abs(b.vy); }
      // never let the ball settle into a near-horizontal loop
      if (Math.abs(b.vy) < speed() * .22) b.vy = Math.sign(b.vy || 1) * speed() * .22;
      damage(k);
      break;
    }
  }
  function loseLife() {
    S.lives--; sfx.lose(); shake(14); S.flash = .3; S.combo = 0; S.wideT = 0; S.laserT = 0; S.slowT = 0; S.drops = [];
    if (S.lives <= 0) { gameOver(); return; }
    float(W / 2, H / 2, 'BALL LOST', '#ff6b6b'); serveBall();
  }

  /* ---------- drawing ---------- */
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createRadialGradient(cw / 2, ch * .25, 40, cw / 2, ch * .4, Math.max(cw, ch));
    g.addColorStop(0, '#1b1446'); g.addColorStop(1, '#05060f'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    const t = S ? S.t : performance.now() / 1000;
    for (const s of (S?.stars || idleStars)) { const y = ((s.y + t * .012 * s.z) % 1) * ch; ctx.fillStyle = `rgba(190,200,255,${.15 + s.z * .5})`; ctx.fillRect(s.x * cw, y, s.z * 2, s.z * 2); }
    if (!S) return;
    const sx = S.shake ? rand(-S.shake, S.shake) : 0, sy = S.shake ? rand(-S.shake, S.shake) : 0;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (ox + sx * scale), dpr * (oy + sy * scale));

    // board frame + perspective grid
    roundRect(0, 50, W, H - 50, 22); ctx.fillStyle = 'rgba(10,10,30,.55)'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(139,108,255,.09)'; ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 50); ctx.lineTo(x, H); ctx.stroke(); }
    const off = (t * 30) % 40;
    for (let y = 50 + off; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(139,108,255,.45)'; ctx.lineWidth = 2; roundRect(1, 51, W - 2, H - 52, 22); ctx.stroke();

    // bricks
    for (const b of S.bricks) {
      const appear = Math.min(1, Math.max(0, (S.t - b.born) * 4)), c = brickColor(b), lift = b.hitT * 20;
      if (appear <= 0) continue;
      ctx.save(); ctx.globalAlpha = appear; ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + (1 - appear) * -30); ctx.scale(1 + lift * .01, 1 + lift * .02);
      ctx.shadowColor = c; ctx.shadowBlur = b.type === 'bomb' ? 14 + Math.sin(S.t * 8) * 6 : 10;
      const grad = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2); grad.addColorStop(0, c); grad.addColorStop(1, shade(c, -.35));
      roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 7); ctx.fillStyle = grad; ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.35)'; roundRect(-b.w / 2 + 4, -b.h / 2 + 3, b.w - 8, 4, 2); ctx.fill();
      if (b.type === 'steel') { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-b.w / 2 + 6, b.h / 2 - 5); ctx.lineTo(b.w / 2 - 6, -b.h / 2 + 5); ctx.stroke(); }
      else if (b.type === 'bomb') { ctx.fillStyle = '#3a1d00'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✸', 0, 1); }
      else if (b.max > 1) { ctx.fillStyle = 'rgba(10,8,30,.55)'; for (let i = 0; i < b.hp; i++) { ctx.beginPath(); ctx.arc(-((b.hp - 1) * 5) + i * 10, 2, 2.6, 0, Math.PI * 2); ctx.fill(); } }
      if (b.hitT) { ctx.fillStyle = `rgba(255,255,255,${b.hitT * 4})`; roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 7); ctx.fill(); }
      ctx.restore();
    }
    // rings
    for (const r of S.rings) { ctx.strokeStyle = r.color; ctx.globalAlpha = Math.max(0, r.life * 2.5); ctx.lineWidth = r.big ? 4 : 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // drops
    for (const d of S.drops) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.shadowColor = POWERS[d.type]; ctx.shadowBlur = 16;
      roundRect(-20, -12, 40, 24, 12); ctx.fillStyle = POWERS[d.type]; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#12082c'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(LABEL[d.type], 0, 1); ctx.restore();
    }
    // lasers
    ctx.fillStyle = '#ff5fd2'; ctx.shadowColor = '#ff5fd2'; ctx.shadowBlur = 12;
    for (const s of S.shots) ctx.fillRect(s.x - 2, s.y - 14, 4, 18);
    ctx.shadowBlur = 0;
    // shield
    if (S.shield) { ctx.strokeStyle = '#8ea2ff'; ctx.shadowColor = '#8ea2ff'; ctx.shadowBlur = 18; ctx.lineWidth = 4; ctx.globalAlpha = .6 + Math.sin(S.t * 6) * .3; ctx.beginPath(); ctx.moveTo(14, H - 32); ctx.lineTo(W - 14, H - 32); ctx.stroke(); ctx.globalAlpha = 1; ctx.shadowBlur = 0; }
    // paddle
    const p = S.paddle, sq = p.squash * 6, py = H - 72;
    ctx.save(); ctx.translate(p.x, py + 8);
    ctx.shadowColor = S.laserT ? '#ff5fd2' : '#8b6cff'; ctx.shadowBlur = 22;
    const pg = ctx.createLinearGradient(-p.w / 2, 0, p.w / 2, 0); pg.addColorStop(0, '#4ff3ff'); pg.addColorStop(.5, '#b7a6ff'); pg.addColorStop(1, '#ff5fd2');
    roundRect(-p.w / 2 - sq, -8 + sq / 2, p.w + sq * 2, 16 - sq, 8); ctx.fillStyle = pg; ctx.fill(); ctx.shadowBlur = 0;
    if (S.laserT) { ctx.fillStyle = '#ff5fd2'; ctx.fillRect(-p.w / 2 + 6, -16, 8, 10); ctx.fillRect(p.w / 2 - 14, -16, 8, 10); }
    ctx.restore();
    // balls
    for (const b of S.balls) {
      b.trail.forEach((q, i) => { ctx.globalAlpha = (i / b.trail.length) * .35; ctx.fillStyle = S.slowT ? '#ffd84f' : '#4ff3ff'; ctx.beginPath(); ctx.arc(q.x, q.y, b.r * (i / b.trail.length), 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1; ctx.shadowColor = '#4ff3ff'; ctx.shadowBlur = 20; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    // particles + floating text
    for (const q of S.parts) { ctx.globalAlpha = Math.max(0, q.life / q.max); ctx.fillStyle = q.color; ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); }
    ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of S.floats) { ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.color; ctx.font = `900 ${f.text.length > 10 ? 26 : 18}px system-ui`; ctx.shadowColor = f.color; ctx.shadowBlur = 10; ctx.fillText(f.text, f.x, f.y); }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    // timers
    const timers = [['wideT', 14, '#7dff8a'], ['laserT', 10, '#ff5fd2'], ['slowT', 9, '#ffd84f']].filter(([k]) => S[k] > 0);
    timers.forEach(([k, max, c], i) => { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(20, 64 + i * 8, 120, 4); ctx.fillStyle = c; ctx.fillRect(20, 64 + i * 8, 120 * S[k] / max, 4); });
    if (S.balls.some((b) => b.stuck) && running) { ctx.fillStyle = 'rgba(232,233,255,' + (.55 + Math.sin(S.t * 5) * .35) + ')'; ctx.font = '800 16px system-ui'; ctx.fillText('TAP / SPACE TO LAUNCH', W / 2, H - 130); }
    // flash
    if (S.flash) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = `rgba(255,255,255,${S.flash * .35})`; ctx.fillRect(0, 0, cw, ch); }
  }
  const idleStars = makeStars();
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(c * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

  /* ---------- HUD ---------- */
  let lastHud = '';
  function hud() {
    const key = `${S.score}|${S.level}|${S.lives}|${mult()}`;
    if (key === lastHud) return; lastHud = key;
    $('hudScore').textContent = S.score.toLocaleString('en-US'); $('hudLevel').textContent = S.level;
    $('hudLives').replaceChildren(...Array.from({ length: S.lives }, () => document.createElement('i'))); $('hudLives').setAttribute('aria-label', `${S.lives} lives`);
    const c = $('hudCombo'); if (mult() > 1) { c.hidden = false; c.textContent = `COMBO ×${mult()}`; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; } else c.hidden = true;
  }

  /* ---------- loop & flow ---------- */
  function loop(now) {
    raf = requestAnimationFrame(loop);
    let dt = Math.min(.033, (now - last) / 1000); last = now;
    if (running && !paused && S) {
      if (S.slowmoT > 0) { S.slowmoT -= dt; dt *= .3; }
      update(dt); hud();
    }
    draw();
  }
  function start() {
    newGame(); running = true; paused = false; lastHud = '';
    $('startScreen').hidden = true; $('overScreen').hidden = true; $('pauseScreen').hidden = true;
    round = window.ArcadeScores?.begin('flux', 'arcade') || null;
    $('onlineScoreStatus').textContent = '';
    hud();
  }
  function togglePause() {
    if (!running) return;
    paused = !paused; $('pauseScreen').hidden = !paused;
    $('pauseBtn').textContent = paused ? '▶' : '⏸'; $('pauseBtn').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    if (paused) $('resumeBtn').focus();
  }
  async function gameOver() {
    running = false;
    const prev = best(), score = S.score;
    if (score > prev) store('flux:best', score);
    $('overTitle').textContent = score > prev && score > 0 ? 'NEW BEST!' : 'GAME OVER';
    $('overKicker').textContent = `RUN ENDED ON LEVEL ${S.level}`;
    $('overScore').textContent = score.toLocaleString('en-US'); $('overLevel').textContent = S.level; $('overCombo').textContent = '×' + S.bestCombo;
    $('overBest').textContent = `Personal best: ${Math.max(prev, score).toLocaleString('en-US')}`;
    $('overScreen').hidden = false; $('againBtn').focus();
    if (score > 0 && round) { $('onlineScoreStatus').textContent = 'Saving to rankings…'; await window.ArcadeScores.end(round, score); }
    else if (score > 0) $('onlineScoreStatus').textContent = 'Practice round — rankings unavailable offline.';
    updateBestLine();
  }
  function updateBestLine() { const b = best(); $('bestLine').textContent = b ? `Your best: ${b.toLocaleString('en-US')}` : 'Original Febro game · scores go to the global rankings'; }

  $('playBtn').addEventListener('click', start);
  $('againBtn').addEventListener('click', start);
  $('resumeBtn').addEventListener('click', togglePause);
  $('quitBtn').addEventListener('click', () => { paused = false; $('pauseScreen').hidden = true; gameOver(); });
  $('pauseBtn').addEventListener('click', togglePause);
  $('soundBtn').addEventListener('click', () => setSound(!soundOn));
  $('fsBtn').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused) togglePause(); });
  updateBestLine();
  last = performance.now(); raf = requestAnimationFrame(loop);

  // read-only view for automated checks
  window.__flux = { state: () => S && { score: S.score, level: S.level, lives: S.lives, bricks: S.bricks.length, balls: S.balls.length, running, bestCombo: S.bestCombo, drops: S.drops.length, ballX: (S.balls.find((b) => !b.stuck && b.vy > 0) || S.balls[0] || {}).x, view: { ox, scale } } };
})();
