"""Converte o corpo-base do MakeHuman (CC0) para um formato compacto com esqueleto simplificado (19 ossos).

Uso: python3 convert-human.py human_full_size.json saida.json [target.json ...]
"""
import base64, json, struct, sys
import numpy as np

src, out, *targets = sys.argv[1:]
d = json.load(open(src))
V = np.array(d['vertices'], dtype=np.float32).reshape(-1, 3)

# alvos de modelagem (morfologia) opcionais: {"idx": [...], "d": [[dx,dy,dz],...], "w": peso}
for tp in targets:
    t = json.load(open(tp))
    w = t.get('w', 1.0)
    V[np.array(t['idx'])] += np.array(t['d'], dtype=np.float32) * w

# ---------- faces (formato JSON three.js 3.1) só do material "body" ----------
F = d['faces']
mats = [m['DbgName'] for m in d['materials']]
nuv = len(d['uvs'])
tris = []
i = 0
while i < len(F):
    t = F[i]; i += 1
    quad = t & 1; hasMat = t & 2; faceUv = t & 4; vertUv = t & 8; faceN = t & 16; vertN = t & 32; faceC = t & 64; vertC = t & 128
    nv = 4 if quad else 3
    vs = F[i:i + nv]; i += nv
    mi = 0
    if hasMat:
        mi = F[i]; i += 1
    if faceUv: i += nuv
    if vertUv: i += nv * nuv
    if faceN: i += 1
    if vertN: i += nv
    if faceC: i += 1
    if vertC: i += nv
    if mats[mi] != 'body':
        continue
    if quad:
        tris += [vs[0], vs[1], vs[3], vs[1], vs[2], vs[3]]
    else:
        tris += vs
tris = np.array(tris, dtype=np.int64)
used = np.unique(tris)
remap = -np.ones(len(V), dtype=np.int64); remap[used] = np.arange(len(used))

# ---------- esqueleto simplificado ----------
names = [b['name'] for b in d['bones']]
def simple(n):
    n = n.split('____')[0]
    side = '.L' if n.endswith('.L') else '.R' if n.endswith('.R') else ''
    b = n[:-2] if side else n
    S = 'L' if side == '.L' else 'R'
    if b in ('root', 'spine05', 'pelvis'): return 'hips'
    if b in ('spine04', 'spine03'): return 'spine'
    if b in ('spine02', 'spine01', 'clavicle', 'breast', 'shoulder01'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b.startswith('upperarm'): return 'arm' + S
    if b.startswith('lowerarm'): return 'fore' + S
    if b.startswith(('wrist', 'metacarpal', 'finger')): return 'hand' + S
    if b.startswith('upperleg'): return 'thigh' + S
    if b.startswith('lowerleg'): return 'shin' + S
    if b.startswith(('foot', 'toe')): return 'foot' + S
    return 'head'  # cabeça, rosto, olhos, língua, maxilar

ORDER = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'armL': 'chest', 'foreL': 'armL', 'handL': 'foreL',
          'armR': 'chest', 'foreR': 'armR', 'handR': 'foreR', 'thighL': 'hips', 'shinL': 'thighL', 'footL': 'shinL', 'thighR': 'hips', 'shinR': 'thighR', 'footR': 'shinR'}
J = d['metadata']['joint_pos_idxs']
def jp(key):
    return V[J[key]].mean(axis=0)
HEAD_OF = {'hips': 'spine05____head', 'spine': 'spine04____head', 'chest': 'spine02____head', 'neck': 'neck01____head', 'head': 'head____head',
           'armL': 'upperarm01.L____head', 'foreL': 'lowerarm01.L____head', 'handL': 'wrist.L____head',
           'armR': 'upperarm01.R____head', 'foreR': 'lowerarm01.R____head', 'handR': 'wrist.R____head',
           'thighL': 'upperleg01.L____head', 'shinL': 'lowerleg01.L____head', 'footL': 'foot.L____head',
           'thighR': 'upperleg01.R____head', 'shinR': 'lowerleg01.R____head', 'footR': 'foot.R____head'}
jpos = {b: jp(HEAD_OF[b]) for b in ORDER}

# pesos: soma por osso simplificado, mantém 4
SI = np.array(d['skinIndices']).reshape(-1, 4)
SW = np.array(d['skinWeights'], dtype=np.float32).reshape(-1, 4)
bidx = {b: k for k, b in enumerate(ORDER)}
mapped = np.vectorize(lambda k: bidx[simple(names[k])])(SI)
W = np.zeros((len(V), len(ORDER)), dtype=np.float32)
for c in range(4):
    np.add.at(W, (np.arange(len(V)), mapped[:, c]), SW[:, c])
top = np.argsort(-W, axis=1)[:, :4]
tw = np.take_along_axis(W, top, axis=1)
tw /= np.maximum(tw.sum(axis=1, keepdims=True), 1e-6)

# ---------- unidades: decímetros → metros, pés no chão ----------
scale = 0.1
Vu = V[used] * scale
floor = Vu[:, 1].min()
Vu[:, 1] -= floor
for b in jpos:
    jpos[b] = (jpos[b] * scale) - np.array([0, floor, 0])

idx = remap[tris].astype(np.uint16 if len(used) < 65536 else np.uint32)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
res = {
    'bones': [{'name': b, 'parent': PARENT[b], 'pos': [round(float(x), 5) for x in jpos[b]]} for b in ORDER],
    'pos': b64(Vu.astype(np.float32)),
    'idx': b64(idx),
    'skinIndex': b64(top[used].astype(np.uint8)),
    'skinWeight': b64(tw[used].astype(np.float32)),
    'count': int(len(used)),
}
json.dump(res, open(out, 'w'))
print('vértices', len(used), 'triângulos', len(idx) // 3, 'altura', round(float(Vu[:, 1].max()), 3), 'm')
for b in ORDER:
    print(f'  {b:7} {np.round(jpos[b], 3)}')
