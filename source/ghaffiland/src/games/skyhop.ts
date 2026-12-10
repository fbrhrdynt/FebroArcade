import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Ghaffi's real illustration (the same cut-out layers as the home screen) shown as a flat cut-out in the 3D world. */
const GHAFFI = {w: 474, h: 891, pivot: [.6798, .3118] as const, forePivot: [.1184, .5323] as const};
let glSupport: boolean | null = null;
/** Checked once per page; the probe context is released at once (browsers cap live WebGL contexts at ~16). */
export function webglAvailable() {
  if (glSupport !== null) return glSupport;
  try {
    const c = document.createElement('canvas'); const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    glSupport = !!(window.WebGLRenderingContext && gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { glSupport = false; }
  return glSupport;
}
type HeroMode = 'idle' | 'run' | 'air' | 'cheer';
function ghaffiCutout() {
  const loader = new THREE.TextureLoader();
  const tex = (n: string) => { const t = loader.load(`./assets/ghaffi/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const H = 1.85, W = H * GHAFFI.w / GHAFFI.h;
  // toneMapped: false keeps the illustration's own colours (the scene's filmic tone mapping dulled the brown tee)
  const mat = (n: string) => new THREE.MeshBasicMaterial({map: tex(n), transparent: true, alphaTest: .04, depthWrite: false, toneMapped: false});
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);            // rig pivots at the feet for squash and lean
  // running body: the thumbs-up forearm is a separate layer so both arms can swing
  const body = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat('run-body')); body.position.y = H / 2; body.renderOrder = 3; rig.add(body);
  const fx = (GHAFFI.forePivot[0] - .5) * W, fy = H / 2 + (.5 - GHAFFI.forePivot[1]) * H;
  const fore = new THREE.Group(); fore.position.set(fx, fy, .01); rig.add(fore);   // elbow pivot, in front of the shirt
  const forePlane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat('fore')); forePlane.position.set(-fx, H / 2 - fy, 0); forePlane.renderOrder = 4; fore.add(forePlane);
  const px = (GHAFFI.pivot[0] - .5) * W, py = H / 2 + (.5 - GHAFFI.pivot[1]) * H;
  const arm = new THREE.Group(); arm.position.set(px, py, -.01); rig.add(arm);      // shoulder pivot, drawn behind the body
  const armPlane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat('arm')); armPlane.position.set(-px, H / 2 - py, 0); armPlane.renderOrder = 2; arm.add(armPlane);
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(40,24,14,.5)'); gr.addColorStop(1, 'rgba(40,24,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.9, .45), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .01; shadow.renderOrder = 1; root.add(shadow);
  return {root, rig, arm, fore, shadow};
}


/**
 * Skyhop Ghaffi: a gentle 3D side-scroller for 3–4 year olds.
 * Ghaffi walks on his own; one tap = jump. Falling just puts him back on the last island,
 * bees only bounce him back. Collect fruit, reach the flag. Three worlds: meadow, clouds, sunset castle.
 */
export type SkyhopEvents = {onFruit?: (n: number) => void; onProgress?: (p: number) => void; onFall?: () => void; onBee?: () => void; onFinish?: (fruit: number) => void};
type Platform = {x: number; w: number; top: number};
type Item = {mesh: THREE.Object3D; x: number; y: number; taken: boolean; spin: number};
type Bee = {mesh: THREE.Group; x: number; y: number; phase: number; wings: THREE.Mesh[]};

export const WORLDS = [
  {name: 'Padang Rumput', sky: ['#5ab8ff', '#d9f3ff'], fog: 0xcfeeff, sun: 0xfff2c2, ground: 'meadow'},
  {name: 'Negeri Awan', sky: ['#7ac7ff', '#fff4fb'], fog: 0xf0f6ff, sun: 0xffffff, ground: 'cloud'},
  {name: 'Istana Senja', sky: ['#4b3b8f', '#ffb37a'], fog: 0xf4b48a, sun: 0xffc48a, ground: 'stone'},
] as const;

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const std = (color: number, rough = .8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: 0, ...extra});

function skyTexture(top: string, bottom: string) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d')!; const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, top); grad.addColorStop(1, bottom);
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Fruit as 3D models, matching the 2D fruit used in counting. */
export function fruitMesh(kind: number) {
  const g = new THREE.Group();
  const leaf = () => { const l = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), std(0x4fb83a, .6)); l.scale.set(1.6, .35, .8); return l; };
  const stem = () => new THREE.Mesh(new THREE.CylinderGeometry(.015, .02, .14, 6), std(0x6b4021));
  switch (kind % 5) {
    case 0: { const a = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 18), std(0xd8262a, .35)); a.scale.set(1.05, .95, 1.05); g.add(a); const s = stem(); s.position.y = .25; g.add(s); const l = leaf(); l.position.set(.08, .28, 0); l.rotation.z = -.5; g.add(l); break; }
    case 1: { g.add(new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 18), std(0xff921f, .55))); const l = leaf(); l.position.set(.05, .24, 0); g.add(l); break; }
    case 2: { const b = new THREE.Mesh(new THREE.ConeGeometry(.2, .36, 16), std(0xe0263a, .4)); b.rotation.x = Math.PI; g.add(b); const top = new THREE.Mesh(new THREE.ConeGeometry(.16, .08, 8), std(0x4fb83a, .6)); top.position.y = .2; top.rotation.x = Math.PI; g.add(top); break; }
    case 3: { const b = new THREE.Mesh(new THREE.TorusGeometry(.24, .07, 12, 24, Math.PI * .8), std(0xffd23f, .5)); b.rotation.z = Math.PI * 1.1; b.scale.set(1, 1, 1.1); g.add(b); break; }
    default: { for (const [x, y] of [[0, .14], [-.1, .02], [.1, .02], [-.05, -.1], [.05, -.1], [0, -.2]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), std(0x6d3fc4, .3)); s.position.set(x, y, 0); g.add(s); } const s = stem(); s.position.y = .25; g.add(s); }
  }
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; });
  return g;
}

function tree(r: () => number) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.09, .14, 1, 8), std(0x7a4a2a)); trunk.position.y = .5; g.add(trunk);
  const leafMat = std(0x4caf50, .9);
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.42 + r() * .2, 1), leafMat); s.position.set((r() - .5) * .5, 1.15 + r() * .35, (r() - .5) * .4); g.add(s); }
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; });
  return g;
}

/** Jump physics shared by the game and the level generator, so every gap is reachable. */
export const PHYS = {G: 17, JUMP: 7.4, SPEED: 2.5, COYOTE: .14};
/** Island layout: real gaps of 0.8–1.5 units and at most 0.5 units climb per island (a jump reaches ~2.5 across and 1.6 up). */
export function levelLayout(world: number, r: () => number): Platform[] {
  const count = 14 + world * 3, out: Platform[] = [];
  let right = 0, y = 0;
  for (let i = 0; i < count; i++) {
    const w = i === 0 ? 5 : i === count - 1 ? 6 : 2.4 + r() * 2.2;
    let cx = 0;
    if (i > 0) { const gap = .8 + r() * (.4 + world * .15); y = Math.max(-.6, Math.min(1.4, y + (r() - .5))); cx = right + gap + w / 2; }
    out.push({x: cx, w, top: y}); right = cx + w / 2;
  }
  return out;
}
export const levelRng = (world: number) => rng(1234 + world * 977);

export class Skyhop {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(42, 1, .1, 200);
  private hero: THREE.Group; private rig: THREE.Group; private arm: THREE.Group; private fore: THREE.Group; private move = 0; private facing = 1; private look = 2.2; private heroShadow: THREE.Mesh; private mode: HeroMode = 'idle'; private squash = 0;
  private sun: THREE.DirectionalLight;
  private platforms: Platform[] = []; private items: Item[] = []; private bees: Bee[] = []; private flag!: THREE.Group; private flagX = 0;
  private p = {x: 0, y: 0, vx: 0, vy: 0, grounded: true, sinceGround: 0, jumpAt: -9, safe: 0, bounce: 0, hold: 0};
  private fruit = 0; private finished = false; private paused = true; private raf = 0; private last = 0; private t = 0;
  private ro: ResizeObserver; private host: HTMLElement; private ev: SkyhopEvents; private clouds: THREE.Object3D[] = [];
  readonly length: number;

  constructor(host: HTMLElement, world: number, ev: SkyhopEvents = {}) {
    this.host = host; this.ev = ev;
    const W = WORLDS[world % WORLDS.length];
    this.renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: import.meta.env.DEV});  // dev only: reliable screenshots in automated tests
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(this.renderer.domElement);
    this.scene.background = skyTexture(W.sky[0], W.sky[1]);
    this.scene.fog = new THREE.Fog(W.fog, 18, 60);
    this.scene.add(new THREE.HemisphereLight(0xfff6e8, 0x6a8a60, 1.6));
    this.sun = new THREE.DirectionalLight(W.sun, 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera; sc.left = -8; sc.right = 8; sc.top = 6; sc.bottom = -6; sc.far = 40;
    this.scene.add(this.sun, this.sun.target);
    const r = levelRng(world);
    this.buildLevel(world, r);
    this.buildScenery(world, r);
    const gh = ghaffiCutout(); this.hero = gh.root; this.rig = gh.rig; this.arm = gh.arm; this.fore = gh.fore; this.heroShadow = gh.shadow; this.scene.add(this.hero);
    this.length = this.flagX;
    this.p.y = this.platforms[0].top; this.p.x = 0;
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host); this.fit();
    this.camera.position.set(2.2, 2.1, 8.6); this.camera.lookAt(2.2, .8, 0);  // start framed on Ghaffi, not at the origin
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
  }

  private buildLevel(world: number, r: () => number) {
    const kind = WORLDS[world].ground;
    const top = kind === 'cloud' ? std(0xffffff, .95) : kind === 'stone' ? std(0x9a94a8, .85) : std(0x5cbf4a, .9);
    const side = kind === 'stone' ? std(0x6f6880, .9) : std(0x8a5a36, .95);
    const layout = levelLayout(world, r);
    const count = layout.length;
    for (let i = 0; i < count; i++) {
      const {x: cx, w, top: y} = layout[i];
      this.platforms.push(layout[i]);
      const g = new THREE.Group(); g.position.set(cx, y, 0);
      if (kind === 'cloud') {
        for (let k = 0; k < Math.ceil(w * 2); k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.45 + r() * .25, 16, 12), top); s.position.set(-w / 2 + .35 + k * (w - .7) / Math.max(1, Math.ceil(w * 2) - 1), -.32 - r() * .15, (r() - .5) * .8); s.scale.y = .6; s.receiveShadow = true; g.add(s); }
      } else {
        const cap = new THREE.Mesh(new RoundedBoxGeometry(w, .3, 2.2, 3, .1), top); cap.position.y = -.15; cap.receiveShadow = true; g.add(cap);
        const block = new THREE.Mesh(new RoundedBoxGeometry(w - .1, 3.4, 2.0, 2, .15), side); block.position.y = -1.95; block.receiveShadow = true; g.add(block);
        if (kind === 'meadow') for (let k = 0; k < w * 2; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), std([0xffe14d, 0xff7aa8, 0xffffff][k % 3], .6)); f.position.set(-w / 2 + .2 + r() * (w - .4), .02, .5 + r() * .5); g.add(f); }
        if (kind === 'meadow' && i > 0 && i < count - 1 && r() < .45) { const t = tree(r); t.position.set((r() - .5) * (w - 1), 0, -.7); t.scale.setScalar(.8 + r() * .4); g.add(t); }
      }
      this.scene.add(g);
      // fruit over the island, and an arc of fruit over most gaps
      if (i > 0 && i < count - 1) {
        for (let k = 0; k < 2; k++) this.addFruit(cx - w / 4 + k * w / 2, y + .7, r);
      }
      if (i > 0) { const prev = this.platforms[i - 1]; const gx = (prev.x + prev.w / 2 + cx - w / 2) / 2; if (r() < .8) this.addFruit(gx, Math.max(prev.top, y) + 1.55, r); }
      if (i > 2 && i < count - 1 && r() < .35) this.addBee(cx + (r() - .5) * (w - 1), y + 1.0 + r() * .3);
    }
    const end = this.platforms[this.platforms.length - 1];
    this.flagX = end.x + end.w / 2 - 1.2;
    this.flag = new THREE.Group(); this.flag.position.set(this.flagX, end.top, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.6, 10), std(0xe8e4dc, .4)); pole.position.y = 1.3; this.flag.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1, .6, 8, 4), std(0xff4d4d, .7, {side: THREE.DoubleSide})); cloth.position.set(.52, 2.25, 0); cloth.name = 'cloth'; this.flag.add(cloth);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), std(0xffd23f, .3)); knob.position.y = 2.62; this.flag.add(knob);
    this.scene.add(this.flag);
    if (world === 2) this.castle(this.flagX + 3.2, end.top);
  }
  private castle(x: number, y: number) {
    const g = new THREE.Group(); g.position.set(x, y, -2.5);
    const wall = std(0xd8cfe6, .9), roof = std(0x7a4fd1, .6);
    const keep = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 1.6), wall); keep.position.y = 1.3; g.add(keep);
    for (const tx of [-1.7, 1.7]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.5, .55, 3.6, 16), wall); t.position.set(tx, 1.8, 0); g.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(.65, 1.1, 16), roof); c.position.set(tx, 4.15, 0); g.add(c); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.2, .1), std(0x6b4021)); door.position.set(0, .6, .81); g.add(door);
    g.traverse(o => { (o as THREE.Mesh).castShadow = true; (o as THREE.Mesh).receiveShadow = true; });
    this.scene.add(g);
  }
  private addFruit(x: number, y: number, r: () => number) {
    const m = fruitMesh(Math.floor(r() * 5)); m.position.set(x, y, 0); this.scene.add(m);
    this.items.push({mesh: m, x, y, taken: false, spin: r() * 6});
  }
  private addBee(x: number, y: number) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), std(0xffcf2e, .5)); body.scale.set(1.3, 1, 1); g.add(body);
    for (const sx of [-.08, .08]) { const st = new THREE.Mesh(new THREE.TorusGeometry(.19, .035, 8, 20), std(0x2b1a12, .6)); st.rotation.y = Math.PI / 2; st.position.x = sx; st.scale.set(1, 1, 1); g.add(st); }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), std(0x111111, .2)); eye.position.set(.22, .06, .1); g.add(eye);
    const wingMat = new THREE.MeshStandardMaterial({color: 0xffffff, transparent: true, opacity: .7, roughness: .2, side: THREE.DoubleSide});
    const wings: THREE.Mesh[] = [];
    for (const z of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(.16, 16), wingMat); w.position.set(0, .2, z * .1); w.rotation.x = -Math.PI / 2 + z * .4; g.add(w); wings.push(w); }
    g.traverse(o => { (o as THREE.Mesh).castShadow = true; });
    g.position.set(x, y, 0); this.scene.add(g);
    this.bees.push({mesh: g, x, y, phase: Math.random() * 6, wings});
  }
  private buildScenery(world: number, r: () => number) {
    const end = this.platforms[this.platforms.length - 1].x + 20;
    const hillCol = world === 2 ? 0x8a6aa8 : world === 1 ? 0xbfe2ff : 0x7fcf6a;
    for (let x = -10; x < end; x += 7 + r() * 5) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(4 + r() * 4, 20, 14), std(hillCol, 1)); h.position.set(x, -4.5 + r() * 1.5, -16 - r() * 10); h.scale.y = .7; this.scene.add(h);
    }
    const cloudMat = std(0xffffff, 1, {transparent: true, opacity: .95});
    for (let x = -8; x < end; x += 6 + r() * 6) {
      const g = new THREE.Group();
      for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.7 + r() * .6, 14, 10), cloudMat); s.position.set(k * .8 - 1.6, r() * .4, r() * .4); g.add(s); }
      g.position.set(x, 5 + r() * 3, -12 - r() * 8); g.scale.setScalar(.8 + r() * .6); this.scene.add(g); this.clouds.push(g);
    }
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshBasicMaterial({color: world === 2 ? 0xffb26b : 0xfff1a8, fog: false}));
    sunBall.position.set(12, 13, -40); sunBall.name = 'sunball'; this.scene.add(sunBall);
  }

  private fit() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    // keep about the same world width on tall phones and wide TVs
    this.camera.fov = w / h < 1 ? 58 : 42; this.camera.updateProjectionMatrix();
  }
  start() { this.paused = false; this.mode = 'idle'; }
  /** -1 back, 0 stand, 1 forward: the child walks Ghaffi with the arrow buttons. */
  setMove(dir: number) { this.move = Math.max(-1, Math.min(1, dir)); if (this.paused && !this.finished) this.start(); }
  pause(v = true) { this.paused = v; if (!v) this.last = performance.now(); }
  jump() { this.p.jumpAt = this.t; if (this.paused && !this.finished) this.start(); }
  progress() { return Math.max(0, Math.min(1, this.p.x / this.flagX)); }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.max(0, Math.min(.033, (now - this.last) / 1000)); this.last = now;
    if (document.hidden) return;
    this.t += dt;
    if (!this.paused && !this.finished) this.step(dt);
    this.decor(dt);
    this.animateHero(dt);
    const p = this.p;
    this.hero.position.set(p.x, p.y, 0);
    this.look = THREE.MathUtils.lerp(this.look, this.facing * 2.2, 1 - Math.pow(.2, dt));  // look ahead where Ghaffi walks
    const cx = p.x + this.look, cy = Math.max(1.4, p.y * .6 + 2.1);
    this.camera.position.lerp(new THREE.Vector3(cx, cy, 8.6), 1 - Math.pow(.05, dt));
    this.camera.lookAt(this.camera.position.x, this.camera.position.y - 1.3, 0);
    this.sun.position.set(p.x + 4, 9, 6); this.sun.target.position.set(p.x + 2, 0, 0);
    this.renderer.render(this.scene, this.camera);
  };

  private step(dt: number) {
    const p = this.p, {G, JUMP, SPEED} = PHYS;
    p.hold = Math.max(0, p.hold - dt); p.bounce = Math.max(0, p.bounce - dt);
    p.vx = p.hold > 0 ? 0 : p.bounce > 0 ? -2.6 * this.facing : this.move * SPEED;
    if (this.move !== 0 && p.bounce <= 0) this.facing = this.move;
    if (p.x < -2) p.x = -2;  // the meadow starts here
    const canJump = p.grounded || p.sinceGround < PHYS.COYOTE;
    if (canJump && this.t - p.jumpAt < .22 && p.hold <= 0) { p.vy = JUMP; p.grounded = false; p.sinceGround = 1; p.jumpAt = -9; this.mode = 'air'; }
    const prevY = p.y;
    p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (!p.grounded) p.sinceGround += dt;
    let landed = false;
    for (let i = 0; i < this.platforms.length; i++) {
      const pl = this.platforms[i];
      if (Math.abs(p.x - pl.x) <= pl.w / 2 + .15 && prevY >= pl.top - .05 && p.y <= pl.top && p.vy <= 0) { p.y = pl.top; p.vy = 0; landed = true; p.safe = i; break; }
    }
    if (landed && !p.grounded) this.squash = 1;
    if (landed) this.mode = this.move !== 0 ? 'run' : 'idle';
    if (landed) { p.grounded = true; p.sinceGround = 0; } else if (p.grounded) { p.grounded = false; }
    if (!landed && p.vy < -1 && this.mode !== 'air') this.mode = 'air';
    // fell: gently back on the last island, no lives lost
    if (p.y < -5) { const pl = this.platforms[p.safe]; p.x = pl.x - pl.w / 4; p.y = pl.top + .02; p.vy = 0; p.hold = .8; p.grounded = true; this.mode = 'idle'; this.ev.onFall?.(); }
    for (const it of this.items) {
      if (it.taken) continue;
      if (Math.abs(it.x - p.x) < .55 && Math.abs(it.y - (p.y + .9)) < .95) { it.taken = true; this.fruit++; this.ev.onFruit?.(this.fruit); }
    }
    for (const b of this.bees) {
      if (Math.abs(b.mesh.position.x - p.x) < .5 && Math.abs(b.mesh.position.y - (p.y + .6)) < .6 && p.bounce <= 0) { p.bounce = .35; p.vy = Math.max(p.vy, 4); this.ev.onBee?.(); }
    }
    this.ev.onProgress?.(this.progress());
    if (p.x >= this.flagX && p.grounded) { this.finished = true; this.mode = 'cheer'; this.ev.onFinish?.(this.fruit); }
  }
  /** Bring the flat illustration to life: run bob and lean, stretch in the air, squash on landing, waving arm, cheering hops. */
  private animateHero(dt: number) {
    const t = this.t, r = this.rig; this.squash = Math.max(0, this.squash - dt * 5);
    let y = 0, lean = 0, sx = 1, sy = 1 + Math.sin(t * 2.2) * .01, armRot = Math.sin(t * 1.4) * .05, foreRot = Math.sin(t * 1.4 + 1) * .04;
    if (this.mode === 'run') { const w = t * 11; y = Math.abs(Math.sin(w)) * .07; lean = -.07; armRot = Math.sin(w) * .22; foreRot = -Math.sin(w) * .45; }
    else if (this.mode === 'air') { lean = -.12; sx = .95; sy = 1.06; armRot = .3 + Math.sin(t * 22) * .18; foreRot = -.7; }
    else if (this.mode === 'cheer') { y = Math.abs(Math.sin(t * 6)) * .35; armRot = Math.sin(t * 18) * .35; foreRot = -.6 + Math.sin(t * 18) * .3; }
    sx += this.squash * .12; sy -= this.squash * .15;
    r.position.y = y; r.rotation.z = THREE.MathUtils.lerp(r.rotation.z, lean * this.facing, 1 - Math.pow(.001, dt)); r.scale.set(sx * this.facing, sy, 1);
    this.arm.rotation.z = armRot; this.fore.rotation.z = THREE.MathUtils.lerp(this.fore.rotation.z, foreRot, 1 - Math.pow(.0005, dt));
    const air = Math.max(0, this.hero.position.y - (this.platforms[this.p.safe]?.top ?? 0)) + y;
    this.heroShadow.position.y = (this.platforms[this.p.safe]?.top ?? 0) - this.hero.position.y + .01;
    this.heroShadow.scale.setScalar(Math.max(.4, 1 - air * .4));
  }
  private decor(dt: number) {
    for (const it of this.items) {
      if (it.taken) { it.mesh.scale.multiplyScalar(Math.pow(.02, dt)); it.mesh.position.y += dt * 2.5; if (it.mesh.scale.x < .05) it.mesh.visible = false; continue; }
      it.mesh.rotation.y = this.t * 1.6 + it.spin; it.mesh.position.y = it.y + Math.sin(this.t * 2.4 + it.spin) * .08;
    }
    for (const b of this.bees) { b.mesh.position.set(b.x + Math.sin(this.t * .9 + b.phase) * .8, b.y + Math.sin(this.t * 2.2 + b.phase) * .25, 0); b.mesh.rotation.y = Math.cos(this.t * .9 + b.phase) > 0 ? 0 : Math.PI; for (const w of b.wings) w.rotation.z = Math.sin(this.t * 40) * .6; }
    const cloth = this.flag.getObjectByName('cloth') as THREE.Mesh; if (cloth) cloth.rotation.y = Math.sin(this.t * 3) * .25;
    for (const c of this.clouds) c.position.x += dt * .15;
  }
  dispose() {
    cancelAnimationFrame(this.raf); this.ro.disconnect();
    this.scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mm = m.material as THREE.Material | THREE.Material[]; if (Array.isArray(mm)) mm.forEach(x => x.dispose()); else mm?.dispose(); });
    (this.scene.background as THREE.Texture | null)?.dispose?.();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
