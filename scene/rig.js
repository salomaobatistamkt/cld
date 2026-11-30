/**
 * Esqueleto de cálculo (sem malha) e cinemática inversa de dois ossos.
 * Uma pose pode trazer, além dos ângulos, alvos de contato:
 *   ik: { handL: { t:[x,y,z], pole:[x,y,z] }, footR: { t:[...] }, ... }
 * t = onde a mão/pé deve ficar (mundo); pole = para onde o cotovelo/joelho aponta.
 * solvePose devolve a pose com todas as articulações em quatérnios [x,y,z,w].
 */
const MAP = { spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', shL: 'armL', elL: 'foreL', hdL: 'handL', shR: 'armR', elR: 'foreR', hdR: 'handR', hipL: 'thighL', knL: 'shinL', ftL: 'footL', hipR: 'thighR', knR: 'shinR', ftR: 'footR' };
export const JOINTS = Object.keys(MAP);
export { MAP };
const LIMBS = {
  handL: ['shL', 'elL', 'armL', 'foreL', 'handL'],
  handR: ['shR', 'elR', 'armR', 'foreR', 'handR'],
  footL: ['hipL', 'knL', 'thighL', 'shinL', 'footL'],
  footR: ['hipR', 'knR', 'thighR', 'shinR', 'footR'],
};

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

export function eulerQ(THREE, e) {
  if (e && e.length === 4) return new THREE.Quaternion(e[0], e[1], e[2], e[3]);
  const D = THREE.MathUtils.degToRad;
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(D(e?.[0] || 0), D(e?.[1] || 0), D(e?.[2] || 0), 'YXZ'));
}

function applyPose(THREE, bones, p) {
  bones.hips.position.set(...(p.pos || [0, 0.94, 0]));
  bones.hips.quaternion.copy(eulerQ(THREE, p.rot));
  for (const k of JOINTS) bones[MAP[k]].quaternion.copy(eulerQ(THREE, p[k]));
  bones.hips.updateMatrixWorld(true);
}

// gira o osso para que sua direção de repouso (até o filho) aponte para `worldDir`
function aim(THREE, bone, child, worldDir) {
  const parentQ = new THREE.Quaternion();
  bone.parent ? bone.parent.getWorldQuaternion(parentQ) : parentQ.identity();
  const local = worldDir.clone().normalize().applyQuaternion(parentQ.invert());
  const rest = child.position.clone().normalize();
  bone.quaternion.setFromUnitVectors(rest, local);
  bone.updateMatrixWorld(true);
}

export function solvePose(THREE, HUMAN, pose) {
  const bones = makeRig(THREE, HUMAN);
  applyPose(THREE, bones, pose);
  for (const [limb, spec] of Object.entries(pose.ik || {})) {
    const [, , U, L, E] = LIMBS[limb];
    const S = bones[U].getWorldPosition(new THREE.Vector3());
    const T = new THREE.Vector3(...spec.t);
    const a = bones[L].position.length();
    const b = bones[E].position.length();
    const toT = T.clone().sub(S);
    const d = THREE.MathUtils.clamp(toT.length(), Math.abs(a - b) + 1e-3, a + b - 1e-3);
    const n = toT.normalize();
    // direção do cotovelo/joelho
    let pole = spec.pole ? new THREE.Vector3(...spec.pole).sub(S) : null;
    if (!pole) {
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(bones.hips.getWorldQuaternion(new THREE.Quaternion()));
      pole = limb.startsWith('foot') ? fwd : fwd.negate();
    }
    const m = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n)));
    if (m.lengthSq() < 1e-8) m.set(0, 1, 0);
    m.normalize();
    const cosA = (a * a + d * d - b * b) / (2 * a * d);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const elbow = S.clone().add(n.clone().multiplyScalar(a * cosA)).add(m.clone().multiplyScalar(a * sinA));
    aim(THREE, bones[U], bones[L], elbow.clone().sub(S));
    const tgt = S.clone().add(n.clone().multiplyScalar(d));
    aim(THREE, bones[L], bones[E], tgt.sub(elbow));
  }
  const out = { pos: pose.pos, rot: pose.rot };
  for (const k of JOINTS) {
    const q = bones[MAP[k]].quaternion;
    out[k] = [q.x, q.y, q.z, q.w];
  }
  return out;
}
