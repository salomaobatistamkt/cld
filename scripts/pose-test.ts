// Renderiza uma animação em vários ângulos para conferir as poses. Uso: npx tsx scripts/pose-test.ts <arquivo.json|id> <saida.png> [modo]
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { ANIMS } from '../src/data/anim3d';
import { sceneHtml } from '../src/scene/sceneHtml';

const [, , src, out, mode = 'aplicar'] = process.argv;
const anim = src.endsWith('.json') ? JSON.parse(readFileSync(src, 'utf8')) : (ANIMS as any)[src][mode];
const html = sceneHtml(anim);
const tmp = out.replace(/\.png$/, '.html');
writeFileSync(tmp, html);
const views: [number, number][] = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [[0, 12], [90, 12], [40, 55]];
const SZ = Number(process.env.SZ || 320);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: SZ, height: SZ } });
  const errs: string[] = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + tmp);
  await p.waitForTimeout(800);
  const shots: Buffer[] = [];
  for (let i = 0; i < anim.frames.length; i++) {
    for (const [az, el] of views) {
      await p.evaluate(([i, az, el]) => { (window as any).SPEED = 0; (window as any).goto(i); (window as any).view(az, el); }, [i, az, el]);
      await p.waitForTimeout(120);
      shots.push(await p.screenshot());
    }
  }
  await b.close();
  if (errs.length) console.log('ERROS', errs);
  // junta em grade: linhas = quadros, colunas = ângulos
  const cols = views.length;
  const rows = anim.frames.length;
  const b2 = await chromium.launch();
  const p2 = await b2.newPage({ viewport: { width: SZ * cols, height: SZ * rows } });
  const imgs = shots.map((s) => `<img src="data:image/png;base64,${s.toString('base64')}" width=${SZ} height=${SZ}>`).join('');
  await p2.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${SZ}px);gap:0">${imgs}</body>`);
  await p2.screenshot({ path: out, fullPage: true });
  await b2.close();
  console.log('ok', out);
})();
