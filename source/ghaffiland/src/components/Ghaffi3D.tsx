import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {buildGhaffi, GhaffiAnimator, addStudioLights, webglAvailable, type GhaffiAction} from '../three/ghaffi3d';
import {Ghaffi, type GhaffiMood} from './Ghaffi';

/** Tap reactions of 3D Ghaffi and what he says. Arms rest naturally; no thumbs-up pose. */
const TAPS: {action: GhaffiAction; lines: string[]}[] = [
  {action: 'jump', lines: ['Hop! Lompat tinggi!', 'Yeay, lompat!']},
  {action: 'wave', lines: ['Halo! Aku Ghaffi!', 'Hai, teman!']},
  {action: 'dance', lines: ['Ayo joget bersama!', 'Hore, menari!']},
  {action: 'spin', lines: ['Wuuush, berputar!', 'Hihi, pusing!']},
];
let hasGL: boolean | null = null;

/**
 * Renders 3D Ghaffi on a transparent canvas. `variant="hero"` shows him full body standing in the playroom;
 * `variant="guide"` frames head and shoulders for the game guide. Falls back to the 2D puppet without WebGL.
 */
export function Ghaffi3D({variant = 'hero', mood = 'idle', interactive = true, onReact, label = 'Ghaffi. Ketuk untuk bermain bersama'}: {
  variant?: 'hero' | 'guide'; mood?: GhaffiMood; interactive?: boolean; onReact?: (line: string) => void; label?: string;
}) {
  if (hasGL === null) hasGL = typeof window !== 'undefined' && webglAvailable();
  const host = useRef<HTMLDivElement>(null);
  const anim = useRef<GhaffiAnimator | null>(null);
  const next = useRef(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hasGL || !host.current) return;
    const el = host.current;
    const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = false;  // a soft blob shadow looks better here and avoids long stretched shadows
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(variant === 'hero' ? 28 : 26, 1, .1, 50);
    addStudioLights(scene, false);
    const rig = buildGhaffi(); scene.add(rig.root); rig.root.rotation.y = variant === 'hero' ? -.18 : -.1;
    // frame the real model size: full body with room for a jump (hero), head and shoulders (guide)
    const box = new THREE.Box3().setFromObject(rig.root); const H = box.max.y;
    const headY = new THREE.Vector3(); rig.head.getWorldPosition(headY);
    const half = (deg: number) => Math.tan(THREE.MathUtils.degToRad(deg / 2));
    if (variant === 'hero') { const top = H + .5, cy = top / 2 - .05, dist = (top * 1.08 / 2) / half(camera.fov); camera.position.set(0, cy + .15, dist); camera.lookAt(0, cy, 0); }
    else { const cy = headY.y + .28, dist = (1.25 / 2) / half(camera.fov); camera.position.set(0, cy + .1, dist); camera.lookAt(0, cy, 0); }
    const blobCanvas = document.createElement('canvas'); blobCanvas.width = blobCanvas.height = 128;
    const bc = blobCanvas.getContext('2d')!; const grad = bc.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(40,24,14,.45)'); grad.addColorStop(1, 'rgba(40,24,14,0)'); bc.fillStyle = grad; bc.fillRect(0, 0, 128, 128);
    const blobTex = new THREE.CanvasTexture(blobCanvas);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({map: blobTex, transparent: true, depthWrite: false}));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .005; scene.add(blob);
    const a = new GhaffiAnimator(rig); anim.current = a;
    const fit = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);
    const talk = (e: Event) => { a.talking = !!(e as CustomEvent).detail; };
    window.addEventListener('ghaffi:talk', talk);
    let raf = 0, last = performance.now(), idleWave = 4 + Math.random() * 3;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // rAF timestamps can be earlier than performance.now() taken at mount: never let dt go negative
      const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
      if (!visible || document.hidden) return;
      if (!a.busy && a.t > idleWave) { a.play('wave'); idleWave = a.t + 8 + Math.random() * 5; }
      a.update(dt);
      const lift = rig.body.position.y; blob.scale.setScalar(Math.max(.45, 1 - lift * 1.1)); (blob.material as THREE.MeshBasicMaterial).opacity = Math.max(.3, 1 - lift * 1.4);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame); setReady(true);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('ghaffi:talk', talk);
      scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mm = m.material as THREE.Material | THREE.Material[]; if (Array.isArray(mm)) mm.forEach(x => x.dispose()); else if (mm) mm.dispose(); });
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); anim.current = null;
    };
  }, [variant]);

  useEffect(() => {
    const a = anim.current; if (!a) return;
    if (mood === 'cheer') a.play('cheer'); else if (mood === 'think') a.play('think');
  }, [mood, ready]);

  if (!hasGL) return <Ghaffi mood={mood} size={variant === 'guide' ? '100%' : 'auto'} interactive={interactive} label={label}
    onReact={onReact ? r => onReact({jump: 'Hop! Lompat tinggi!', giggle: 'Hihihi, geli!', five: 'Tos! Kamu hebat!', spin: 'Wuuush, berputar!'}[r]) : undefined}/>;

  function tap() {
    const a = anim.current; if (!a || !interactive) return;
    const r = TAPS[next.current++ % TAPS.length];
    a.play(r.action);
    onReact?.(r.lines[Math.floor(Math.random() * r.lines.length)]);
  }
  function move(e: React.PointerEvent) {
    const a = anim.current; if (!a) return;
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    a.look.set(Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)), Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1)));
  }
  const Tag = interactive ? 'button' : 'div';
  return <Tag ref={host as never} className={`ghaffi3d ${variant}`} {...(interactive ? {type: 'button', onClick: tap, onPointerMove: move, onPointerLeave: () => anim.current?.look.set(0, 0), 'aria-label': label} : {role: 'img', 'aria-label': label})}/>;
}
