"""Gera o logo 3D (esfera brilhante) e os ícones do app a partir da imagem original."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = sys.argv[1]
OUT = 'assets'
N = 1024

base = Image.open(SRC).convert('RGBA').resize((N, N), Image.LANCZOS)
a = np.asarray(base).astype(np.float32) / 255.0
rgb = a[..., :3]

yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
cx = cy = (N - 1) / 2
r = N / 2 - 2
dx, dy = (xx - cx) / r, (yy - cy) / r
d2 = dx * dx + dy * dy
inside = d2 <= 1.0
dz = np.sqrt(np.clip(1 - d2, 0, 1))

# iluminação de esfera: luz vindo de cima-esquerda-frente
L = np.array([-0.45, -0.55, 0.70]); L /= np.linalg.norm(L)
lambert = np.clip(dx * L[0] + dy * L[1] + dz * L[2], 0, 1)
shade = 0.38 + 0.75 * lambert
# borda mais escura (oclusão)
shade *= 0.55 + 0.45 * np.power(dz, 0.35)
out = rgb * shade[..., None]

# brilho especular (reflexo de vidro)
H = (L + np.array([0, 0, 1.0])); H /= np.linalg.norm(H)
spec = np.power(np.clip(dx * H[0] + dy * H[1] + dz * H[2], 0, 1), 90) * 0.6
out = out + spec[..., None]

# reflexo largo e suave no topo (verniz)
gloss_c = (cx - 0.18 * r, cy - 0.42 * r)
gx, gy = (xx - gloss_c[0]) / (0.62 * r), (yy - gloss_c[1]) / (0.38 * r)
g = np.clip(1 - (gx * gx + gy * gy), 0, 1)
gloss = np.power(g, 1.6) * 0.22 * np.clip(1 - (yy - (cy - r)) / (1.1 * r), 0, 1)
out = out + gloss[..., None]

# luz de contorno vermelha embaixo (rim light)
rim = np.power(np.clip(1 - dz, 0, 1), 3) * np.clip(dy, 0, 1) * 0.35
out = out + rim[..., None] * np.array([0.9, 0.15, 0.1])

out = np.clip(out, 0, 1)
alpha = np.where(inside, 1.0, 0.0) * a[..., 3]
# antialias da borda
edge = np.clip((1.0 - np.sqrt(d2)) * r, 0, 1)
alpha = alpha * edge
sphere = Image.fromarray((np.dstack([out, alpha]) * 255).astype(np.uint8), 'RGBA')

def with_shadow(img, size, scale):
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    s = int(size * scale)
    im = img.resize((s, s), Image.LANCZOS)
    # sombra projetada
    sh = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    w, h = s * 0.78, s * 0.16
    cxs, cys = size / 2, (size + s) / 2 + s * 0.02
    d.ellipse([cxs - w / 2, cys - h / 2, cxs + w / 2, cys + h / 2], fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(s * 0.05))
    canvas = Image.alpha_composite(canvas, sh)
    off = (size - s) // 2
    canvas.alpha_composite(im, (off, int(off - s * 0.03)))
    return canvas

BG = (11, 10, 8, 255)
logo = with_shadow(sphere, N, 0.84)
logo.save(f'{OUT}/logo.png')

# ícone (iOS e geral): fundo sumi com brilho vermelho suave atrás
icon = Image.new('RGBA', (N, N), BG)
glow = Image.new('RGBA', (N, N), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse([N * 0.12, N * 0.12, N * 0.88, N * 0.88], fill=(210, 40, 30, 120))
glow = glow.filter(ImageFilter.GaussianBlur(N * 0.08))
icon = Image.alpha_composite(icon, glow)
icon = Image.alpha_composite(icon, with_shadow(sphere, N, 0.74))
icon.convert('RGB').save(f'{OUT}/icon.png')

# Android adaptativo: o desenho precisa caber na zona segura (66%)
with_shadow(sphere, N, 0.58).save(f'{OUT}/android-icon-foreground.png')
bgimg = Image.new('RGBA', (N, N), BG)
bgimg = Image.alpha_composite(bgimg, glow)
bgimg.convert('RGB').save(f'{OUT}/android-icon-background.png')
mono = Image.new('RGBA', (N, N), (0, 0, 0, 0))
m = Image.fromarray(((alpha > 0.5) * 255).astype(np.uint8)).resize((int(N * 0.58),) * 2, Image.LANCZOS)
white = Image.new('RGBA', m.size, (255, 255, 255, 255)); white.putalpha(m)
mono.alpha_composite(white, ((N - m.size[0]) // 2,) * 2)
mono.save(f'{OUT}/android-icon-monochrome.png')

with_shadow(sphere, N, 0.6).save(f'{OUT}/splash-icon.png')
icon.convert('RGB').resize((48, 48), Image.LANCZOS).save(f'{OUT}/favicon.png')
print('ok')

# Camadas para animação: só o desenho gira; luz, brilho e sombra ficam parados.
L_N = 512
def save_small(arr_rgba, name):
    Image.fromarray((np.clip(arr_rgba, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((L_N, L_N), Image.LANCZOS).save(f'{OUT}/{name}')
save_small(np.dstack([rgb, alpha]), 'logo-pattern.png')
dark = np.clip(1 - shade, 0, 1) * alpha
save_small(np.dstack([np.zeros_like(rgb), dark]), 'logo-shade.png')
lum = np.clip(spec + gloss, 0, 1)
hl_a = np.clip(lum + rim, 0, 1) * alpha
col = np.where(hl_a[..., None] > 0, (np.ones_like(rgb) * lum[..., None] + rim[..., None] * np.array([0.9, 0.15, 0.1])) / np.maximum(hl_a[..., None], 1e-6), 0)
save_small(np.dstack([np.clip(col, 0, 1), hl_a]), 'logo-light.png')
print('camadas ok')
