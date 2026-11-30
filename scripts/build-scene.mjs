// Empacota scene/scene.js + three.js num único HTML e gera src/scene/sceneHtml.ts
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

const res = await build({ entryPoints: ['scene/scene.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2019', legalComments: 'none' });
const js = res.outputFiles[0].text;

const css = `html,body{margin:0;height:100%;overflow:hidden;background:#e9e0cc;-webkit-user-select:none;user-select:none;font-family:Georgia,serif}
canvas{display:block}
#ui{position:absolute;left:0;right:0;bottom:0;padding:10px 14px 12px;background:linear-gradient(transparent,rgba(233,224,204,.95) 40%);pointer-events:none}
#cap{color:#1d1a17;font-size:15px;font-weight:600;line-height:1.3;min-height:20px}
#dots{display:flex;gap:5px;margin-top:7px}#dots i{width:7px;height:7px;border-radius:2px;background:#c9bea6;transition:all .35s}#dots i.on{width:20px;background:#b8321f}
#pause{position:absolute;top:10px;right:12px;color:#1d1a17;font:600 12px sans-serif;letter-spacing:1px;opacity:0;transition:opacity .25s;pointer-events:none}
#hint{position:absolute;top:10px;left:12px;color:#7a6f5c;font:600 11px sans-serif;letter-spacing:.5px;pointer-events:none}`;


const tpl = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>${css}</style></head><body>
<div id="hint">↻ arraste para girar 360°</div><div id="pause">❚❚ PAUSADO</div><div id="ui"><div id="cap"></div><div id="dots"></div></div>
<script>window.TECH=__TECH__;</script><script>__JS__</script></body></html>`;

mkdirSync('src/scene', { recursive: true });
writeFileSync(
  'src/scene/sceneHtml.ts',
  `// Gerado por scripts/build-scene.mjs. Não editar à mão.\n/* eslint-disable */\nconst JS = ${JSON.stringify(js)};\nconst TPL = ${JSON.stringify(tpl)};\n\nexport function sceneHtml(tech: unknown): string {\n  return TPL.replace('__TECH__', () => JSON.stringify(tech)).replace('__JS__', () => JS);\n}\n`,
);
console.log('cena:', Math.round(js.length / 1024), 'KB');
