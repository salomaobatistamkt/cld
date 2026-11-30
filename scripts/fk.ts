// Mostra a posição no mundo das articulações de cada figura, quadro a quadro (com cinemática inversa).
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
// @ts-ignore
import { MAP, eulerQ, makeRig, solvePose } from '../scene/rig.js';
const H = JSON.parse(readFileSync('scene/data/human.json', 'utf8'));
const f = (v: THREE.Vector3) => `(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)})`;
const anim = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const only = process.argv[3] ? Number(process.argv[3]) - 1 : -1;
const show = (process.env.SHOW || 'hips,top,handL,handR,shinL,footL,shinR,footR').split(',');
anim.frames.forEach((fr: any, i: number) => {
  if (only >= 0 && i !== only) return;
  console.log(`## ${i + 1}. ${fr.label}`);
  for (const who of ['a', 'b']) {
    const p = solvePose(THREE, H, fr[who]);
    const B: any = makeRig(THREE, H);
    B.hips.position.set(...(p.pos || [0, 0.94, 0]));
    B.hips.quaternion.copy(eulerQ(THREE, p.rot));
    for (const k in MAP) B[MAP[k]].quaternion.copy(eulerQ(THREE, p[k]));
    const top = new THREE.Object3D(); top.position.set(0, 0.17, 0); B.head.add(top); B.top = top;
    B.hips.updateMatrixWorld(true);
    console.log(`  ${who}: ` + show.map((n) => `${n}${f(B[n].getWorldPosition(new THREE.Vector3()))}`).join(' '));
  }
});

// ---------- colisão: cápsulas por segmento, entre as duas figuras ----------
const SEG: [string, string, number][] = [
  ['hips', 'chest', 0.14], ['chest', 'neck', 0.15], ['neck', 'top', 0.1],
  ['armL', 'foreL', 0.055], ['foreL', 'handL', 0.045], ['armR', 'foreR', 0.055], ['foreR', 'handR', 0.045],
  ['thighL', 'shinL', 0.08], ['shinL', 'footL', 0.055], ['thighR', 'shinR', 0.08], ['shinR', 'footR', 0.055],
];
function segDist(p1: THREE.Vector3, q1: THREE.Vector3, p2: THREE.Vector3, q2: THREE.Vector3) {
  // menor distância entre dois segmentos (amostragem simples)
  let best = 1e9;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
    const a = p1.clone().lerp(q1, i / 12);
    const b = p2.clone().lerp(q2, j / 12);
    best = Math.min(best, a.distanceTo(b));
  }
  return best;
}
if (process.env.COLL) {
  anim.frames.forEach((fr: any, i: number) => {
    const W: any = {};
    for (const who of ['a', 'b']) {
      const p = solvePose(THREE, H, fr[who]);
      const B: any = makeRig(THREE, H);
      B.hips.position.set(...(p.pos || [0, 0.94, 0]));
      B.hips.quaternion.copy(eulerQ(THREE, p.rot));
      for (const k in MAP) B[MAP[k]].quaternion.copy(eulerQ(THREE, p[k]));
      const top = new THREE.Object3D(); top.position.set(0, 0.17, 0); B.head.add(top); B.top = top;
      B.hips.updateMatrixWorld(true);
      W[who] = (n: string) => B[n].getWorldPosition(new THREE.Vector3());
    }
    const hits: string[] = [];
    for (const [a1, a2, ra] of SEG) for (const [b1, b2, rb] of SEG) {
      const d = segDist(W.a(a1), W.a(a2), W.b(b1), W.b(b2));
      const pen = ra + rb - d;
      if (pen > 0.03) hits.push(`${a1}-${a2} x ${b1}-${b2}: ${(pen * 100).toFixed(0)}cm`);
    }
    // chão
    for (const who of ['a', 'b']) for (const n of ['hips', 'top', 'handL', 'handR', 'footL', 'footR', 'shinL', 'shinR']) {
      const y = W[who](n).y;
      if (y < 0.02) hits.push(`${who}.${n} abaixo do chão (${(y * 100).toFixed(0)}cm)`);
    }
    console.log(`colisões ${i + 1}: ${hits.length ? hits.join(' | ') : 'nenhuma'}`);
  });
}
