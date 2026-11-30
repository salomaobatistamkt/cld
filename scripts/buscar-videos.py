"""Busca no YouTube um vídeo educativo por técnica.

Prioridade: Short (<=3 min) bem visto e com título relevante; senão vídeo <=10 min.
Saída: videos.json {id: {...}}
"""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request

SP = sys.argv[1] if len(sys.argv) > 1 else '.'
TECHS = json.load(open(f'{SP}/techs.json'))
OUT = f'{SP}/videos.json'
try:
    RESULT = json.load(open(OUT))
except Exception:
    RESULT = {}

UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9'}

# consultas melhores para técnicas genéricas
QUERY = {
    'postura-base': 'bjj stance base fundamentals',
    'ukemi': 'bjj breakfall ukemi',
    'camarao': 'bjj shrimp hip escape',
    'technical-standup': 'bjj technical stand up',
    'pegada-gola-manga': 'bjj collar sleeve grip',
    'puxar-guarda': 'bjj guard pull',
    'quebra-postura': 'bjj closed guard posture break',
    'recompor-guarda': 'bjj guard retention',
    'postura-guarda': 'bjj posture in closed guard',
    'abrir-guarda-em-pe': 'bjj standing closed guard break',
    'abrir-guarda-joelhos': 'bjj kneeling closed guard break',
    'meia-guarda-por-cima': 'bjj top half guard',
    'defesa-triangulo': 'bjj triangle defense',
    'defesa-armlock': 'bjj armbar defense',
    'defesa-guilhotina': 'bjj guillotine defense',
    'defesa-mata-leao': 'bjj rear naked choke defense',
    'tartaruga-ataque': 'bjj turtle attack back take',
    'fuga-para-joelhos': 'bjj side control escape to knees',
    'estrangulamento-ombro': 'bjj shoulder choke from mount',
    'technical-standup': 'technical stand up jiu jitsu how to',
    'sprawl': 'how to sprawl bjj wrestling',
    'triangulo': 'triangle choke from closed guard bjj how to',
    'cem-quilos': 'side control pin how to hold bjj',
    'montada': 'how to maintain mount bjj',
    'joelho-barriga': 'knee on belly how to bjj',
    'guarda-fechada': 'closed guard basics bjj attacks',
    'guarda-sentada': 'seated guard basics bjj sweep',
    'meia-guarda': 'half guard basics bottom bjj',
    'kesa-gatame': 'kesa gatame scarf hold how to',
    'crucifixo': 'crucifix position bjj how to',
    'guarda-alta': 'high guard rubber guard bjj how to',
    'body-triangle': 'body triangle back control bjj how to',
    'loop-choke': 'loop choke how to bjj',
    'kneebar': 'kneebar how to bjj',
    'toe-hold': 'toe hold how to bjj',
    'passagem-por-baixo': 'double under pass how to bjj',
    'meia-guarda-por-cima': 'half guard top pressure pass bjj',
    'raspagem-pendulo': 'flower sweep closed guard how to',
    'raspagem-tesoura': 'scissor sweep closed guard how to',
    'fuga-kesa': 'scarf hold kesa gatame escape bjj',
    'fuga-montada-cotovelo': 'elbow knee escape mount bjj',
    'kimura-guarda': 'kimura from closed guard how to',
    'armlock-kesa': 'armbar from scarf hold kesa gatame',
    'raspagem-gancho-meia': 'half butterfly sweep bjj',
    'heel-hook': 'heel hook how to finish bjj',
    'estrangulamento-norte-sul': 'north south choke how to',
    'guarda-fechada': 'closed guard attacks basics bjj',
}

def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def parse_count(txt):
    if not txt:
        return 0
    t = txt.replace(',', '').lower()
    m = re.search(r'([\d.]+)\s*([kmb]?)', t)
    if not m:
        return 0
    n = float(m.group(1))
    return int(n * {'': 1, 'k': 1e3, 'm': 1e6, 'b': 1e9}[m.group(2)])

def parse_len(txt):
    if not txt:
        return None
    parts = [int(p) for p in txt.split(':')]
    s = 0
    for p in parts:
        s = s * 60 + p
    return s

def walk(o, key, out):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                out.append(v)
            walk(v, key, out)
    elif isinstance(o, list):
        for v in o:
            walk(v, key, out)

def search(q):
    url = 'https://www.youtube.com/results?' + urllib.parse.urlencode({'search_query': q})
    for attempt in range(3):
        try:
            html = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode('utf-8', 'ignore')
            break
        except Exception as e:
            time.sleep(3)
    else:
        return []
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html, re.S)
    if not m:
        return []
    data = json.loads(m.group(1))
    items = []
    vr = []
    walk(data, 'videoRenderer', vr)
    for v in vr:
        try:
            items.append({
                'id': v['videoId'],
                'title': ''.join(r['text'] for r in v['title']['runs']),
                'channel': v.get('ownerText', {}).get('runs', [{}])[0].get('text', ''),
                'views': parse_count(v.get('viewCountText', {}).get('simpleText', '')),
                'seconds': parse_len(v.get('lengthText', {}).get('simpleText')),
                'short': False,
            })
        except Exception:
            pass
    sl = []
    walk(data, 'shortsLockupViewModel', sl)
    for v in sl:
        try:
            vid = v['onTap']['innertubeCommand']['reelWatchEndpoint']['videoId']
            title = v['overlayMetadata']['primaryText']['content']
            views = parse_count(v['overlayMetadata'].get('secondaryText', {}).get('content', ''))
            items.append({'id': vid, 'title': title, 'channel': '', 'views': views, 'seconds': 60, 'short': True})
        except Exception:
            pass
    return items

STOP = {'bjj', 'from', 'the', 'guard', 'de', 'da', 'do', 'a', 'o'}

def keywords(t):
    kws = set()
    for name in [t['en'], t['name'], *t['syn']]:
        n = norm(name)
        if len(n) >= 4:
            kws.add(n)
    return kws

def relevant(item, t):
    title = norm(item['title'])
    return any(k in title for k in keywords(t))

BAD = re.compile(r'(savage|khabib|derrick|larry wheels|valentina|shevchenko|ufc\d*|never use|doesn.?t work|ruined|disrespectful|nasty|brutal|insane|crazy|tournament|world champion|summer training|\bvs\b|\bko\b|\bmma\b|fight night|knockout|highlights?|compilation|reaction|vlog|funny|fail|street|sparring|rolling|competition|\bmatch\b)', re.I)

def embeddable(vid):
    url = 'https://www.youtube.com/oembed?' + urllib.parse.urlencode({'url': f'https://www.youtube.com/watch?v={vid}', 'format': 'json'})
    try:
        urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20).read()
        return True
    except Exception:
        return False

def pick(t):
    q = QUERY.get(t['id'], f"{t['en']} bjj")
    cands = []
    for query in [q + ' shorts', q + (' ' if 'how to' in q else ' how to')]:
        cands += search(query)
        time.sleep(0.6)
    seen = set()
    good = []
    for c in cands:
        if c['id'] in seen:
            continue
        seen.add(c['id'])
        if BAD.search(c['title']):
            continue
        if c['seconds'] is None or c['seconds'] > 600 or c['seconds'] < 15:
            continue
        if c['views'] < 20000:
            continue
        title = norm(c['title'])
        esc = re.search(r'(escape|defen|counter|survive|get out)', title)
        if t['kind'] in ('fuga', 'defesa') and not esc:
            continue
        if t['kind'] not in ('fuga', 'defesa') and esc:
            continue
        rel = relevant(c, t) or (t['id'] in QUERY and any(w in norm(c['title']) for w in norm(QUERY[t['id']]).split() if len(w) > 4 and w not in ('basics','guard','bottom')))
        if not rel:
            continue
        good.append(c)
    # pontuação: views, bônus para short
    EDU = re.compile(r'(how|tutorial|technique|detail|tip|step|beginner|basics|learn|guide|fundamental|setup|finish|escape|defen|tecnica|aprenda)', re.I)
    good.sort(key=lambda c: c['views'] * (1.5 if c['short'] or (c['seconds'] or 999) <= 180 else 1) * (1.4 if EDU.search(c['title']) else 1), reverse=True)
    for c in good[:5]:
        if embeddable(c['id']):
            return c
    return None

for i, t in enumerate(TECHS):
    if t['id'] in RESULT and RESULT[t['id']]:
        continue
    c = pick(t)
    RESULT[t['id']] = c
    print(f"{i+1:3}/{len(TECHS)} {t['id']:28} -> " + (f"{'SHORT' if c['short'] else c['seconds']}s {c['views']:>9} | {c['title'][:70]}" if c else 'NADA'), flush=True)
    json.dump(RESULT, open(OUT, 'w'), ensure_ascii=False, indent=1)
