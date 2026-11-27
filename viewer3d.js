/* Trainbord 3D: spierkaart en oefenanimaties.
   three.js (MIT). Anatomiemodel: BodyParts3D / Z-Anatomy (CC BY-SA), hoofdscan: Lee Perry-Smith (CC BY 3.0),
   spiergroepen afgeleid van Kinetic Atlas (MIT). Oefenanimaties: Kimorel (CC0). Zie licenties.html. */
import * as THREE from 'three';
import { OrbitControls } from './vendor/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from './vendor/three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from './vendor/three/addons/environments/RoomEnvironment.js';

const draco = new DRACOLoader().setDecoderPath('./vendor/three/draco/');
const loader = new GLTFLoader().setDRACOLoader(draco);
const cache = new Map();
function load(url) { if (!cache.has(url)) cache.set(url, new Promise((res, rej) => loader.load(url, res, undefined, rej)).catch(e => { cache.delete(url); throw e; })); return cache.get(url); }
let groupsP = null;
const groups = () => groupsP || (groupsP = fetch('./data3d/muscles.json').then(r => r.json()));

export function webglOK() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }

function css(el, v, fb) { const d = document.createElement('span'); d.style.color = `var(${v}, ${fb})`; el.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c || fb; }
function dark(el) { const c = new THREE.Color(css(el, '--card', '#ffffff')); return (c.r + c.g + c.b) / 3 < 0.5; }

/* gedeeld: renderer, camera, licht, besturing, tekenen alleen als nodig */
function stage(el, { loop = false } = {}) {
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
  let dirty = true, alive = true, visible = true, raf = 0, last = performance.now();
  const ticks = [];
  const size = () => { const w = el.clientWidth || 300, h = el.clientHeight || 300; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; };
  const ro = new ResizeObserver(size); ro.observe(el); size();
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { last = performance.now(); kick(); } }); io.observe(el);
  controls.addEventListener('change', () => { dirty = true; kick(); });
  function frame(now) {
    raf = 0; if (!alive || !visible) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    let busy = controls.update();
    for (const t of ticks) busy = t(dt) || busy;
    if (dirty || busy) { renderer.render(scene, camera); dirty = false; }
    if (busy || loop) kick();
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  return { renderer, scene, camera, controls, ticks, invalidate() { dirty = true; kick(); }, kick,
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); } };
}

/* ---------- spierkaart ---------- */
const HEAD_FIT = { scale: 1.30, dropY: 0.02, neckCut: 0.04 };
export async function muscleMap(el, { pri = [], sec = [], weights = null } = {}) {
  const S = stage(el);
  const dk = dark(el), acc = new THREE.Color(css(el, '--acc', '#e8470f'));
  const C = { base: new THREE.Color(dk ? 0x55524e : 0xd9d5cf), tissue: new THREE.Color(dk ? 0x403d3a : 0xe6e3de), pri: acc, sec: acc.clone().lerp(new THREE.Color(dk ? 0x55524e : 0xd9d5cf), 0.55), skin: new THREE.Color(dk ? 0x6a6560 : 0xcfc9c1) };
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const [gl, map] = await Promise.all([load('./data3d/anatomy.glb'), groups()]);
  const norm = s => (s || '').toLowerCase().replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const nameTo = new Map(); for (const [g, ns] of Object.entries(map)) for (const n of ns) nameTo.set(norm(n), g);
  const P = new Set(pri), Sx = new Set(sec);
  const mats = { tissue: mat(C.tissue), base: mat(C.base), pri: mat(C.pri), sec: mat(C.sec) };
  const wm = new Map();
  const colorFor = g => {
    if (weights) { const w = weights[g] || 0; if (w <= 0) return mats.base; if (!wm.has(g)) wm.set(g, mat(C.base.clone().lerp(C.pri, 0.25 + 0.75 * Math.min(1, w)))); return wm.get(g); }
    return P.has(g) ? mats.pri : Sx.has(g) ? mats.sec : mats.base;
  };
  const root = gl.scene.clone(true);
  root.rotation.x = -Math.PI / 2; root.scale.setScalar(0.001); root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh) return; const g = nameTo.get(norm(o.name)); o.material = g ? colorFor(g) : mats.tissue; });
  /* het model is een kadaver: verberg de gezichtsspieren, een gescand hoofd komt in de plaats */
  const full = new THREE.Box3().setFromObject(root), H = full.max.y - full.min.y, chin = full.max.y - 0.145 * H, each = new THREE.Box3(), facial = [];
  root.traverse(o => { if (!o.isMesh) return; each.setFromObject(o); const span = each.max.y - each.min.y; if (each.min.y > chin || ((each.min.y + each.max.y) / 2 > chin && span < 0.05 * H)) { o.visible = false; facial.push(o); } });
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3());
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= box.min.y; root.updateMatrixWorld(true);
  S.scene.add(root);
  if (facial.length) {
    const hb = new THREE.Box3(); for (const o of facial) hb.union(each.setFromObject(o));
    load('./data3d/head.glb').then(g => {
      let src = null; g.scene.traverse(o => { if (o.isMesh && !src) src = o; }); if (!src) return;
      const cut = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const head = new THREE.Mesh(src.geometry, new THREE.MeshStandardMaterial({ color: C.skin, roughness: 0.8, metalness: 0, clippingPlanes: [cut], side: THREE.DoubleSide }));
      head.geometry.computeBoundingBox(); const b = head.geometry.boundingBox, t = hb.getSize(new THREE.Vector3()), ctr = hb.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3());
      const k = (t.y * HEAD_FIT.scale) / sz.y; head.scale.setScalar(k);
      head.position.set(ctr.x - mid.x * k, hb.max.y - b.max.y * k + t.y * HEAD_FIT.dropY, ctr.z - mid.z * k);
      cut.constant = -(hb.min.y - t.y * HEAD_FIT.neckCut); S.scene.add(head); S.invalidate();
    }).catch(() => {});
  }
  const h = box.max.y - box.min.y;
  S.controls.target.set(0, h * 0.52, 0); S.controls.minDistance = h * 0.6; S.controls.maxDistance = h * 4;
  const front = () => { S.camera.position.set(h * 0.14, h * 0.58, h * 1.75); S.controls.update(); S.invalidate(); };
  front();
  return { dispose: S.dispose, front, back() { S.camera.position.set(-h * 0.14, h * 0.58, -h * 1.75); S.controls.update(); S.invalidate(); } };
}

/* zachte studiobelichting via een omgevingskaart (eenmalig per renderer) */
function studio(S, dk) {
  const r = S.renderer; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = dk ? 1.0 : 1.08;
  const pm = new THREE.PMREMGenerator(r); S.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
}
/* ---------- oefenanimatie ---------- */
export async function exerciseAnim(el, url) {
  const S = stage(el, { loop: true });
  const gl = await load(url);
  const root = gl.scene;
  const dk = dark(el);
  studio(S, dk);
  /* lichten van de stage temperen: de omgevingskaart doet het meeste werk, één sleutellicht geeft schaduw */
  S.scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.35; if (o.isDirectionalLight) o.intensity *= 0.55; });
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.0004;
  S.scene.add(key); S.scene.add(key.target);
  const skin = new THREE.MeshPhysicalMaterial({ color: dk ? 0x5f656d : 0x3a4048, roughness: 0.5, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.5, envMapIntensity: dk ? 0.7 : 0.55 });
  root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    const m = o.material && o.material.name || '';
    if (/skin/i.test(m)) o.material = skin;
    else if (o.material) { o.material = o.material.clone(); if (/metal/i.test(m)) { o.material.color.set(dk ? 0x2a2d31 : 0x16181b); o.material.metalness = 0.4; o.material.roughness = 0.5; } else { o.material.color.set(dk ? 0x3a3d42 : 0x2b2e33); o.material.roughness = 0.6; } }
  });
  S.scene.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const clip = gl.animations[0]; let action = null, playing = true, speed = 1;
  if (clip) { action = mixer.clipAction(clip); action.play(); }
  mixer.update(0);
  const box = new THREE.Box3(), tmp = new THREE.Box3();
  if (clip) { for (let i = 0; i <= 8; i++) { mixer.setTime(clip.duration * i / 8); root.updateMatrixWorld(true); box.union(tmp.setFromObject(root)); } mixer.setTime(0); }
  else box.setFromObject(root);
  const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y, sz.z);
  /* vloer die alleen de schaduw toont, plus een zachte vlek eronder */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(r * 6, r * 6), new THREE.ShadowMaterial({ opacity: dk ? 0.45 : 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(ctr.x, box.min.y - 0.001, ctr.z); floor.receiveShadow = true; S.scene.add(floor);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 64), new THREE.MeshBasicMaterial({ color: dk ? 0x202020 : 0xe9e9e5 }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(ctr.x, box.min.y - 0.003, ctr.z); S.scene.add(disc);
  key.position.set(ctr.x + r * 1.2, ctr.y + r * 2.4, ctr.z + r * 1.0); key.target.position.copy(ctr);
  const sc = key.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 0.01; sc.far = r * 6; sc.updateProjectionMatrix();
  S.controls.target.copy(ctr); S.controls.minDistance = r * 0.8; S.controls.maxDistance = r * 5;
  const home = () => { S.camera.position.set(ctr.x + r * 1.4, ctr.y + r * 0.4, ctr.z + r * 1.75); S.controls.update(); S.invalidate(); };
  home();
  S.ticks.push(dt => { if (playing && action) { mixer.update(dt * speed); return true; } return false; });
  S.kick();
  return { dispose() { mixer.stopAllAction(); S.dispose(); },
    toggle() { playing = !playing; S.kick(); return playing; }, setSpeed(x) { speed = x; }, home, get playing() { return playing; } };
}
