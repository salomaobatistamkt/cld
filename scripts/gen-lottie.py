"""Gera as animações Lottie do app (ensō a pincel e carimbo de registro)."""
import json

SHU = [0.824, 0.271, 0.184, 1]
WASHI = [1, 0.957, 0.902, 1]
EASE_OUT = {"i": {"x": [0.22], "y": [1]}, "o": {"x": [0.36], "y": [0]}}

def kf(t, v, ease=EASE_OUT):
    return dict({"t": t, "s": v if isinstance(v, list) else [v]}, **ease)

def tr(p=(100, 100), s=100, r=0, o=100):
    return {"ty": "tr", "p": {"a": 0, "k": list(p)}, "a": {"a": 0, "k": [0, 0]}, "s": {"a": 0, "k": [s, s]}, "r": {"a": 0, "k": r}, "o": {"a": 0, "k": o}}

def layer(nm, shapes, ks=None, ip=0, op=120):
    return {"ddd": 0, "ind": 1, "ty": 4, "nm": nm, "sr": 1, "ks": ks or {"o": {"a": 0, "k": 100}, "r": {"a": 0, "k": 0}, "p": {"a": 0, "k": [0, 0, 0]}, "a": {"a": 0, "k": [0, 0, 0]}, "s": {"a": 0, "k": [100, 100, 100]}}, "ao": 0, "shapes": shapes, "ip": ip, "op": op, "st": 0, "bm": 0}

def comp(nm, layers, op, w=200, h=200):
    for i, l in enumerate(layers):
        l["ind"] = i + 1
    return {"v": "5.7.4", "fr": 60, "ip": 0, "op": op, "w": w, "h": h, "nm": nm, "ddd": 0, "assets": [], "layers": layers}

# 1) Ensō: círculo pintado a pincel, traço engrossa e afina, fica e desvanece (loop de 2,4 s)
enso = layer("enso", [{
    "ty": "gr", "nm": "pincel", "it": [
        {"ty": "el", "p": {"a": 0, "k": [100, 100]}, "s": {"a": 0, "k": [150, 150]}, "d": 1},
        {"ty": "tm", "s": {"a": 0, "k": 0}, "e": {"a": 1, "k": [kf(0, 0), kf(70, 88)]}, "o": {"a": 0, "k": -100}, "m": 1},
        {"ty": "st", "c": {"a": 0, "k": SHU}, "o": {"a": 1, "k": [kf(0, 100), kf(110, 100), kf(140, 0)]}, "w": {"a": 1, "k": [kf(0, 4), kf(25, 15), kf(70, 7)]}, "lc": 2, "lj": 2},
        tr(),
    ]}], op=144)
open("assets/lottie/enso.json", "w").write(json.dumps(comp("ensō", [enso], 144)))

# 2) Carimbo: selo vermelho cai girando, assenta com leve quique e o ✓ é traçado
seal_ks = {"o": {"a": 1, "k": [kf(0, 0), kf(8, 100)]}, "r": {"a": 1, "k": [kf(0, -24), kf(22, -6)]},
           "p": {"a": 0, "k": [100, 100, 0]}, "a": {"a": 0, "k": [0, 0, 0]},
           "s": {"a": 1, "k": [kf(0, [160, 160, 100], {"i": {"x": [0.3], "y": [1.6]}, "o": {"x": [0.5], "y": [0]}}), kf(22, [100, 100, 100])]}}
seal = layer("selo", [{
    "ty": "gr", "nm": "quadrado", "it": [
        {"ty": "rc", "p": {"a": 0, "k": [0, 0]}, "s": {"a": 0, "k": [130, 130]}, "r": {"a": 0, "k": 22}, "d": 1},
        {"ty": "fl", "c": {"a": 0, "k": SHU}, "o": {"a": 0, "k": 100}, "r": 1},
        tr((0, 0)),
    ]}], ks=seal_ks, op=120)
check = layer("check", [{
    "ty": "gr", "nm": "visto", "it": [
        {"ty": "sh", "ks": {"a": 0, "k": {"i": [[0, 0], [0, 0], [0, 0]], "o": [[0, 0], [0, 0], [0, 0]], "v": [[-34, 2], [-10, 26], [36, -24]], "c": False}}},
        {"ty": "tm", "s": {"a": 0, "k": 0}, "e": {"a": 1, "k": [kf(18, 0), kf(42, 100)]}, "o": {"a": 0, "k": 0}, "m": 1},
        {"ty": "st", "c": {"a": 0, "k": WASHI}, "o": {"a": 0, "k": 100}, "w": {"a": 0, "k": 13}, "lc": 2, "lj": 2},
        tr((0, 0)),
    ]}], ks=dict(seal_ks), op=120)
open("assets/lottie/carimbo.json", "w").write(json.dumps(comp("carimbo", [check, seal], 120)))
print("ok")
