// Solucionador de contato: afasta membros que atravessam o corpo do outro até ficarem só encostando.
// Uso: npx tsx scripts/resolve.ts entrada.json saida.json
import * as THREE from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
// @ts-ignore
import { MAP, eulerQ, makeRig, solvePose } from '../scene/rig.js';

const H = JSON.parse(readFileSync('scene/data/human.json', 'utf8'));
const [, , src, out] = process.argv;
const anim = JSON.parse(readFileSync(src, 'utf8'));

// segmentos (cápsulas) e a qual membro de IK pertencem
const SEG: [string, string, number, string | null][] = [
  ['hips', 'chest', 0.13, null], ['chest', 'neck', 0.14, null], ['neck', 'top', 0.1, null],
  ['armL', 'foreL', 0.05, 'handL'], ['foreL', 'handL', 0.042, 'handL'], ['armR', 'foreR', 0.05, 'handR'], ['foreR', 'handR', 0.042, 'handR'],
  ['thighL', 'shinL', 0.075, 'footL'], ['shinL', 'footL', 0.05, 'footL'], ['thighR', 'shinR', 0.075, 'footR'], ['shinR', 'footR', 0.05, 'footR'],
];
const TOL = 0.02; // encostar é permitido (2 cm de compressão)

function world(p: any) {
  const s = solvePose(THREE, H, p);
  const B: any = makeRig(THREE, H);
  B.hips.position.set(...(s.pos || [0, 0.94, 0]));
  B.hips.quaternion.copy(eulerQ(THREE, s.rot));
  for (const k in MAP) B[MAP[k]].quaternion.copy(eulerQ(THREE, s[k]));
  const top = new THREE.Object3D();
  top.position.set(0, 0.17, 0);
  B.head.add(top);
  B.top = top;
  B.hips.updateMatrixWorld(true);
  return (n: string) => B[n].getWorldPosition(new THREE.Vector3());
}

function closest(p1: THREE.Vector3, q1: THREE.Vector3, p2: THREE.Vector3, q2: THREE.Vector3) {
  let best = { d: 1e9, a: p1, b: p2 };
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 10; j++) {
      const a = p1.clone().lerp(q1, i / 10);
      const b = p2.clone().lerp(q2, j / 10);
      const d = a.distanceTo(b);
      if (d < best.d) best = { d, a, b };
    }
  return best;
}

const add = (v: number[], n: THREE.Vector3, k: number) => [v[0] + n.x * k, v[1] + n.y * k, v[2] + n.z * k];

let total = 0;
anim.frames.forEach((fr: any, fi: number) => {
  let worst = 0;
  for (let it = 0; it < 40; it++) {
    const W: any = { a: world(fr.a), b: world(fr.b) };
    worst = 0;
    let moved = false;
    for (const [a1, a2, ra, la] of SEG)
      for (const [b1, b2, rb, lb] of SEG) {
        const c = closest(W.a(a1), W.a(a2), W.b(b1), W.b(b2));
        const pen = ra + rb - c.d - TOL;
        if (pen <= 0) continue;
        worst = Math.max(worst, pen);
        const n = c.a.clone().sub(c.b);
        if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
        n.normalize();
        const ikA = la && fr.a.ik?.[la];
        const ikB = lb && fr.b.ik?.[lb];
        const share = ikA && ikB ? 0.5 : 1;
        // osso de cima (coxa/braço) batendo: desvia o joelho/cotovelo (pole) e mantém a ponta no lugar;
        // osso de baixo (canela/antebraço): move a ponta.
        const isUpper = (x: string) => x.startsWith('thigh') || x.startsWith('arm');
        const push = (ik: any, seg: string, sign: number) => {
          if (isUpper(seg)) {
            if (!ik.pole) ik.pole = ik.t.slice();
            ik.pole = add(ik.pole, n, sign * pen * share * 3);
            ik.t = add(ik.t, n, sign * pen * share * 0.15);
          } else {
            ik.t = add(ik.t, n, sign * pen * share * 0.7);
          }
          moved = true;
        };
        if (ikA) push(ikA, a1, 1);
        if (ikB) push(ikB, b1, -1);
        if (!ikA && !ikB) {
          // tronco com tronco (ou membro sem IK): afasta os corpos, sem afundar no chão
          fr.b.pos = add(fr.b.pos, n, -pen * 0.35);
          fr.a.pos = add(fr.a.pos, n, pen * 0.35);
          moved = true;
        }
      }
    // chão: nada abaixo de 2 cm
    for (const who of ['a', 'b'])
      for (const n of ['hips', 'top', 'chest', 'footL', 'footR', 'shinL', 'shinR', 'handL', 'handR']) {
        const y = W[who](n).y;
        if (y < 0.03) {
          const lift = 0.03 - y;
          const limb = n.startsWith('foot') || n.startsWith('shin') ? 'foot' + n.slice(-1) : n.startsWith('hand') ? n : null;
          const ik = limb && fr[who].ik?.[limb];
          if (ik) ik.t[1] += lift;
          else fr[who].pos[1] += lift;
          moved = true;
        }
      }
    if (!moved) break;
  }
  total += worst > 0 ? 1 : 0;
  console.log(`quadro ${fi + 1}: interpenetração restante ${(worst * 100).toFixed(1)} cm`);
});
const r = (v: any): any => (Array.isArray(v) ? v.map((x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : r(x))) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, r(x)])) : v);
writeFileSync(out, JSON.stringify(r(anim)));
console.log(total ? `${total} quadro(s) ainda com contato forte` : 'sem interpenetração');
