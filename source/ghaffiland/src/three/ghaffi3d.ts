import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Ghaffi in 3D: a toddler built from soft primitives (big head, spiky black hair, brown tee,
 * white shorts, striped socks, white sneakers) with a small joint rig, plus an animator with
 * natural poses: arms relaxed by default, waves, jumps, dances, spins, thinks, runs.
 * Feet stand at y = 0, the figure is about 1.7 units tall and faces +z.
 */
export type GhaffiAction = 'idle' | 'wave' | 'jump' | 'dance' | 'spin' | 'think' | 'cheer' | 'run' | 'air';

const COLORS = {skin: 0xf0b88f, skinShade: 0xe2a27a, shirt: 0x5b3423, shorts: 0xf2f1ec, sock: 0xfafafa, stripe: 0x1e1e24, shoe: 0xf7f7f5, sole: 0xd9d9d6, hair: 0x1b1716, eye: 0x1a1412, mouth: 0x8c2f2a, cheek: 0xff8a8a, label: 0xe9dcc2};

function mat(color: number, rough = .62) { return new THREE.MeshStandardMaterial({color, roughness: rough, metalness: 0}); }

export type GhaffiRig = {
  root: THREE.Group; body: THREE.Group; hips: THREE.Group; torso: THREE.Group; head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group; foreL: THREE.Group; foreR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  eyes: THREE.Object3D[]; smile: THREE.Mesh; mouthOpen: THREE.Mesh;
};

export function buildGhaffi(): GhaffiRig {
  const M = {skin: mat(COLORS.skin, .55), shirt: mat(COLORS.shirt, .85), shorts: mat(COLORS.shorts, .8), sock: mat(COLORS.sock, .9), stripe: mat(COLORS.stripe), shoe: mat(COLORS.shoe, .5), sole: mat(COLORS.sole, .7), hair: mat(COLORS.hair, .9), eye: new THREE.MeshStandardMaterial({color: COLORS.eye, roughness: .15}), white: new THREE.MeshBasicMaterial({color: 0xffffff}), mouth: mat(COLORS.mouth, .5), label: mat(COLORS.label, .9)};
  const cheekMat = new THREE.MeshBasicMaterial({color: COLORS.cheek, transparent: true, opacity: .28, depthWrite: false});
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = .66; body.add(hips);

  // shorts
  hips.add(mesh(new THREE.CylinderGeometry(.27, .28, .16, 24), M.shorts, 0, .03, 0));
  // legs: pivot at the hip
  const leg = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * .13, 0, 0);
    g.add(mesh(new THREE.CylinderGeometry(.13, .12, .2, 18), M.shorts, 0, -.07, 0));
    g.add(mesh(new THREE.CylinderGeometry(.078, .07, .3, 16), M.skin, 0, -.3, 0));
    g.add(mesh(new THREE.CylinderGeometry(.078, .078, .12, 16), M.sock, 0, -.47, 0));
    g.add(mesh(new THREE.TorusGeometry(.079, .012, 6, 20).rotateX(Math.PI / 2), M.stripe, 0, -.43, 0));
    g.add(mesh(new THREE.TorusGeometry(.079, .012, 6, 20).rotateX(Math.PI / 2), M.stripe, 0, -.46, 0));
    const shoe = mesh(new RoundedBoxGeometry(.2, .13, .32, 3, .06), M.shoe, 0, -.585, .05); g.add(shoe);
    g.add(mesh(new RoundedBoxGeometry(.21, .04, .33, 2, .02), M.sole, 0, -.64, .05));
    g.add(mesh(new THREE.BoxGeometry(.16, .012, .1), M.stripe, 0, -.52, .12));
    hips.add(g); return g;
  };
  const legL = leg(-1), legR = leg(1);

  // torso: tee with a label
  const torso = new THREE.Group(); torso.position.y = .06; hips.add(torso);
  const tee = mesh(new THREE.CapsuleGeometry(.27, .2, 8, 24), M.shirt, 0, .26, 0); tee.scale.set(1, 1, .82); torso.add(tee);
  torso.add(mesh(new RoundedBoxGeometry(.11, .05, .02, 2, .01), M.label, -.12, .1, .215));
  torso.add(mesh(new THREE.TorusGeometry(.1, .02, 8, 24).rotateX(Math.PI / 2), M.shorts, 0, .55, 0));  // collar trim
  torso.add(mesh(new THREE.CylinderGeometry(.075, .085, .1, 16), M.skin, 0, .6, 0));                    // neck

  // arms: pivot at the shoulder, elbow joint for natural waves
  const arm = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * .325, .47, 0);
    g.add(mesh(new THREE.CylinderGeometry(.1, .095, .17, 16), M.shirt, 0, -.07, 0));    // sleeve
    g.add(mesh(new THREE.CylinderGeometry(.062, .058, .13, 14), M.skin, 0, -.2, 0));      // upper arm below the sleeve
    const fore = new THREE.Group(); fore.position.y = -.26; g.add(fore);
    fore.add(mesh(new THREE.CapsuleGeometry(.055, .14, 6, 14), M.skin, 0, -.09, 0));
    const hand = mesh(new THREE.SphereGeometry(.078, 18, 14), M.skin, 0, -.22, .005); hand.scale.set(.85, 1.05, .7); fore.add(hand);
    const thumb = mesh(new THREE.CapsuleGeometry(.022, .04, 4, 8), M.skin, side * -.05, -.2, .035); thumb.rotation.z = side * .7; fore.add(thumb);
    torso.add(g); return {g, fore};
  };
  const aL = arm(-1), aR = arm(1);

  // head
  const head = new THREE.Group(); head.position.y = .64; torso.add(head);
  const skull = mesh(new THREE.SphereGeometry(.44, 40, 32), M.skin, 0, .38, 0); skull.scale.set(1, .97, .95); head.add(skull);
  const jaw = mesh(new THREE.SphereGeometry(.36, 32, 24), M.skin, 0, .26, .06); jaw.scale.set(1.02, .8, .9); head.add(jaw);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(.1, 16, 12), M.skin, s * .43, .36, -.02); ear.scale.set(.45, 1, .8); head.add(ear);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(.075, 20), cheekMat); cheek.position.set(s * .25, .25, .385); cheek.rotation.y = s * .55; head.add(cheek);
    const brow = mesh(new THREE.CapsuleGeometry(.017, .08, 4, 8), M.hair, s * .155, .55, .38); brow.rotation.z = Math.PI / 2 - s * .12; brow.rotation.y = s * .3; head.add(brow);
  }
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .155, .4, .375); e.rotation.y = s * .32;
    const ball = mesh(new THREE.SphereGeometry(.068, 20, 16), M.eye); ball.scale.set(1, 1.12, .55); e.add(ball);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), M.white); glint.position.set(.022, .03, .035); e.add(glint);
    head.add(e); eyes.push(e);
  }
  const nose = mesh(new THREE.SphereGeometry(.055, 16, 12), M.skin, 0, .3, .42); nose.scale.set(1.15, .85, .8); head.add(nose);
  const smile = mesh(new THREE.TorusGeometry(.095, .011, 8, 28, Math.PI * .9), new THREE.MeshStandardMaterial({color: 0x4a1a16, roughness: .6}), 0, .225, .4); smile.rotation.z = Math.PI + Math.PI * .05; smile.rotation.x = -.2; head.add(smile);
  const mouthOpen = mesh(new THREE.SphereGeometry(.075, 20, 14), new THREE.MeshStandardMaterial({color: 0x3a1210, roughness: .7}), 0, .19, .385); mouthOpen.scale.set(1.25, .62, .4); mouthOpen.visible = false; head.add(mouthOpen);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(.09, .022, .02), M.white); teeth.position.set(0, .04, .035); mouthOpen.add(teeth);

  // hair: short fade cap + spiky top
  const cap = mesh(new THREE.SphereGeometry(.452, 40, 24, 0, Math.PI * 2, 0, Math.PI * .42), M.hair, 0, .39, -.015); cap.rotation.x = -.32; head.add(cap);
  const fade = mesh(new THREE.SphereGeometry(.447, 40, 24, 0, Math.PI * 2, 0, Math.PI * .56), new THREE.MeshStandardMaterial({color: 0x3a302c, roughness: .95, transparent: true, opacity: .35}), 0, .38, -.05); fade.rotation.x = -.85; head.add(fade);
  const spikes = 20;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2, r = .12 + (i % 3) * .07;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * .9 - .02;
    const sp = mesh(new THREE.ConeGeometry(.06, .12 + (i % 4) * .025, 7), M.hair, x, .78 + (.2 - r) * .25, z);
    sp.rotation.x = -.55 + z * 1.4; sp.rotation.z = -x * 1.5; head.add(sp);
  }

  // resting pose: arms relaxed, slightly away from the body
  aL.g.rotation.z = -.16; aR.g.rotation.z = .16; aL.fore.rotation.x = -.12; aR.fore.rotation.x = -.12;
  return {root, body, hips, torso, head, armL: aL.g, armR: aR.g, foreL: aL.fore, foreR: aR.fore, legL, legR, eyes, smile, mouthOpen};
}

const DUR: Partial<Record<GhaffiAction, number>> = {wave: 2.2, jump: .9, dance: 2.2, spin: 1, think: 1.6, cheer: 1.8};
const ease = (t: number) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Drives the rig: idle life (breath, blink, look) and one-shot or looping actions. */
export class GhaffiAnimator {
  rig: GhaffiRig; t = 0; action: GhaffiAction = 'idle'; at = 0; talking = false; look = new THREE.Vector2(); jumpHeight = .45;
  private blinkAt = 2; private blinkEnd = 0; private mouthFlip = 0; private loop = false;
  constructor(rig: GhaffiRig) { this.rig = rig; }
  play(a: GhaffiAction, loop = false) { this.action = a; this.at = this.t; this.loop = loop; }
  get busy() { return this.action !== 'idle' && !this.loop; }
  update(dt: number) {
    if (!(dt > 0)) dt = 0;
    const R = this.rig; this.t += dt; const t = this.t; const k = this.t - this.at;
    const d = DUR[this.action];
    if (d && !this.loop && k > d) { this.action = 'idle'; this.at = t; }
    const p = d ? Math.min(1, k / d) : 0;
    // defaults (idle): breathing, a little sway, relaxed arms swinging softly
    let bodyY = 0, sx = 1, sy = 1 + Math.sin(t * 2.2) * .012, rootRotY = 0, hipsRotZ = Math.sin(t * .9) * .02;
    let aLz = .16 + Math.sin(t * 1.3) * .03, aRz = -.16 - Math.sin(t * 1.3 + .6) * .03, aLx = Math.sin(t * 1.1) * .04, aRx = -Math.sin(t * 1.1) * .04;
    let fLx = -.12, fRx = -.12, fRz = 0, fLz = 0, legLx = 0, legRx = 0, headZ = Math.sin(t * .8) * .03, headX = 0;
    let headY = 0;
    switch (this.action) {
      case 'wave': { const up = Math.min(1, k / .3) * (p > .85 ? (1 - p) / .15 : 1); aRz = lerp(aRz, -2.55, up); aRx = lerp(aRx, -.15, up); fRz = up * Math.sin(k * 11) * .45; fRx = lerp(-.12, -.25, up); headZ = .08 * up; break; }
      case 'jump': case 'cheer': {
        const cyc = this.action === 'cheer' ? (k % .9) / .9 : p;
        if (cyc < .18) { const c = cyc / .18; sy = 1 - .12 * c; sx = 1 + .07 * c; aLz = .4 * c; aRz = -.4 * c; legLx = legRx = -.2 * c; }
        else if (cyc < .78) { const c = (cyc - .18) / .6; bodyY = Math.sin(c * Math.PI) * this.jumpHeight; sy = 1.06 - .06 * c; sx = .97; aLz = 2.4; aRz = -2.4; legLx = -.35; legRx = -.15; headX = -.1; }
        else { const c = (cyc - .78) / .22; sy = .9 + .1 * c; sx = 1.06 - .06 * c; aLz = lerp(1.2, .16, c); aRz = lerp(-1.2, -.16, c); }
        break;
      }
      case 'dance': { const b = Math.abs(Math.sin(k * 6)); bodyY = b * .08; hipsRotZ = Math.sin(k * 6) * .12; aLz = 1.6 + Math.sin(k * 6) * .9; aRz = -1.6 + Math.sin(k * 6) * .9; fLx = fRx = -.6; legLx = Math.sin(k * 6) * .25; legRx = -legLx; headZ = Math.sin(k * 6) * .12; break; }
      case 'spin': { rootRotY = ease(p) * Math.PI * 2; bodyY = Math.sin(p * Math.PI) * .18; aLz = 1.1; aRz = -1.1; break; }
      case 'think': { const u = Math.min(1, k / .3) * (p > .8 ? (1 - p) / .2 : 1); headZ = .22 * u; headY = -.15 * u; aRx = -1.3 * u; aRz = lerp(aRz, .1, u); fRx = -1.9 * u; break; }
      case 'run': { const w = t * 11; legLx = Math.sin(w) * .75; legRx = -legLx; aLx = -Math.sin(w) * .7; aRx = Math.sin(w) * .7; aLz = .12; aRz = -.12; fLx = fRx = -.7; bodyY = Math.abs(Math.sin(w)) * .05; headX = .05; break; }
      case 'air': { aLz = 2.2; aRz = -2.2; legLx = -.6; legRx = .1; fLx = fRx = -.3; headX = -.08; break; }
    }
    R.body.position.y = bodyY; R.body.scale.set(sx, sy, sx); R.root.rotation.y = rootRotY; R.hips.rotation.z = hipsRotZ;
    // time-based smoothing so poses blend the same at 20 or 120 fps
    const sm = (base: number) => 1 - Math.pow(1 - base, dt * 60); const s = sm(.25);
    // aLz / -aRz are 'outward' amounts; the left arm sits at -x so outward is a negative z rotation
    R.armL.rotation.z = lerp(R.armL.rotation.z, -aLz, s); R.armR.rotation.z = lerp(R.armR.rotation.z, -aRz, s);
    R.armL.rotation.x = lerp(R.armL.rotation.x, aLx, s); R.armR.rotation.x = lerp(R.armR.rotation.x, aRx, s);
    R.foreL.rotation.x = lerp(R.foreL.rotation.x, fLx, s); R.foreR.rotation.x = lerp(R.foreR.rotation.x, fRx, s);
    R.foreR.rotation.z = lerp(R.foreR.rotation.z, fRz, sm(.5)); R.foreL.rotation.z = lerp(R.foreL.rotation.z, fLz, s);
    R.legL.rotation.x = lerp(R.legL.rotation.x, legLx, sm(.35)); R.legR.rotation.x = lerp(R.legR.rotation.x, legRx, sm(.35));
    // head follows the pointer a little, plus the action's tilt
    R.head.rotation.z = lerp(R.head.rotation.z, headZ, sm(.15));
    R.head.rotation.y = lerp(R.head.rotation.y, headY + this.look.x * .3, sm(.08));
    R.head.rotation.x = lerp(R.head.rotation.x, headX + this.look.y * .1, sm(.08));
    // blink
    if (t > this.blinkAt) { this.blinkEnd = t + .12; this.blinkAt = t + 2 + Math.random() * 3.2 + (Math.random() < .2 ? -1.7 : 0); }
    const closed = t < this.blinkEnd;
    for (const e of R.eyes) e.scale.y = lerp(e.scale.y, closed ? .1 : 1, sm(.6));
    // mouth: talking flaps, happy actions show an open smile
    const happy = this.action === 'jump' || this.action === 'cheer' || this.action === 'dance' || this.action === 'spin';
    if (this.talking) { if (t > this.mouthFlip) { this.mouthFlip = t + .09 + Math.random() * .1; R.mouthOpen.visible = !R.mouthOpen.visible; } }
    else R.mouthOpen.visible = happy;
    R.smile.visible = !R.mouthOpen.visible;
  }
}

/** Soft three-point lighting that suits both the playroom stage and the game. */
export function addStudioLights(scene: THREE.Scene, shadows = true) {
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8a6a50, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(2.5, 4, 3.5); key.castShadow = shadows;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = .5; key.shadow.camera.far = 15; key.shadow.radius = 4;
  const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -2; sc.right = 2; sc.top = 3; sc.bottom = -1;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe4ff, 1.1); rim.position.set(-3, 2.5, -2.5); scene.add(rim);
  return key;
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
