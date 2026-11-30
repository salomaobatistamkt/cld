/**
 * Visualizador 3D das técnicas: duas figuras de tinta (sumi) sobre papel washi.
 * Roda dentro de um WebView (celular) ou iframe (web). Recebe os dados em window.TECH:
 *   { frames: [{ label, a: Pose, b: Pose, hold?: number, move?: number }] }
 * Pose: { pos:[x,y,z], rot:[x,y,z], spine, chest, neck, head, shL, elL, shR, elR, hipL, knL, hipR, knR, ftL, ftR }
 * Ângulos em graus. Arrastar gira 360°, pinça aproxima, toque pausa.
 */
import * as THREE from 'three';
import { animate, stagger } from 'motion';

const D = THREE.MathUtils.degToRad;
const PAPER = 0xe9e0cc;

// ---------- cena ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(PAPER, 1);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(PAPER, 6, 13);
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);

scene.add(new THREE.HemisphereLight(0xfff6e6, 0x9a8f7c, 1.3));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(2.5, 5, 3);
scene.add(sun);


// chão: papel com ensō vermelho e sombra suave
function canvasTex(draw, size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const floorTex = canvasTex((g, s) => {
  g.clearRect(0, 0, s, s);
  g.strokeStyle = 'rgba(178,48,30,0.55)';
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    g.lineWidth = 14 - i * 0.35;
    g.beginPath();
    const a0 = -1.9 + i * 0.012;
    g.arc(s / 2, s / 2, s * 0.43 + Math.sin(i) * 1.5, a0, a0 + Math.PI * 1.82 - i * 0.01);
    g.stroke();
  }
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = 0.002;
scene.add(floor);
const shadowTex = canvasTex((g, s) => {
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(40,30,20,0.45)');
  grd.addColorStop(1, 'rgba(40,30,20,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
}, 128);

// ---------- figura: corpo humano real (MakeHuman, CC0) com esqueleto ----------
import HUMAN from './data/human.json';
import { MAP, eulerQ, solvePose } from './rig.js';

function b64(str, Type) {
  const bin = atob(str);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return new Type(buf.buffer);
}
const GEO = new THREE.BufferGeometry();
GEO.setAttribute('position', new THREE.BufferAttribute(b64(HUMAN.pos, Float32Array), 3));
GEO.setIndex(new THREE.BufferAttribute(b64(HUMAN.idx, HUMAN.count < 65536 ? Uint16Array : Uint32Array), 1));
GEO.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from(b64(HUMAN.skinIndex, Uint8Array)), 4));
GEO.setAttribute('skinWeight', new THREE.BufferAttribute(b64(HUMAN.skinWeight, Float32Array), 4));
GEO.computeVertexNormals();
const BONE_POS = Object.fromEntries(HUMAN.bones.map((b) => [b.name, new THREE.Vector3(...b.pos)]));

// Aguada de tinta: o tom escurece nas bordas da silhueta, como pincel sumi-e.
function inkMaterial(color, edge) {
  const m = new THREE.MeshLambertMaterial({ color });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uEdge = { value: new THREE.Color(edge) };
    sh.fragmentShader = 'uniform vec3 uEdge;\n' + sh.fragmentShader.replace(
      '#include <dithering_fragment>',
      `float fr = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
       gl_FragColor.rgb = mix(gl_FragColor.rgb, uEdge, smoothstep(0.25, 0.95, fr));
       #include <dithering_fragment>`,
    );
  };
  return m;
}

function makeFigure(color, edge) {
  const bones = {};
  const list = [];
  for (const b of HUMAN.bones) {
    const bone = new THREE.Bone();
    bone.name = b.name;
    const p = BONE_POS[b.name].clone();
    if (b.parent) p.sub(BONE_POS[b.parent]);
    bone.position.copy(p);
    if (b.parent) bones[b.parent].add(bone);
    bones[b.name] = bone;
    list.push(bone);
  }
  const mesh = new THREE.SkinnedMesh(GEO, inkMaterial(color, edge));
  mesh.add(bones.hips);
  mesh.bind(new THREE.Skeleton(list));
  mesh.frustumCulled = false;
  scene.add(mesh);

  const shd = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shd.rotation.x = -Math.PI / 2;
  shd.position.y = 0.004;
  scene.add(shd);
  return { mesh, bones, shadow: shd };
}

const A = makeFigure(0x58514a, 0x0d0b09); // quem aplica: tinta preta
const B = makeFigure(0xc8402a, 0x4e1008); // quem defende: vermelho shu

// ---------- poses ----------
const JOINTS = Object.keys(MAP);
const STAND = { pos: [0, 0.89, 0], rot: [0, 0, 0] };

const toQ = (e) => eulerQ(THREE, e);
function compile(p) {
  if (p.ik) p = solvePose(THREE, HUMAN, p);
  const out = { pos: new THREE.Vector3(...(p.pos || STAND.pos)), rot: toQ(p.rot), j: {} };
  for (const k of JOINTS) out.j[k] = toQ(p[k]);
  return out;
}
function apply(F, P) {
  F.bones.hips.position.copy(P.pos);
  F.bones.hips.quaternion.copy(P.rot);
  for (const k of JOINTS) F.bones[MAP[k]].quaternion.copy(P.j[k]);
  F.shadow.position.x = P.pos.x;
  F.shadow.position.z = P.pos.z;
}
// Atraso de cada articulação na transição (fração do tempo): o quadril lidera, as pontas seguem.
// Gera sobreposição e acompanhamento (overlap / follow-through), como em animação profissional.
const LAG = { spine: 0.04, chest: 0.08, neck: 0.12, head: 0.15, shL: 0.1, shR: 0.1, elL: 0.15, elR: 0.15, hdL: 0.2, hdR: 0.2, hipL: 0.05, hipR: 0.05, knL: 0.1, knR: 0.1, ftL: 0.16, ftR: 0.16 };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// leve preparação e assentamento no centro do corpo (anticipation)
const easeBack = (t) => {
  const c1 = 0.9;
  const c2 = c1 * 1.525;
  return t < 0.5 ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2 : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
};
function blend(P, Q, t) {
  const tb = easeBack(t);
  const o = { pos: P.pos.clone().lerp(Q.pos, tb), rot: P.rot.clone().slerp(Q.rot, easeIO(t)), j: {} };
  for (const k of JOINTS) {
    const d = LAG[k] || 0;
    const tj = easeIO(Math.min(1, Math.max(0, (t - d) / (1 - d))));
    o.j[k] = P.j[k].clone().slerp(Q.j[k], tj);
  }
  return o;
}
const TECH = window.TECH || { frames: [{ label: '', a: STAND, b: { pos: [0.8, 0.95, 0] } }] };
const frames = TECH.frames.map((f, i, arr) => ({ label: f.label, hold: f.hold ?? (i === arr.length - 1 ? 1.8 : 0.75), move: f.move ?? 1.3, a: compile(f.a), b: compile(f.b) }));

// ---------- câmera 360 ----------
let az = D(TECH.az ?? 35);
let el = D(TECH.el ?? 18);
let dist = TECH.dist ?? 4.2;
const target = new THREE.Vector3(...(TECH.target || [0, 0.45, 0]));
let vAz = 0;
let dragging = false;
let lastX = 0;
let lastY = 0;
let pinch = 0;
let moved = 0;
let idle = 0;
const canvas = renderer.domElement;
canvas.style.touchAction = 'none';
const pts = new Map();
canvas.addEventListener('pointerdown', (e) => {
  pts.set(e.pointerId, e);
  dragging = true;
  moved = 0;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, e);
  if (pts.size === 2) {
    const [p1, p2] = [...pts.values()];
    const d = Math.hypot(p1.clientX - p2.clientX, p1.clientY - p2.clientY);
    if (pinch) dist = THREE.MathUtils.clamp(dist * (pinch / d), 2.2, 7);
    pinch = d;
    moved += 10;
    return;
  }
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  moved += Math.abs(dx) + Math.abs(dy);
  vAz = -dx * 0.008;
  az += vAz;
  el = THREE.MathUtils.clamp(el + dy * 0.006, D(-5), D(80));
  lastX = e.clientX;
  lastY = e.clientY;
  idle = 0;
});
const up = (e) => {
  pts.delete(e.pointerId);
  if (pts.size < 2) pinch = 0;
  if (!pts.size) {
    dragging = false;
    if (moved < 6) togglePause();
  }
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => (dist = THREE.MathUtils.clamp(dist * (1 + e.deltaY * 0.001), 2.2, 7)), { passive: true });

// ---------- legenda e controles ----------
const ui = document.getElementById('ui');
const cap = document.getElementById('cap');
const dots = document.getElementById('dots');
const pauseEl = document.getElementById('pause');
let paused = false;
function togglePause() {
  paused = !paused;
  animate(pauseEl, { opacity: paused ? 1 : 0, transform: paused ? ['scale(0.9)', 'scale(1)'] : 'scale(1)' }, { duration: 0.25, ease: EASE });
}
frames.forEach(() => dots.appendChild(document.createElement('i')));
// Legenda e passos animados com Motion (motion.dev): troca suave, sem cortes.
const EASE = [0.22, 1, 0.36, 1];
function setCaption(i) {
  cap.textContent = `${i + 1}. ${frames[i].label}`;
  animate(cap, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] }, { duration: 0.5, ease: EASE });
  [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
  animate(dots.children[i], { transform: ['scaleX(0.4)', 'scaleX(1)'] }, { duration: 0.45, ease: EASE });
}
animate([...document.querySelectorAll('#hint, #ui')], { opacity: [0, 1] }, { duration: 0.6, delay: stagger(0.15), ease: EASE });
window.goto = (i) => {
  cur = i;
  phase = 0;
  setCaption(i);
};
void ui;

// ---------- laço ----------
let cur = 0;
let phase = 0; // 0..hold → segura; hold..hold+move → transição
setCaption(0);
let last = performance.now();
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame(dt);
  if (!window.MANUAL) requestAnimationFrame(tick);
}
// avanço manual (para gravar vídeo quadro a quadro)
window.step = (dt) => frame(dt);
let clock = 0;
const _bq = new THREE.Quaternion();
const _ax = new THREE.Vector3(1, 0, 0);
function breathe(F, t, off) {
  const b = Math.sin((t + off) * ((2 * Math.PI) / 3.6));
  F.bones.chest.quaternion.multiply(_bq.setFromAxisAngle(_ax, b * 0.012));
  F.bones.neck.quaternion.multiply(_bq.setFromAxisAngle(_ax, -b * 0.008));
}
function frame(dt) {
  clock += dt;
  const speed = window.SPEED || 1;
  if (!paused) phase += dt * speed;
  const f = frames[cur];
  const nxt = frames[(cur + 1) % frames.length];
  let pa = f.a;
  let pb = f.b;
  if (phase > f.hold) {
    const t = Math.min(1, (phase - f.hold) / f.move);
    pa = blend(f.a, nxt.a, t);
    pb = blend(f.b, nxt.b, t);
    if (t >= 1) {
      cur = (cur + 1) % frames.length;
      phase = cur === 0 ? -0.8 : 0; // pausa antes de repetir
      setCaption(cur);
      pa = nxt.a;
      pb = nxt.b;
    }
  }
  apply(A, pa);
  apply(B, pb);
  breathe(A, clock, 0);
  breathe(B, clock, 1.3);

  if (!dragging) {
    idle += dt;
    az += vAz;
    vAz *= 0.94;
    if (idle > 2.5 && Math.abs(vAz) < 0.002 && !window.NO_SPIN) az += dt * (window.SPIN || 0.25); // giro lento automático
  }
  camera.position.set(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z + dist * Math.cos(el) * Math.cos(az));
  camera.lookAt(target);
  renderer.render(scene, camera);
}
requestAnimationFrame(tick);

// para testes: posiciona a câmera num ângulo fixo
window.view = (azDeg, elDeg, d) => {
  az = D(azDeg);
  el = D(elDeg);
  if (d) dist = d;
  window.NO_SPIN = true;
  vAz = 0;
};
