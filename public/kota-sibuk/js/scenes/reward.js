import { G, H, go, confetti, tween, wait, persist } from '../core.js';
import { C, paint, circ, stickerStar, bigText, excavator, fireTruck, policeCar, ambulance } from '../art.js';
import { UI, caption } from '../ui.js';
import { sfx, speak } from '../audio.js';

const VEH = { build: excavator, fire: fireTruck, police: policeCar, ambulance };
const PRAISE = ['Hebat!', 'Pintar!', 'Keren!', 'Luar biasa!'];

export default {
  bg: '#FFB84D',
  enter(params) {
    this.from = params.from || 'build';
    this.ui = new UI();
    this.s = { k: 0, rot: -3, n: 0 };
    this.word = PRAISE[(G.save.stickers || 0) % PRAISE.length];
    G.save.stickers = (G.save.stickers || 0) + 1;
    G.save.done[this.from] = (G.save.done[this.from] || 0) + 1;
    persist();
    this.ready = false;
    this.run();
  },
  async run() {
    sfx('star');
    tween(this.s, { rot: 0 }, 1.0, 'outBack');
    await tween(this.s, { k: 1 }, 0.9, 'outElastic');
    sfx('win'); confetti(G.W / 2, 300, 90);
    speak(this.word + ' Kamu dapat stiker bintang!');
    await wait(0.6);
    this.ui.add({ x: () => G.W / 2, y: 610, r: 70, icon: 'check', color: C.green, pulse: true, onTap: () => go('map') });
    this.ready = true;
  },
  down(p) { this.ui.down(p); },
  update(dt) { this.ui.update(dt); },
  draw(ctx) {
    const W = G.W;
    ctx.save(); ctx.translate(W / 2, 300); ctx.rotate(G.t * 0.3);
    for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = i % 2 ? '#FFC46B' : '#FFD98F'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, -120); ctx.lineTo(W, 120); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const k = this.s.k;
    ctx.save(); ctx.translate(W / 2, 290); ctx.rotate(this.s.rot + Math.sin(G.t * 2) * 0.05); ctx.scale(k, k);
    stickerStar(ctx, 0, 0, 210);
    circ(ctx, 0, 14, 104); paint(ctx, C.white, 6);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 14, 100, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = C.sky2; ctx.fillRect(-110, -90, 220, 210);
    ctx.translate(0, 70); ctx.scale(0.5, 0.5);
    (VEH[this.from] || excavator)(ctx, { a1: -0.8, a2: 1.3, a3: 0.9, lights: true, face: true, wheel: G.t * 2 });
    ctx.restore();
    ctx.restore();
    bigText(ctx, this.word, W / 2, 80, 84, C.white);
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
  },
};
