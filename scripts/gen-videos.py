"""Gera src/data/videos.ts a partir de videos.json (busca) + overrides.json (escolhas revisadas à mão)."""
import json, re, sys
CJK = re.compile(r'[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]+')
videos = json.load(open(sys.argv[1]))
over = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}
videos.update(over)
out = ['export interface VideoRef {', '  id: string;', '  title: string;', '  channel: string;', '  views: number;', '  seconds: number;', '  short: boolean;', '}', '',
       '/** Um vídeo educativo por técnica (até 10 min, Shorts de preferência), escolhido por visualizações e revisado à mão. */',
       'export const VIDEOS: Record<string, VideoRef> = {']
for k in sorted(videos):
    v = videos[k]
    if not v:
        continue
    out.append(f"  '{k}': {json.dumps({'id': v['id'], 'title': re.sub(r'^\s*/\s*', '', CJK.sub('', v['title'])).strip(), 'channel': v.get('channel', ''), 'views': v['views'], 'seconds': v['seconds'], 'short': v['short']}, ensure_ascii=False)},")
out.append('};')
open('src/data/videos.ts', 'w').write('\n'.join(out) + '\n')
print(len([v for v in videos.values() if v]), 'vídeos')
