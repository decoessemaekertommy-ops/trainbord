// The 3D muscle map: an anatomical model in which the muscles an exercise trains light up; turn it with a finger.
// Ported from the first Trainbord app (viewer3d.js). three.js (MIT). Anatomy: BodyParts3D, (c) The Database Center for Life
// Science, CC BY-SA 2.1 JP, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. Head scan: Lee Perry-Smith (Infinite-Realities),
// CC BY 3.0. Muscle groups after Kinetic Atlas (abhitsian), MIT. Loaded only when a map is shown (about 5 MB, cached after).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { basePath } from '@/lib/supabase';

const url = (p: string) => `${basePath}/${p}`;
const draco = new DRACOLoader().setDecoderPath(url('draco/'));
const loader = new GLTFLoader().setDRACOLoader(draco);
const cache = new Map<string, Promise<GLTF>>();
function load(p: string): Promise<GLTF> {
  if (!cache.has(p)) cache.set(p, new Promise<GLTF>((res, rej) => loader.load(url(p), res, undefined, rej)).catch((e) => { cache.delete(p); throw e; }));
  return cache.get(p)!;
}
let groupsP: Promise<Record<string, string[]>> | null = null;
const groups = () => (groupsP ??= fetch(url('data3d/muscles.json')).then((r) => r.json()));

export function webglOK(): boolean {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
function cssColor(el: HTMLElement, v: string, fb: string): string {
  const d = document.createElement('span'); d.style.color = `var(${v}, ${fb})`; el.appendChild(d);
  const c = getComputedStyle(d).color; d.remove(); return c || fb;
}

/** Renderer, camera, light and turning; draws only when something changed, and not when off screen. */
function stage(el: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 3, 2.5); scene.add(key);
  const back = new THREE.DirectionalLight(0xffffff, 0.6); back.position.set(-2, 2, -2.5); scene.add(back);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.12; controls.enablePan = false;
  let dirty = true, alive = true, visible = true, raf = 0;
  const size = () => {
    const w = el.clientWidth || 300, h = el.clientHeight || 300;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; kick();
  };
  const ro = new ResizeObserver(size); ro.observe(el);
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }); io.observe(el);
  controls.addEventListener('change', () => { dirty = true; kick(); });
  function frame() {
    raf = 0; if (!alive || !visible) return;
    const busy = controls.update();
    if (dirty || busy) { renderer.render(scene, camera); dirty = false; }
    if (busy) kick();
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  size();
  return {
    renderer, scene, camera, controls, invalidate() { dirty = true; kick(); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); },
  };
}

const HEAD_FIT = { scale: 1.3, dropY: 0.02, neckCut: 0.04 };
export type Muscle3D = { dispose: () => void; front: () => void; back: () => void };

/** The model with the main muscles in the accent colour and the helping ones in a lighter shade. */
export async function muscleMap3D(el: HTMLElement, pri: string[], sec: string[]): Promise<Muscle3D> {
  const S = stage(el);
  const acc = new THREE.Color(cssColor(el, '--ember', '#e8470f'));
  const base = new THREE.Color(0xd9d5cf);
  const C = { base, tissue: new THREE.Color(0xe6e3de), pri: acc, sec: acc.clone().lerp(base, 0.55), skin: new THREE.Color(0xcfc9c1) };
  const mat = (c: THREE.Color) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  let gl: GLTF, map: Record<string, string[]>;
  try { [gl, map] = await Promise.all([load('data3d/anatomy.glb'), groups()]); } catch (e) { S.dispose(); throw e; }
  const norm = (s: string) => (s || '').toLowerCase().replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const nameTo = new Map<string, string>();
  for (const [g, ns] of Object.entries(map)) for (const n of ns) nameTo.set(norm(n), g);
  const P = new Set(pri), Sx = new Set(sec);
  const mats = { tissue: mat(C.tissue), base: mat(C.base), pri: mat(C.pri), sec: mat(C.sec) };
  const colorFor = (g: string) => (P.has(g) ? mats.pri : Sx.has(g) ? mats.sec : mats.base);

  const root = gl.scene.clone(true);
  root.rotation.x = -Math.PI / 2; root.scale.setScalar(0.001); root.updateMatrixWorld(true);
  root.traverse((o) => { if (!(o as THREE.Mesh).isMesh) return; const g = nameTo.get(norm(o.name)); (o as THREE.Mesh).material = g ? colorFor(g) : mats.tissue; });
  // the model is a dissection: hide the face muscles; a scanned head takes their place
  const full = new THREE.Box3().setFromObject(root), H = full.max.y - full.min.y, chin = full.max.y - 0.145 * H, each = new THREE.Box3();
  const facial: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    each.setFromObject(o); const span = each.max.y - each.min.y;
    if (each.min.y > chin || ((each.min.y + each.max.y) / 2 > chin && span < 0.05 * H)) { o.visible = false; facial.push(o); }
  });
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3());
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= box.min.y; root.updateMatrixWorld(true);
  S.scene.add(root);
  if (facial.length) {
    const hb = new THREE.Box3(); for (const o of facial) hb.union(each.setFromObject(o));
    load('data3d/head.glb').then((g) => {
      let src: THREE.Mesh | null = null;
      g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !src) src = o as THREE.Mesh; });
      if (!src) return;
      const cut = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const head = new THREE.Mesh((src as THREE.Mesh).geometry, new THREE.MeshStandardMaterial({ color: C.skin, roughness: 0.8, metalness: 0, clippingPlanes: [cut], side: THREE.DoubleSide }));
      head.geometry.computeBoundingBox();
      const b = head.geometry.boundingBox!, t = hb.getSize(new THREE.Vector3()), ctr = hb.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3());
      const k = (t.y * HEAD_FIT.scale) / sz.y; head.scale.setScalar(k);
      head.position.set(ctr.x - mid.x * k, hb.max.y - b.max.y * k + t.y * HEAD_FIT.dropY, ctr.z - mid.z * k);
      cut.constant = -(hb.min.y - t.y * HEAD_FIT.neckCut); S.scene.add(head); S.invalidate();
    }).catch(() => { /* without a head the map still works */ });
  }
  const h = box.max.y - box.min.y;
  S.controls.target.set(0, h * 0.52, 0); S.controls.minDistance = h * 0.6; S.controls.maxDistance = h * 4;
  const view = (z: number) => { S.camera.position.set(h * 0.14 * Math.sign(z), h * 0.58, h * 1.75 * z); S.controls.update(); S.invalidate(); };
  // show the side where the main muscles are: hamstrings, glutes, back and triceps are behind
  const behind = ['back', 'lowerback', 'glutes', 'hamstrings', 'triceps', 'traps', 'calves'];
  view(pri.length && pri.every((m) => behind.includes(m)) ? -1 : 1);
  return { dispose: S.dispose, front: () => view(1), back: () => view(-1) };
}
