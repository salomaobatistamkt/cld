// Grava um vídeo MP4 da animação 3D. Uso: npx tsx scripts/record.ts anim.json saida.mp4 segundos "Título"
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { sceneHtml } from '../src/scene/sceneHtml';

const [, , src, out, secs = '12', title = ''] = process.argv;
const anim = JSON.parse(readFileSync(src, 'utf8'));
const FPS = 30;
const W = 540;
const H = 720;
const dir = out.replace(/\.mp4$/, '_frames');
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
let html = sceneHtml(anim).replace('<body>', `<body><script>window.MANUAL=true;window.SPIN=0.35;</script><div style="position:absolute;top:30px;left:0;right:0;text-align:center;font:700 20px Georgia,serif;color:#1d1a17;pointer-events:none">${title}</div>`);
html = html.replace('<div id="hint">↻ arraste para girar 360°</div>', '');
const tmp = out.replace(/\.mp4$/, '.html');
writeFileSync(tmp, html);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto('file://' + tmp);
  await p.waitForTimeout(500);
  const n = Math.round(Number(secs) * FPS);
  for (let i = 0; i < n; i++) {
    await p.evaluate((dt) => (window as any).step(dt), 1 / FPS);
    await p.screenshot({ path: `${dir}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 88 });
  }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
  rmSync(dir, { recursive: true, force: true });
  console.log('ok', out);
})();
