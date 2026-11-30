import { G, H, go, burst, tween } from '../core.js';
import { C, sky, sun, clouds, hills, tree, road, excavator, fireTruck, policeCar, ambulance, dumpTruck, shadow, bigText } from '../art.js';
import { UI } from '../ui.js';
import { unlock, applySettings, sfx, speak } from '../audio.js';

const parade = [
  { draw: fireTruck, o: { lights: true, cannon: false } },
  { draw: policeCar, o: { lights: true } },
  { draw: excavator, o: { a1: -0.8, a2: 1.3, a3: 0.9, face: true } },
  { draw: ambulance, o: { lights: true } },
  { draw: dumpTruck, o: { load: 0.7 } },
];

export default {
  bg: C.sky1,
  enter() {
    this.ui = new UI();
    this.logo = { s: 0 };
    tween(this.logo, { s: 1 }, 0.9, 'outElastic');
    this.play = this.ui.add({
      x: () => G.W / 2, y: 470, r: 86, icon: 'play', color: C.green, pulse: true,
      onTap: () => {
        unlock(); applySettings();
        const el = document.documentElement;
        try {
          const req = el.requestFullscreen || el.webkitRequestFullscreen;
          if (req && !document.fullscreenElement) {
            const p = req.call(el);
            if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
          }
        } catch (_) { /* fullscreen optional */ }
        sfx('win');
        speak('Ayo ke Kota Sibuk!');
        burst(G.W / 2, 470, 30, { color: ['#FFD34D', '#fff', '#4CD38A'], type: 'star', speed: 600, g: 300 });
        go('map', {}, G.W / 2, 470);
      },
    });
  },
  update(dt) { this.ui.update(dt); },
  down(p) { this.ui.down(p); },
  draw(ctx) {
    const W = G.W;
    sky(ctx, W, H);
    sun(ctx, W - 150, 110);
    clouds(ctx, W, 14, 70);
    hills(ctx, W, 520, '#A6E37F', 50, 0.004, 1);
    hills(ctx, W, 575, C.grass, 30, 0.007, 3);
    for (let i = 0; i < 7; i++) tree(ctx, 60 + i * (W / 6.5), 590 + (i % 2) * 8, 0.62 + (i % 3) * 0.08, i);
    road(ctx, W, 612, 108, G.t * 260);
    const gap = 420, span = parade.length * gap;
    parade.forEach((v, i) => {
      const x = ((G.t * 150 + i * gap) % span) - 220;
      const ox = x * (W + 440) / span;
      ctx.save(); ctx.translate(ox, 692); ctx.scale(0.52, 0.52);
      shadow(ctx, 0, 0, 320);
      v.o.wheel = G.t * 6; v.o.bob = Math.sin(G.t * 12 + i) * 2;
      if (v.draw === excavator) v.o.a1 = -0.8 + Math.sin(G.t * 2) * 0.2;
      v.draw(ctx, v.o);
      ctx.restore();
    });
    // logo
    const s = this.logo.s;
    ctx.save(); ctx.translate(W / 2, 190); ctx.scale(s, s);
    const word = 'KOTA SIBUK', cols = [C.red, C.orange, C.yellow, C.green, C.white, C.blue, C.purple, C.pink, C.red, C.orange];
    ctx.font = '800 118px "Baloo 2", "Arial Rounded MT Bold", sans-serif';
    let total = 0; const widths = [...word].map((ch) => { const w = ctx.measureText(ch).width * 0.92 + (ch === ' ' ? 10 : 0); total += w; return w; });
    let x = -total / 2;
    [...word].forEach((ch, i) => {
      const y = Math.sin(G.t * 3 + i * 0.6) * 10;
      if (ch !== ' ') bigText(ctx, ch, x + widths[i] / 2, y, 118, cols[i]);
      x += widths[i];
    });
    bigText(ctx, 'bersama Ghaffi', 0, 104, 44, C.white);
    ctx.restore();
  },
  drawTop(ctx) {
    this.ui.draw(ctx);
  },
};
