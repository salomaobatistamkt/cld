/**
 * Esqueleto anatômico e cinemática inversa.
 *
 * Limites das articulações baseados no humanoide anatômico do NVIDIA ProtoMotions
 * (protomotions/data/assets/mjcf/anatomic_soma.xml, Apache-2.0):
 *  - cotovelo e joelho são DOBRADIÇAS (um eixo, 0–155°), nunca torcem;
 *  - ombro, quadril, coluna, pescoço, cabeça, mãos e pés têm amplitude limitada por eixo.
 *
 * Pose: { pos, rot, spine, chest, neck, head, shL, shR, hipL, hipR, hdL, hdR, ftL, ftR: [x,y,z] graus,
 *         elL, elR, knL, knR: flexão em graus (número ou [graus,0,0]),
 *         ik: { handL|handR|footL|footR: { t:[x,y,z], pole:[x,y,z] } } }
 * Convenção (repouso em pé, olhando +Z): ombro/quadril X negativo = levar à frente;
 * ombro Z: esquerdo + abre, direito − abre; coluna/peito X + = curvar para frente.
 */
const MAP = { spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', shL: 'armL', elL: 'foreL', hdL: 'handL', shR: 'armR', elR: 'foreR', hdR: 'handR', hipL: 'thighL', knL: 'shinL', ftL: 'footL', hipR: 'thighR', knR: 'shinR', ftR: 'footR' };
export const JOINTS = Object.keys(MAP);
export { MAP };
const HINGES = { elL: 1, elR: 1, knL: 1, knR: 1 };
const LIMBS = {
  handL: { upper: 'shL', mid: 'elL', U: 'armL', L: 'foreL', E: 'handL' },
  handR: { upper: 'shR', mid: 'elR', U: 'armR', L: 'foreR', E: 'handR' },
  footL: { upper: 'hipL', mid: 'knL', U: 'thighL', L: 'shinL', E: 'footL' },
  footR: { upper: 'hipR', mid: 'knR', U: 'thighR', L: 'shinR', E: 'footR' },
};

// Amplitudes por eixo (graus, ordem YXZ). Derivadas do anatomic_soma e convertidas para esta convenção.
const LIM = {
  spine: { x: [-30, 65], y: [-28, 28], z: [-25, 25] },
  chest: { x: [-25, 45], y: [-25, 25], z: [-45, 45] },
  neck: { x: [-55, 60], y: [-65, 65], z: [-50, 50] },
  head: { x: [-45, 30], y: [-60, 60], z: [-40, 40] },
  shL: { x: [-170, 55], y: [-90, 90], z: [-85, 135] },
  shR: { x: [-170, 55], y: [-90, 90], z: [-135, 85] },
  hipL: { x: [-135, 25], y: [-45, 45], z: [-30, 70] },
  hipR: { x: [-135, 25], y: [-45, 45], z: [-70, 30] },
  hdL: { x: [-70, 70], y: [-30, 30], z: [-60, 60] },
  hdR: { x: [-70, 70], y: [-30, 30], z: [-60, 60] },
  ftL: { x: [-45, 55], y: [-30, 30], z: [-25, 25] },
  ftR: { x: [-45, 55], y: [-30, 30], z: [-25, 25] },
};
const HINGE_MAX = 155;

export function makeRig(THREE, HUMAN) {
  const P = Object.fromEntries(HUMAN.bones.map((b) => [b.name, new THREE.Vector3(...b.pos)]));
  const bones = {};
  for (const b of HUMAN.bones) {
    const o = new THREE.Object3D();
    o.position.copy(P[b.name]);
    if (b.parent) o.position.sub(P[b.parent]);
    if (b.parent) bones[b.parent].add(o);
    bones[b.name] = o;
  }
  return bones;
}

const _axisCache = new WeakMap();
/** Eixo da dobradiça (no referencial de repouso): cotovelo dobra para a frente, joelho para trás. */
function hingeAxis(THREE, bones, key) {
  let c = _axisCache.get(bones);
  if (!c) _axisCache.set(bones, (c = {}));
  if (c[key]) return c[key];
  const isKnee = key.startsWith('kn');
  const upper = bones[MAP[key]].position.clone().normalize(); // direção do osso de cima, em repouso
  const fwd = new THREE.Vector3(0, 0, 1);
  // flexão leva o osso de baixo para frente (cotovelo) ou para trás (joelho)
  const axis = isKnee ? fwd.clone().cross(upper) : upper.clone().cross(fwd);
  return (c[key] = axis.normalize());
}

export function eulerQ(THREE, e) {
  if (e && e.length === 4) return new THREE.Quaternion(e[0], e[1], e[2], e[3]);
  const D = THREE.MathUtils.degToRad;
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(D(e?.[0] || 0), D(e?.[1] || 0), D(e?.[2] || 0), 'YXZ'));
}

function hingeQ(THREE, bones, key, deg) {
  const d = THREE.MathUtils.clamp(deg, 0, HINGE_MAX);
  return new THREE.Quaternion().setFromAxisAngle(hingeAxis(THREE, bones, key), THREE.MathUtils.degToRad(d));
}
const flexOf = (v) => (v == null ? 0 : typeof v === 'number' ? v : Math.abs(v[0] || 0));

/** Mantém a articulação dentro da amplitude anatômica. */
function clampJoint(THREE, key, q) {
  const L = LIM[key];
  if (!L) return q;
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  const R = THREE.MathUtils.radToDeg;
  const D = THREE.MathUtils.degToRad;
  const c = (v, [a, b]) => D(THREE.MathUtils.clamp(R(v), a, b));
  e.set(c(e.x, L.x), c(e.y, L.y), c(e.z, L.z), 'YXZ');
  return q.setFromEuler(e);
}

function applyFK(THREE, bones, p) {
  bones.hips.position.set(...(p.pos || [0, 0.94, 0]));
  bones.hips.quaternion.copy(eulerQ(THREE, p.rot));
  for (const k of JOINTS) {
    const b = bones[MAP[k]];
    if (HINGES[k]) b.quaternion.copy(hingeQ(THREE, bones, k, flexOf(p[k])));
    else b.quaternion.copy(clampJoint(THREE, k, eulerQ(THREE, p[k])));
  }
  bones.hips.updateMatrixWorld(true);
}

/** IK de dois ossos com dobradiça no meio e direção do cotovelo/joelho pelo pole. */
function solveLimb(THREE, bones, limb, spec) {
  const { upper, mid, U, L, E } = LIMBS[limb];
  const bu = bones[U];
  const parentQ = bu.parent.getWorldQuaternion(new THREE.Quaternion());
  const inv = parentQ.clone().invert();
  const S = bu.getWorldPosition(new THREE.Vector3());
  const T = new THREE.Vector3(...spec.t);
  const u = bones[L].position.clone(); // ombro→cotovelo (repouso)
  const l = bones[E].position.clone(); // cotovelo→punho (repouso)
  const dist = T.clone().sub(S).length();
  // ângulo da dobradiça que dá a distância certa (busca binária; a distância cai conforme dobra)
  const reach = (deg) => u.clone().add(l.clone().applyQuaternion(hingeQ(THREE, bones, mid, deg))).length();
  let lo = 0;
  let hi = HINGE_MAX;
  if (dist >= reach(0)) hi = 0;
  else if (dist <= reach(HINGE_MAX)) lo = HINGE_MAX;
  for (let i = 0; i < 30 && hi - lo > 0.05; i++) {
    const m = (lo + hi) / 2;
    if (reach(m) > dist) lo = m;
    else hi = m;
  }
  const flex = (lo + hi) / 2;
  const hq = hingeQ(THREE, bones, mid, flex);
  const endRest = u.clone().add(l.clone().applyQuaternion(hq)); // no referencial do osso de cima
  // 1) alinhar a ponta com o alvo
  const want = T.clone().sub(S).normalize().applyQuaternion(inv);
  const q1 = new THREE.Quaternion().setFromUnitVectors(endRest.clone().normalize(), want);
  // 2) girar em torno do eixo ombro→alvo para o cotovelo/joelho apontar para o pole
  let q = q1;
  const pole = spec.pole ? new THREE.Vector3(...spec.pole).sub(S).applyQuaternion(inv) : null;
  if (pole) {
    const elbow = u.clone().applyQuaternion(q1);
    const proj = (v) => v.clone().sub(want.clone().multiplyScalar(v.dot(want)));
    const a = proj(elbow);
    const b = proj(pole);
    if (a.lengthSq() > 1e-8 && b.lengthSq() > 1e-8) {
      a.normalize();
      b.normalize();
      const ang = Math.atan2(a.clone().cross(b).dot(want), a.dot(b));
      q = new THREE.Quaternion().setFromAxisAngle(want, ang).multiply(q1);
    }
  }
  bu.quaternion.copy(globalThis.NOCLAMP ? q : clampJoint(THREE, upper, q));
  bones[L].quaternion.copy(hq);
  bu.updateMatrixWorld(true);
}

export function solvePose(THREE, HUMAN, pose) {
  const bones = makeRig(THREE, HUMAN);
  applyFK(THREE, bones, pose);
  for (const [limb, spec] of Object.entries(pose.ik || {})) solveLimb(THREE, bones, limb, spec);
  const out = { pos: pose.pos, rot: pose.rot };
  for (const k of JOINTS) {
    const q = bones[MAP[k]].quaternion;
    out[k] = [q.x, q.y, q.z, q.w];
  }
  return out;
}
