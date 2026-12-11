import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Skyhop Ghaffi: a gentle 3D side-scroller for 3–4 year olds.
 * Walk with ◀ ▶, jump with one tap. Jump ON a bee to beat it (Ghaffi bounces up); touching a bee from the side only
 * pushes Ghaffi back. Falling puts him back on the last island. Collect fruit and three big stars, reach the goal.
 * Eight levels, each a place Ghaffi loves (apple orchard, beach, bee forest, bus town, castle …).
 */

/* ---------- Ghaffi: the real illustration as flat cut-out layers ---------- */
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
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(40,24,14,.5)'); gr.addColorStop(1, 'rgba(40,24,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function ghaffiCutout() {
  const loader = new THREE.TextureLoader();
  const tex = (n: string) => { const t = loader.load(`./assets/ghaffi/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; };
  const H = 1.85, W = H * GHAFFI.w / GHAFFI.h;
  // toneMapped: false keeps the illustration's own colours
  const mat = (n: string) => new THREE.MeshBasicMaterial({map: tex(n), transparent: true, alphaTest: .04, depthWrite: false, toneMapped: false});
  const plane = new THREE.PlaneGeometry(W, H);
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const body = new THREE.Mesh(plane, mat('run-body')); body.position.y = H / 2; body.renderOrder = 3; rig.add(body);
  const fx = (GHAFFI.forePivot[0] - .5) * W, fy = H / 2 + (.5 - GHAFFI.forePivot[1]) * H;
  const fore = new THREE.Group(); fore.position.set(fx, fy, .01); rig.add(fore);
  const forePlane = new THREE.Mesh(plane, mat('fore')); forePlane.position.set(-fx, H / 2 - fy, 0); forePlane.renderOrder = 4; fore.add(forePlane);
  const px = (GHAFFI.pivot[0] - .5) * W, py = H / 2 + (.5 - GHAFFI.pivot[1]) * H;
  const arm = new THREE.Group(); arm.position.set(px, py, -.01); rig.add(arm);
  const armPlane = new THREE.Mesh(plane, mat('arm')); armPlane.position.set(-px, H / 2 - py, 0); armPlane.renderOrder = 2; arm.add(armPlane);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.9, .45), new THREE.MeshBasicMaterial({map: blobTexture(), transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .01; shadow.renderOrder = 1; root.add(shadow);
  return {root, rig, arm, fore, shadow};
}

/* ---------- shared geometry and materials (one GPU buffer each, however many fruit/trees) ---------- */
const geoCache = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g); }
  return g as T;
}
const matCache = new Map<string, THREE.Material>();
const std = (color: number, rough = .8, extra: THREE.MeshStandardMaterialParameters = {}) => {
  const key = `${color}|${rough}|${JSON.stringify(extra)}`;
  let m = matCache.get(key); if (!m) { m = new THREE.MeshStandardMaterial({color, roughness: rough, metalness: 0, ...extra}); matCache.set(key, m); }
  return m;
};
const sphere = (r: number, w = 14, h = 10) => geo(`s${r}|${w}|${h}`, () => new THREE.SphereGeometry(r, w, h));

/* ---------- levels ---------- */
export type Ground = 'meadow' | 'cloud' | 'stone' | 'sand' | 'forest' | 'city';
export type Finish = 'flag' | 'castle' | 'bus' | 'hive' | 'rainbow';
export type LevelDef = {
  id: string; name: string; emoji: string; blurb: string;
  sky: [string, string]; fog: number; sun: number; hill: number; ground: Ground; sea?: boolean;
  islands: number; gapMax: number; bees: number; beeSpeed: number; movers: number; springs: number; finish: Finish; seed: number;
};
export const LEVELS: LevelDef[] = [
  {id: 'apel', name: 'Kebun Apel', emoji: '🍎', blurb: 'Petik apel merah, kenalan sama lebah!', sky: ['#5ab8ff', '#d9f3ff'], fog: 0xcfeeff, sun: 0xfff2c2, hill: 0x7fcf6a, ground: 'meadow', islands: 12, gapMax: 1.05, bees: .25, beeSpeed: .7, movers: 0, springs: .2, finish: 'flag', seed: 11},
  {id: 'bunga', name: 'Padang Bunga', emoji: '🌼', blurb: 'Lompat di jamur loncat yang memantul!', sky: ['#62c1ff', '#e8fbff'], fog: 0xdaf3ff, sun: 0xfff2c2, hill: 0x8fd96f, ground: 'meadow', islands: 14, gapMax: 1.2, bees: .3, beeSpeed: .8, movers: 0, springs: .35, finish: 'flag', seed: 23},
  {id: 'pantai', name: 'Pantai Ceria', emoji: '🏖️', blurb: 'Naik rakit yang bergerak di atas laut.', sky: ['#4fc3ff', '#fff3d6'], fog: 0xfff1d8, sun: 0xfff6d8, hill: 0x6fcf9a, ground: 'sand', sea: true, islands: 15, gapMax: 1.3, bees: .3, beeSpeed: .9, movers: .3, springs: .15, finish: 'flag', seed: 37},
  {id: 'awan', name: 'Negeri Awan', emoji: '☁️', blurb: 'Melompat di atas awan empuk.', sky: ['#7ac7ff', '#fff4fb'], fog: 0xf0f6ff, sun: 0xffffff, hill: 0xbfe2ff, ground: 'cloud', islands: 16, gapMax: 1.35, bees: .35, beeSpeed: 1, movers: .25, springs: .25, finish: 'rainbow', seed: 41},
  {id: 'hutan', name: 'Hutan Lebah', emoji: '🐝', blurb: 'Banyak lebah! Injak mereka dari atas.', sky: ['#62b06a', '#e6f7c8'], fog: 0xdcefc0, sun: 0xfff0b0, hill: 0x3f8f4a, ground: 'forest', islands: 16, gapMax: 1.35, bees: .7, beeSpeed: 1.1, movers: .15, springs: .2, finish: 'hive', seed: 53},
  {id: 'pelangi', name: 'Jembatan Pelangi', emoji: '🌈', blurb: 'Pijakan naik turun seperti lift.', sky: ['#b28cff', '#ffe6f6'], fog: 0xf6e6ff, sun: 0xffffff, hill: 0xd6b8ff, ground: 'cloud', islands: 17, gapMax: 1.4, bees: .4, beeSpeed: 1.1, movers: .4, springs: .25, finish: 'rainbow', seed: 67},
  {id: 'kota', name: 'Kota Bis', emoji: '🚌', blurb: 'Kejar bis kuning di ujung kota!', sky: ['#5ab8ff', '#ffe9c9'], fog: 0xf3e6d6, sun: 0xfff2c2, hill: 0x9fb4c8, ground: 'city', islands: 18, gapMax: 1.45, bees: .45, beeSpeed: 1.2, movers: .35, springs: .2, finish: 'bus', seed: 79},
  {id: 'istana', name: 'Istana Senja', emoji: '🏰', blurb: 'Petualangan terakhir menuju istana.', sky: ['#4b3b8f', '#ffb37a'], fog: 0xf4b48a, sun: 0xffc48a, hill: 0x8a6aa8, ground: 'stone', islands: 20, gapMax: 1.5, bees: .5, beeSpeed: 1.3, movers: .35, springs: .2, finish: 'castle', seed: 97},
];

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const levelRng = (level: LevelDef) => rng(1234 + level.seed * 977);

/** Jump physics shared by the game and the level generator, so every gap is reachable. */
export const PHYS = {G: 17, JUMP: 7.4, SPEED: 2.7, COYOTE: .14, BUFFER: .2, SPRING: 10.8, STOMP: 6.6};
export type Mover = {axis: 'x' | 'y'; amp: number; speed: number; phase: number};
export type Platform = {x: number; w: number; top: number; move?: Mover; spring?: number};
export const MOVER_AMP = {x: .55, y: .45};

/**
 * Island layout. Gaps are 0.8–gapMax (a jump clears ~2.5 across and 1.6 up), climbs at most 0.5.
 * Next to a moving island the gaps and climbs are kept small enough that its worst position is still reachable.
 */
export function levelLayout(level: LevelDef, r: () => number): Platform[] {
  const out: Platform[] = []; const n = level.islands;
  let right = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const edge = i === 0 || i === n - 1;
    const prevMover = out[i - 1]?.move;
    const move: Mover | undefined = !edge && i > 1 && !prevMover && r() < level.movers
      ? (r() < .5 ? {axis: 'x', amp: MOVER_AMP.x, speed: .7 + r() * .4, phase: r() * 6} : {axis: 'y', amp: MOVER_AMP.y, speed: .8 + r() * .4, phase: r() * 6}) : undefined;
    const w = i === 0 ? 5 : i === n - 1 ? 7 : move ? 2.2 + r() * .6 : 2.4 + r() * 2.2;
    let cx = 0;
    if (i > 0) {
      const near = move ?? prevMover;
      const max = near ? (near.axis === 'x' ? 1.6 - near.amp - .05 : 1.25) : level.gapMax;
      const gap = .8 + r() * Math.max(0, max - .8);
      const climbMax = near?.axis === 'y' ? .5 : .5;
      y = Math.max(-.6, Math.min(1.4, y + (r() - .5) * 2 * climbMax));
      cx = right + gap + w / 2;
    }
    const spring = !edge && !move && w > 3 && r() < level.springs ? (r() - .5) * (w - 2) : undefined;
    out.push({x: cx, w, top: y, move, spring}); right = cx + w / 2;
  }
  return out;
}

/** Fruit as 3D models, matching the 2D fruit used in counting (shared geometry and materials). */
export function fruitMesh(kind: number) {
  const g = new THREE.Group();
  const leaf = () => { const l = new THREE.Mesh(sphere(.09, 8, 6), std(0x4fb83a, .6)); l.scale.set(1.6, .35, .8); return l; };
  const stem = () => new THREE.Mesh(geo('stem', () => new THREE.CylinderGeometry(.015, .02, .14, 6)), std(0x6b4021));
  switch (kind % 5) {
    case 0: { const a = new THREE.Mesh(sphere(.24, 18, 14), std(0xd8262a, .35)); a.scale.set(1.05, .95, 1.05); g.add(a); const s = stem(); s.position.y = .25; g.add(s); const l = leaf(); l.position.set(.08, .28, 0); l.rotation.z = -.5; g.add(l); break; }
    case 1: { g.add(new THREE.Mesh(sphere(.24, 18, 14), std(0xff921f, .55))); const l = leaf(); l.position.set(.05, .24, 0); g.add(l); break; }
    case 2: { const b = new THREE.Mesh(geo('berry', () => new THREE.ConeGeometry(.2, .36, 14)), std(0xe0263a, .4)); b.rotation.x = Math.PI; g.add(b); const top = new THREE.Mesh(geo('berrytop', () => new THREE.ConeGeometry(.16, .08, 8)), std(0x4fb83a, .6)); top.position.y = .2; top.rotation.x = Math.PI; g.add(top); break; }
    case 3: { const b = new THREE.Mesh(geo('banana', () => new THREE.TorusGeometry(.24, .07, 10, 20, Math.PI * .8)), std(0xffd23f, .5)); b.rotation.z = Math.PI * 1.1; g.add(b); break; }
    default: { for (const [x, y] of [[0, .14], [-.1, .02], [.1, .02], [-.05, -.1], [.05, -.1], [0, -.2]]) { const s = new THREE.Mesh(sphere(.08, 10, 8), std(0x6d3fc4, .3)); s.position.set(x, y, 0); g.add(s); } const s = stem(); s.position.y = .25; g.add(s); }
  }
  return g;
}
function starMesh() {
  const g = geo('star', () => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .19 : .45; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) shape.lineTo(x, y); else shape.moveTo(x, y); }
    const e = new THREE.ExtrudeGeometry(shape, {depth: .14, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2}); e.center(); return e;
  });
  const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, std(0xffd23f, .25, {emissive: 0xffa800, emissiveIntensity: .35}))); return grp;
}
function tree(r: () => number, leafColor = 0x4caf50) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(geo('trunk', () => new THREE.CylinderGeometry(.09, .14, 1, 8)), std(0x7a4a2a)); trunk.position.y = .5; g.add(trunk);
  const leaf = geo('leaf', () => new THREE.IcosahedronGeometry(.5, 1));
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(leaf, std(leafColor, .9)); s.scale.setScalar(.85 + r() * .4); s.position.set((r() - .5) * .5, 1.15 + r() * .35, (r() - .5) * .4); g.add(s); }
  return g;
}
function skyTexture(top: string, bottom: string) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d')!; const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, top); grad.addColorStop(1, bottom);
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export type SkyhopResult = {fruit: number; stars: number; bees: number};
export type SkyhopEvents = {
  onFruit?: (n: number) => void; onStar?: (n: number) => void; onProgress?: (p: number) => void; onFall?: () => void;
  onStomp?: (n: number) => void; onHurt?: () => void; onSpring?: () => void; onFinish?: (r: SkyhopResult) => void;
};
type Item = {mesh: THREE.Object3D; x: number; y: number; taken: boolean; spin: number; star?: boolean};
type Bee = {mesh: THREE.Group; wings: THREE.Mesh[]; x: number; y: number; range: number; speed: number; phase: number; alive: boolean; dying: number; bx: number; by: number};
type Live = {pl: Platform; g: THREE.Group; x: number; y: number; dx: number; dy: number};

export class Skyhop {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(42, 1, .1, 200);
  private hero: THREE.Group; private rig: THREE.Group; private arm: THREE.Group; private fore: THREE.Group; private heroShadow: THREE.Mesh;
  private move = 0; private facing = 1; private look = 2.2; private mode: HeroMode = 'idle'; private squash = 0;
  private live: Live[] = []; private springs: {pl: number; x: number; mesh: THREE.Object3D; t: number}[] = [];
  private items: Item[] = []; private bees: Bee[] = []; private goal = new THREE.Group(); private bus: THREE.Group | null = null; private flagX = 0;
  private p = {x: 0, y: 0, vx: 0, vy: 0, grounded: true, on: 0, sinceGround: 0, jumpAt: -9, safe: 0, bounce: 0, hold: 0, hurt: 0};
  private fruit = 0; private stars = 0; private stomped = 0; private finished = false; private paused = true; private raf = 0; private last = 0; private t = 0; private acc = 0;
  private ro: ResizeObserver; private host: HTMLElement; private ev: SkyhopEvents; private clouds: THREE.Object3D[] = [];
  private pixelRatio: number; private slowFrames = 0; private frames = 0; private camTarget = new THREE.Vector3();
  readonly length: number; readonly level: LevelDef; readonly starCount: number;

  constructor(host: HTMLElement, level: LevelDef, ev: SkyhopEvents = {}) {
    this.host = host; this.ev = ev; this.level = level;
    const dpr = window.devicePixelRatio || 1;
    // performance: no MSAA on high-density screens (the small pixels already hide jaggies) and no real-time shadow pass
    this.renderer = new THREE.WebGLRenderer({antialias: dpr < 1.5, powerPreference: 'high-performance', preserveDrawingBuffer: import.meta.env.DEV});
    this.pixelRatio = Math.min(dpr, 1.5); this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(this.renderer.domElement);
    this.scene.background = skyTexture(level.sky[0], level.sky[1]);
    this.scene.fog = new THREE.Fog(level.fog, 16, 46);
    this.scene.add(new THREE.HemisphereLight(0xfff6e8, 0x6a8a60, 1.7));
    const sun = new THREE.DirectionalLight(level.sun, 2.3); sun.position.set(4, 9, 6); this.scene.add(sun);
    const r = levelRng(level);
    this.buildLevel(r);
    this.buildScenery(r);
    this.starCount = this.items.filter(i => i.star).length;
    const gh = ghaffiCutout(); this.hero = gh.root; this.rig = gh.rig; this.arm = gh.arm; this.fore = gh.fore; this.heroShadow = gh.shadow; this.scene.add(this.hero);
    this.length = this.flagX;
    this.p.y = this.live[0].pl.top;
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host); this.fit();
    this.camera.position.set(2.2, 2.1, 8.6); this.camera.lookAt(2.2, .8, 0);
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
  }

  /* ----- world building ----- */
  private buildLevel(r: () => number) {
    const L = this.level, kind = L.ground;
    const colors: Record<Ground, [number, number]> = {meadow: [0x5cbf4a, 0x8a5a36], forest: [0x3f9a46, 0x6b4428], sand: [0xf2d48c, 0xc99b5a], cloud: [0xffffff, 0xffffff], stone: [0x9a94a8, 0x6f6880], city: [0x8a8f99, 0xc96f4a]};
    const [topC, sideC] = colors[kind];
    const layout = levelLayout(L, r);
    const flowerPos: THREE.Vector3[] = [];
    layout.forEach((pl, i) => {
      const g = new THREE.Group(); g.position.set(pl.x, pl.top, 0);
      const w = pl.w;
      if (kind === 'cloud') {
        const puff = sphere(.5, 12, 9); const n = Math.ceil(w * 1.6);
        for (let k = 0; k < n; k++) { const s = new THREE.Mesh(puff, std(L.id === 'pelangi' ? [0xffffff, 0xffe0f4, 0xe6dcff][k % 3] : 0xffffff, .95)); s.position.set(-w / 2 + .35 + k * (w - .7) / Math.max(1, n - 1), -.32 - r() * .12, (r() - .5) * .7); s.scale.set(1, .6, 1); g.add(s); }
      } else {
        const raft = pl.move && kind === 'sand';
        const cap = new THREE.Mesh(geo(`cap${w.toFixed(1)}`, () => new RoundedBoxGeometry(w, .3, 2.2, 2, .1)), std(raft ? 0xb5814a : topC, .9)); cap.position.y = -.15; g.add(cap);
        if (!raft) {
          const depth = pl.move ? 1.0 : 3.4;
          const block = new THREE.Mesh(geo(`blk${w.toFixed(1)}|${depth}`, () => new RoundedBoxGeometry(w - .1, depth, 2.0, 1, .12)), std(sideC, .95)); block.position.y = -.3 - depth / 2; g.add(block);
        }
        if (kind === 'city') for (let k = 0; k < w - 1; k += 1.2) { const win = new THREE.Mesh(geo('win', () => new THREE.PlaneGeometry(.35, .35)), std(0xfff2b0, .5, {emissive: 0xffd76a, emissiveIntensity: .25})); win.position.set(-w / 2 + .6 + k, -.9, 1.01); g.add(win); }
        if ((kind === 'meadow' || kind === 'forest') && !pl.move) for (let k = 0; k < w * 1.5; k++) flowerPos.push(new THREE.Vector3(pl.x - w / 2 + .2 + r() * (w - .4), pl.top + .02, .5 + r() * .5));
        if ((kind === 'meadow' || kind === 'forest') && i > 0 && i < layout.length - 1 && !pl.move && r() < (kind === 'forest' ? .7 : .45)) { const t = tree(r, kind === 'forest' ? 0x2f8a3c : 0x4caf50); t.position.set((r() - .5) * (w - 1), 0, -.7); t.scale.setScalar(.8 + r() * .5); g.add(t); }
        if (kind === 'sand' && !pl.move && r() < .4) { const sh = new THREE.Mesh(geo('shell', () => new THREE.ConeGeometry(.12, .18, 8)), std(0xffb3c7, .5)); sh.position.set((r() - .5) * (w - 1), .05, .6); g.add(sh); }
      }
      if (pl.spring !== undefined) {
        const sp = new THREE.Group(); sp.position.set(pl.spring, 0, .3);
        const stem = new THREE.Mesh(geo('mstem', () => new THREE.CylinderGeometry(.13, .16, .3, 10)), std(0xfff4dc, .8)); stem.position.y = .15; sp.add(stem);
        const capM = new THREE.Mesh(geo('mcap', () => new THREE.SphereGeometry(.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)), std(0xff4d5a, .6)); capM.position.y = .28; capM.scale.y = .7; sp.add(capM);
        for (const [dx, dz] of [[-.18, .25], [.15, .3], [0, .38]]) { const d = new THREE.Mesh(sphere(.06, 8, 6), std(0xffffff, .7)); d.position.set(dx, .42, dz); sp.add(d); }
        g.add(sp); this.springs.push({pl: i, x: pl.spring, mesh: sp, t: 0});
      }
      this.scene.add(g);
      this.live.push({pl, g, x: pl.x, y: pl.top, dx: 0, dy: 0});
      // fruit over the island, an arc of fruit over most gaps, a tall column above mushroom springs
      if (i > 0 && i < layout.length - 1) for (let k = 0; k < 2; k++) this.addFruit(pl.x - w / 4 + k * w / 2, pl.top + .7, r);
      if (i > 0) { const prev = layout[i - 1]; const gx = (prev.x + prev.w / 2 + pl.x - w / 2) / 2; if (r() < .75) this.addFruit(gx, Math.max(prev.top, pl.top) + 1.55, r); }
      if (pl.spring !== undefined) for (let k = 0; k < 3; k++) this.addFruit(pl.x + pl.spring, pl.top + 2.2 + k * .75, r);
      if (i > 1 && i < layout.length - 1 && !pl.move && r() < L.bees) this.addBee(pl, r);
    });
    if (flowerPos.length) {
      const inst = new THREE.InstancedMesh(sphere(.05, 6, 5), new THREE.MeshStandardMaterial({roughness: .6}), flowerPos.length);
      const m = new THREE.Matrix4(), c = new THREE.Color(), cols = [0xffe14d, 0xff7aa8, 0xffffff];
      flowerPos.forEach((p, k) => { m.makeTranslation(p.x, p.y, p.z); inst.setMatrixAt(k, m); inst.setColorAt(k, c.setHex(cols[k % 3])); });
      this.scene.add(inst);
    }
    // three big stars: early, middle and late; high above a gap, or above a mushroom spring when one is near
    [.25, .55, .85].map(f => Math.floor(f * (layout.length - 1))).forEach((i, k) => {
      const pl = layout[i]; const s = layout.findIndex((q, j) => j >= i && q.spring !== undefined);
      if (k > 0 && s >= 0 && s - i < 3) { const q = layout[s]; this.addStar(q.x + q.spring!, q.top + 4.3); }
      else this.addStar(pl.x + pl.w / 2 + .5, pl.top + 2.25);
    });
    const end = layout[layout.length - 1];
    this.flagX = end.x + end.w / 2 - 2.6;
    this.buildGoal(end);
  }
  private buildGoal(end: Platform) {
    const g = this.goal; g.position.set(this.flagX, end.top, 0); const f = this.level.finish;
    const pole = new THREE.Mesh(geo('pole', () => new THREE.CylinderGeometry(.05, .05, 2.6, 8)), std(0xe8e4dc, .4)); pole.position.y = 1.3; g.add(pole);
    const cloth = new THREE.Mesh(geo('cloth', () => new THREE.PlaneGeometry(1, .6, 4, 2)), std(0xff4d4d, .7, {side: THREE.DoubleSide})); cloth.position.set(.52, 2.25, 0); cloth.name = 'cloth'; g.add(cloth);
    this.scene.add(g);
    const extra = new THREE.Group(); extra.position.set(this.flagX + 2.2, end.top, -1.6); this.scene.add(extra);
    if (f === 'castle') {
      const wall = std(0xd8cfe6, .9), roof = std(0x7a4fd1, .6);
      const keep = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 1.6), wall); keep.position.y = 1.3; extra.add(keep);
      for (const tx of [-1.7, 1.7]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.5, .55, 3.6, 12), wall); t.position.set(tx, 1.8, 0); extra.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(.65, 1.1, 12), roof); c.position.set(tx, 4.15, 0); extra.add(c); }
      const door = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.2, .1), std(0x6b4021)); door.position.set(0, .6, .81); extra.add(door);
    } else if (f === 'bus') {
      extra.position.z = -1.2;
      const body = new THREE.Mesh(new RoundedBoxGeometry(3.6, 1.5, 1.4, 2, .25), std(0xffc93c, .5)); body.position.y = 1.05; extra.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.62, .18, 1.42), std(0xff8a3d, .6)); stripe.position.y = .72; extra.add(stripe);
      for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(.6, .45, .05), std(0xbfe9ff, .2)); w.position.set(-1.25 + k * .8, 1.35, .72); extra.add(w); }
      for (const x of [-1.1, 1.1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .25, 16), std(0x2b2b33, .7)); wh.rotation.x = Math.PI / 2; wh.position.set(x, .32, .6); wh.name = 'wheel'; extra.add(wh); }
      this.bus = extra;
    } else if (f === 'hive') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.25, .35, 3, 10), std(0x7a4a2a)); trunk.position.y = 1.5; extra.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), std(0x2f8a3c, .9)); crown.position.y = 3.4; extra.add(crown);
      for (let k = 0; k < 4; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.42 - Math.abs(k - 1.5) * .07, .12, 8, 16), std(0xf2b233, .5)); ring.rotation.x = Math.PI / 2; ring.position.set(.6, 2.3 - k * .2, .4); extra.add(ring); }
    } else if (f === 'rainbow') {
      [0xff5c5c, 0xffa33c, 0xffe14d, 0x5cd65c, 0x4da6ff, 0x9a6bff].forEach((c, k) => { const arc = new THREE.Mesh(new THREE.TorusGeometry(2.6 - k * .18, .09, 8, 40, Math.PI), std(c, .5, {emissive: c, emissiveIntensity: .2})); arc.position.y = .1; extra.add(arc); });
    }
  }
  private addFruit(x: number, y: number, r: () => number) {
    const m = fruitMesh(Math.floor(r() * 5)); m.position.set(x, y, 0); this.scene.add(m);
    this.items.push({mesh: m, x, y, taken: false, spin: r() * 6});
  }
  private addStar(x: number, y: number) {
    const m = starMesh(); m.position.set(x, y, 0); this.scene.add(m);
    this.items.push({mesh: m, x, y, taken: false, spin: 0, star: true});
  }
  /** A cartoon bee: round, striped, with cross eyebrows so children read it as the baddie. */
  private addBee(pl: Platform, r: () => number) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(sphere(.26, 14, 10), std(0xffcf2e, .5)); body.scale.set(1.3, 1, 1); g.add(body);
    for (const sx of [-.1, .1]) { const st = new THREE.Mesh(geo('stripe', () => new THREE.TorusGeometry(.245, .045, 6, 16)), std(0x2b1a12, .6)); st.rotation.y = Math.PI / 2; st.position.x = sx; g.add(st); }
    const sting = new THREE.Mesh(geo('sting', () => new THREE.ConeGeometry(.06, .18, 6)), std(0x2b1a12, .5)); sting.rotation.z = Math.PI / 2; sting.position.x = -.4; g.add(sting);
    for (const z of [-.11, .11]) {
      const eye = new THREE.Mesh(sphere(.06, 8, 6), std(0xffffff, .3)); eye.position.set(.27, .08, z); g.add(eye);
      const pupil = new THREE.Mesh(sphere(.032, 6, 5), std(0x111111, .2)); pupil.position.set(.32, .08, z); g.add(pupil);
      const brow = new THREE.Mesh(geo('brow', () => new THREE.BoxGeometry(.03, .025, .12)), std(0x2b1a12, .5)); brow.position.set(.3, .17, z); brow.rotation.x = z > 0 ? -.5 : .5; g.add(brow);
    }
    const wingMat = std(0xffffff, .2, {transparent: true, opacity: .75, side: THREE.DoubleSide});
    const wings: THREE.Mesh[] = [];
    for (const z of [-1, 1]) { const w = new THREE.Mesh(geo('wing', () => new THREE.CircleGeometry(.2, 12)), wingMat); w.position.set(0, .26, z * .12); w.rotation.x = -Math.PI / 2 + z * .4; g.add(w); wings.push(w); }
    const x = pl.x + (r() - .5) * Math.max(0, pl.w - 1.6), y = pl.top + .55 + r() * .25;
    g.position.set(x, y, 0); this.scene.add(g);
    this.bees.push({mesh: g, wings, x, y, range: Math.max(.2, Math.min(1.2, pl.w / 2 - .4)), speed: this.level.beeSpeed * (.8 + r() * .4), phase: r() * 6, alive: true, dying: 0, bx: x, by: y});
  }
  private buildScenery(r: () => number) {
    const L = this.level; const end = this.flagX + 24;
    if (L.sea) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(end + 60, 40), std(0x3fa9dd, .35, {transparent: true, opacity: .92})); sea.rotation.x = -Math.PI / 2; sea.position.set(end / 2 - 10, -2.4, -8); this.scene.add(sea); }
    const hill = sphere(5, 16, 10);
    for (let x = -10; x < end; x += 7 + r() * 5) {
      const h = new THREE.Mesh(hill, std(L.hill, 1)); h.position.set(x, -4.5 + r() * 1.5, -16 - r() * 10); h.scale.set(.8 + r() * .8, .55 + r() * .4, 1); this.scene.add(h);
    }
    if (L.ground === 'city') for (let x = -6; x < end; x += 3 + r() * 2) {
      const h = 2 + r() * 4; const b = new THREE.Mesh(geo('bld', () => new THREE.BoxGeometry(1, 1, 1)), std([0xffb38a, 0x9ad0ff, 0xffe08a, 0xc4b0ff][Math.floor(r() * 4)], .9)); b.scale.set(1.6 + r(), h, 1.2); b.position.set(x, -2 + h / 2, -9 - r() * 3); this.scene.add(b);
    }
    const puff = sphere(.8, 10, 8); const cloudMat = std(0xffffff, 1, {transparent: true, opacity: .95});
    for (let x = -8; x < end; x += 7 + r() * 6) {
      const g = new THREE.Group();
      for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(puff, cloudMat); s.scale.setScalar(.85 + r() * .7); s.position.set(k * .85 - 1.3, r() * .4, r() * .4); g.add(s); }
      g.position.set(x, 5 + r() * 3, -12 - r() * 8); g.scale.setScalar(.8 + r() * .6); this.scene.add(g); this.clouds.push(g);
    }
    const sunBall = new THREE.Mesh(sphere(2.2, 20, 14), new THREE.MeshBasicMaterial({color: L.id === 'istana' ? 0xffb26b : 0xfff1a8, fog: false}));
    sunBall.position.set(12, 13, -40); this.scene.add(sunBall);
  }

  private fit() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 58 : 42; this.camera.updateProjectionMatrix();
  }
  start() { this.paused = false; this.mode = 'idle'; }
  /** -1 back, 0 stand, 1 forward. */
  setMove(dir: number) { this.move = Math.max(-1, Math.min(1, dir)); if (this.paused && !this.finished) this.start(); }
  pause(v = true) { this.paused = v; if (!v) this.last = performance.now(); }
  jump() { this.p.jumpAt = this.t; if (this.paused && !this.finished) this.start(); }
  progress() { return Math.max(0, Math.min(1, this.p.x / this.flagX)); }
  /** for automated play-tests */
  debug() { return {x: this.p.x, y: this.p.y, grounded: this.p.grounded, bees: this.bees.filter(b => b.alive).length, ratio: this.pixelRatio, calls: this.renderer.info.render.calls, tris: this.renderer.info.render.triangles}; }

  /* ----- loop: fixed 120 Hz physics (a slow frame never slows the game down), adaptive resolution for slow tablets ----- */
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.last) / 1000; this.last = now;
    if (document.hidden) return;
    const dt = Math.max(0, Math.min(.1, raw));
    this.adapt(raw);
    if (!this.paused && !this.finished) {
      this.acc += dt; const h = 1 / 120; let n = 0;
      while (this.acc >= h && n < 12) { this.t += h; this.step(h); this.acc -= h; n++; }
      if (n === 12) this.acc = 0;
    } else { this.t += dt; this.updatePlatforms(); }
    this.decor(dt);
    this.animateHero(dt);
    const p = this.p;
    this.hero.position.set(p.x, p.y, 0);
    this.rig.visible = p.hurt <= 0 || Math.floor(this.t * 14) % 2 === 0;
    this.look = THREE.MathUtils.lerp(this.look, this.facing * 2.2, 1 - Math.pow(.15, dt));
    this.camTarget.set(p.x + this.look, Math.max(1.4, p.y * .6 + 2.1), 8.6);
    this.camera.position.lerp(this.camTarget, 1 - Math.pow(.02, dt));
    this.camera.lookAt(this.camera.position.x, this.camera.position.y - 1.3, 0);
    this.renderer.render(this.scene, this.camera);
  };
  /** Lower the render resolution when frames take too long (cheap tablets, TVs), never below 0.75. */
  private adapt(raw: number) {
    if (raw <= 0 || raw > .5) return;
    this.frames++; if (raw > 1 / 40) this.slowFrames++;
    if (this.frames >= 90) {
      if (this.slowFrames > 45 && this.pixelRatio > .75) { this.pixelRatio = Math.max(.75, this.pixelRatio - .25); this.renderer.setPixelRatio(this.pixelRatio); this.fit(); }
      this.frames = 0; this.slowFrames = 0;
    }
  }
  private updatePlatforms() {
    for (const l of this.live) {
      const m = l.pl.move; if (!m) continue;
      const off = Math.sin(this.t * m.speed + m.phase) * m.amp;
      const nx = m.axis === 'x' ? l.pl.x + off : l.pl.x, ny = m.axis === 'y' ? l.pl.top + off : l.pl.top;
      l.dx = nx - l.x; l.dy = ny - l.y; l.x = nx; l.y = ny; l.g.position.set(nx, ny, 0);
    }
  }
  private step(dt: number) {
    const p = this.p, {G, JUMP, SPEED} = PHYS;
    this.updatePlatforms();
    if (p.grounded) { const l = this.live[p.on]; if (l) { p.x += l.dx; p.y = l.y; } }  // ride a moving island
    p.hold = Math.max(0, p.hold - dt); p.bounce = Math.max(0, p.bounce - dt); p.hurt = Math.max(0, p.hurt - dt);
    p.vx = p.hold > 0 ? 0 : p.bounce > 0 ? -3 * this.facing : this.move * SPEED;
    if (this.move !== 0 && p.bounce <= 0) this.facing = this.move;
    if (p.x < -2) p.x = -2;
    const canJump = p.grounded || p.sinceGround < PHYS.COYOTE;
    if (canJump && this.t - p.jumpAt < PHYS.BUFFER && p.hold <= 0) { p.vy = JUMP; p.grounded = false; p.sinceGround = 1; p.jumpAt = -9; this.mode = 'air'; }
    const prevY = p.y;
    if (!p.grounded) { p.vy -= G * dt; p.y += p.vy * dt; p.sinceGround += dt; }
    p.x += p.vx * dt;
    let landed = -1;
    if (!p.grounded && p.vy <= 0) for (let i = 0; i < this.live.length; i++) {
      const l = this.live[i];
      if (Math.abs(p.x - l.x) <= l.pl.w / 2 + .15 && prevY >= l.y - .08 - Math.max(0, l.dy) && p.y <= l.y) { p.y = l.y; p.vy = 0; landed = i; break; }
    }
    if (landed >= 0) {
      this.squash = 1; p.grounded = true; p.sinceGround = 0; p.on = landed; p.safe = landed;
      for (const s of this.springs) if (s.pl === landed && Math.abs(p.x - (this.live[landed].x + s.x)) < .5) { p.vy = PHYS.SPRING; p.grounded = false; p.sinceGround = 1; s.t = 1; this.mode = 'air'; this.ev.onSpring?.(); }
    } else if (p.grounded) {
      const l = this.live[p.on];
      if (!l || Math.abs(p.x - l.x) > l.pl.w / 2 + .15) { p.grounded = false; p.vy = 0; }
    }
    if (p.grounded) this.mode = this.move !== 0 ? 'run' : 'idle';
    else if (p.vy < -1 || this.mode !== 'cheer') this.mode = 'air';
    // fell: gently back on the last island, no lives lost
    if (p.y < -5) { const l = this.live[p.safe]; p.x = l.x - l.pl.w / 4; p.y = l.y + .02; p.vy = 0; p.hold = .8; p.grounded = true; p.on = p.safe; this.mode = 'idle'; this.ev.onFall?.(); }
    for (const it of this.items) {
      if (it.taken) continue;
      if (Math.abs(it.x - p.x) < (it.star ? .7 : .55) && Math.abs(it.y - (p.y + .9)) < (it.star ? 1.05 : .95)) {
        it.taken = true;
        if (it.star) { this.stars++; this.ev.onStar?.(this.stars); } else { this.fruit++; this.ev.onFruit?.(this.fruit); }
      }
    }
    // bees: landing on top beats them; touching them from the side only pushes Ghaffi back
    for (const b of this.bees) {
      if (!b.alive) continue;
      const dx = Math.abs(b.bx - p.x);
      if (dx < .62 && p.vy < 0 && p.y >= b.by - .15 && p.y <= b.by + .55) {
        b.alive = false; b.dying = 1; this.stomped++; p.vy = PHYS.STOMP; p.grounded = false; p.sinceGround = 1; this.mode = 'air'; this.squash = .6; this.ev.onStomp?.(this.stomped);
      } else if (dx < .45 && b.by > p.y + .15 && b.by < p.y + 1.55 && p.hurt <= 0) {
        this.facing = b.bx > p.x ? 1 : -1; p.bounce = .3; p.hurt = 1.2; if (!p.grounded) p.vy = Math.max(p.vy, 3.5); this.ev.onHurt?.();
      }
    }
    this.ev.onProgress?.(this.progress());
    if (p.x >= this.flagX && p.grounded && p.on === this.live.length - 1) { this.finished = true; this.mode = 'cheer'; this.ev.onFinish?.({fruit: this.fruit, stars: this.stars, bees: this.stomped}); }
  }
  /** Run bob and lean, stretch in the air, squash on landing, waving arm, cheering hops. */
  private animateHero(dt: number) {
    const t = this.t, r = this.rig; this.squash = Math.max(0, this.squash - dt * 5);
    let y = 0, lean = 0, sx = 1, sy = 1 + Math.sin(t * 2.2) * .01, armRot = Math.sin(t * 1.4) * .05, foreRot = Math.sin(t * 1.4 + 1) * .04;
    if (this.mode === 'run') { const w = t * 11; y = Math.abs(Math.sin(w)) * .07; lean = -.07; armRot = Math.sin(w) * .22; foreRot = -Math.sin(w) * .45; }
    else if (this.mode === 'air') { lean = -.12; sx = .95; sy = 1.06; armRot = .3 + Math.sin(t * 22) * .18; foreRot = -.7; }
    else if (this.mode === 'cheer') { y = Math.abs(Math.sin(t * 6)) * .35; armRot = Math.sin(t * 18) * .35; foreRot = -.6 + Math.sin(t * 18) * .3; }
    sx += this.squash * .12; sy -= this.squash * .15;
    r.position.y = y; r.rotation.z = THREE.MathUtils.lerp(r.rotation.z, lean * this.facing, 1 - Math.pow(.001, dt)); r.scale.set(sx * this.facing, sy, 1);
    this.arm.rotation.z = armRot; this.fore.rotation.z = THREE.MathUtils.lerp(this.fore.rotation.z, foreRot, 1 - Math.pow(.0005, dt));
    const ground = this.live[this.p.safe]?.y ?? 0;
    const air = Math.max(0, this.hero.position.y - ground) + y;
    this.heroShadow.position.y = ground - this.hero.position.y + .01;
    this.heroShadow.scale.setScalar(Math.max(.4, 1 - air * .4));
  }
  private decor(dt: number) {
    const t = this.t;
    for (const it of this.items) {
      if (it.taken) { if (it.mesh.visible) { it.mesh.scale.multiplyScalar(Math.pow(.02, dt)); it.mesh.position.y += dt * 2.5; if (it.mesh.scale.x < .05) it.mesh.visible = false; } continue; }
      it.mesh.rotation.y = t * (it.star ? 2.4 : 1.6) + it.spin; it.mesh.position.y = it.y + Math.sin(t * 2.4 + it.spin) * .08;
    }
    for (const b of this.bees) {
      if (b.alive) {
        const s = t * b.speed + b.phase;
        b.bx = b.x + Math.sin(s) * b.range; b.by = b.y + Math.sin(s * 2.3) * .18;
        b.mesh.position.set(b.bx, b.by, 0); b.mesh.rotation.y = Math.cos(s) > 0 ? 0 : Math.PI;
        for (const w of b.wings) w.rotation.z = Math.sin(t * 40) * .6;
      } else if (b.dying > 0) {
        b.dying = Math.max(0, b.dying - dt * 1.2);
        b.mesh.scale.set(1.2, Math.max(.2, b.dying * .6), 1.2); b.mesh.rotation.z += dt * 8; b.mesh.position.y -= dt * 3;
        if (b.dying === 0) b.mesh.visible = false;
      }
    }
    for (const s of this.springs) { s.t = Math.max(0, s.t - dt * 3); s.mesh.scale.set(1 + s.t * .25, 1 - s.t * .35, 1 + s.t * .25); }
    const cloth = this.goal.getObjectByName('cloth'); if (cloth) cloth.rotation.y = Math.sin(t * 3) * .25;
    if (this.bus && this.finished) { this.bus.position.x += dt * 1.5; this.bus.children.forEach(c => { if (c.name === 'wheel') c.rotation.y -= dt * 6; }); }
    for (const c of this.clouds) c.position.x += dt * .15;
  }
  dispose() {
    cancelAnimationFrame(this.raf); this.ro.disconnect();
    const mats = new Set<THREE.Material>(), geos = new Set<THREE.BufferGeometry>();
    this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) geos.add(m.geometry); const mm = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach(x => mats.add(x)); });
    geos.forEach(g => g.dispose()); mats.forEach(m => { (m as THREE.MeshBasicMaterial).map?.dispose(); m.dispose(); });
    geoCache.clear(); matCache.clear();
    (this.scene.background as THREE.Texture | null)?.dispose?.();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
