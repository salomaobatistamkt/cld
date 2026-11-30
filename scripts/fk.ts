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
