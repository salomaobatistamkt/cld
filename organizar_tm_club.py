#!/usr/bin/env python3
"""
Organiza as videoaulas do TM Club baixadas da Panda Video.

Uso:
  python3 organizar_tm_club.py              # ENSAIO: gera ~/TM Club/plano_organizacao.csv e mostra resumo
  python3 organizar_tm_club.py --executar   # executa o plano (lido do CSV) e gera o RELATORIO_ORGANIZACAO.md

O --executar segue exatamente o CSV do ensaio. Se quiser corrigir algum pareamento
"CONFERIR", edite a coluna "origem" no CSV antes de executar.
Nenhum vídeo é apagado: só move ou copia. Arquivos que não são vídeo nunca são tocados.
"""
import argparse
import bisect
import csv
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from collections import defaultdict, OrderedDict
from difflib import SequenceMatcher
from pathlib import Path

VIDEO_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi"}
TOLERANCIA = 3.0          # segundos
MARGEM_EMPATE = 0.05      # diferença de pontuação abaixo disso = empate -> CONFERIR
LIMIAR_TITULO_PARECIDO = 0.30  # títulos parecidos o bastante para assumir que é o mesmo vídeo
INVALIDOS = re.compile(r'[/\\:*?"<>|]')
COPIA_RE = re.compile(r"^(?P<base>.*) \((?P<n>\d+)\)$")
STOP = {"a", "o", "e", "de", "da", "do", "das", "dos", "para", "pra", "com", "em", "no", "na",
        "nos", "nas", "um", "uma", "que", "seu", "sua", "seus", "suas", "os", "as", "por", "se",
        "ao", "voce", "mais", "como", "pt"}
RUIDO_ARQUIVO = {"mp4", "mov", "m4v", "mkv", "webm", "avi", "720p", "1080p", "480p", "360p",
                 "540p", "gravacao", "tela", "video", "final", "copy", "copia", "as", "de"}
CAMPOS = ["acao", "status", "origem", "destino", "trilha", "curso", "modulo", "aula_n", "titulo",
          "duracao_tabela", "duracao_arquivo", "diferenca_s", "similaridade", "observacao"]


# ---------------------------------------------------------------- utilidades
def dur_para_seg(txt):
    seg = 0
    for parte in txt.strip().split(":"):
        seg = seg * 60 + int(parte)
    return seg


def fmt(seg):
    if seg is None:
        return ""
    seg = int(round(seg))
    h, r = divmod(seg, 3600)
    m, s = divmod(r, 60)
    return f"{h:d}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"


def limpar_nome(txt):
    txt = INVALIDOS.sub("", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt.rstrip(". ") or "sem_nome"


def normalizar(txt):
    txt = unicodedata.normalize("NFKD", txt)
    txt = "".join(c for c in txt if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", " ", txt).strip()


def tokens_titulo(titulo):
    return [t for t in normalizar(titulo).split() if t not in STOP and len(t) > 1]


def tokens_arquivo(nome):
    out = []
    for t in normalizar(nome).split():
        if t in RUIDO_ARQUIVO or t.isdigit() or re.fullmatch(r"\d+(mov|mp4|p)", t):
            continue
        out.append(t)
    return out


def similaridade(titulo, nome_arquivo):
    tt = tokens_titulo(titulo)
    ft = tokens_arquivo(Path(nome_arquivo).stem)
    if not tt or not ft:
        return 0.0
    fset = set(ft)
    acertos = 0
    for t in tt:
        if t in fset or (len(t) >= 4 and any(f.startswith(t[:4]) and len(f) >= 4 for f in fset)):
            acertos += 1
    cobertura = acertos / len(tt)
    razao = SequenceMatcher(None, " ".join(tt), " ".join(ft)).ratio()
    return round(0.7 * cobertura + 0.3 * razao, 4)


def similaridade_titulos(a, b):
    ta, tb = set(tokens_titulo(a)), set(tokens_titulo(b))
    jac = len(ta & tb) / len(ta | tb) if ta | tb else 0.0
    return 0.7 * jac + 0.3 * SequenceMatcher(None, normalizar(a), normalizar(b)).ratio()


def duracao_real(caminho):
    for args in (["-show_entries", "format=duration"], ["-select_streams", "v:0", "-show_entries", "stream=duration"]):
        try:
            r = subprocess.run(["ffprobe", "-v", "error", *args, "-of", "default=nw=1:nk=1", str(caminho)],
                               capture_output=True, text=True, timeout=120)
            v = r.stdout.strip().splitlines()
            if v and v[0] not in ("", "N/A"):
                return float(v[0])
        except (subprocess.TimeoutExpired, ValueError):
            pass
    return None


# ---------------------------------------------------------------- leitura
def ler_aulas(tsv):
    aulas = []
    with open(tsv, encoding="utf-8-sig", newline="") as f:
        for i, row in enumerate(csv.DictReader(f, delimiter="\t")):
            if not row.get("titulo"):
                continue
            a = {k: (v or "").strip() for k, v in row.items()}
            a["id"] = i
            a["seg"] = dur_para_seg(a["duracao"])
            pasta = (Path(limpar_nome(a["trilha"]))
                     / f"{int(a['curso_n']):02d} - {limpar_nome(a['curso'])}"
                     / f"{int(a['modulo_n']):02d} - {limpar_nome(a['modulo'])}")
            a["pasta"] = pasta
            a["arquivo_base"] = f"{int(a['aula_n']):02d} - {limpar_nome(a['titulo'])}"
            aulas.append(a)
    return aulas


def listar_videos(origem):
    return sorted([p for p in origem.iterdir() if p.is_file() and p.suffix.lower() in VIDEO_EXT],
                  key=lambda p: p.name.lower())


# ---------------------------------------------------------------- pareamento
def hungaro(custo):
    """Atribuição de custo mínimo numa matriz quadrada n x n. Retorna lista: linha -> coluna."""
    n = len(custo)
    INF = float("inf")
    u, v = [0.0] * (n + 1), [0.0] * (n + 1)
    p, way = [0] * (n + 1), [0] * (n + 1)
    for i in range(1, n + 1):
        p[0] = i
        j0 = 0
        minv = [INF] * (n + 1)
        usado = [False] * (n + 1)
        while True:
            usado[j0] = True
            i0, delta, j1 = p[j0], INF, 0
            for j in range(1, n + 1):
                if not usado[j]:
                    cur = custo[i0 - 1][j - 1] - u[i0] - v[j]
                    if cur < minv[j]:
                        minv[j], way[j] = cur, j0
                    if minv[j] < delta:
                        delta, j1 = minv[j], j
            for j in range(n + 1):
                if usado[j]:
                    u[p[j]] += delta
                    v[j] -= delta
                else:
                    minv[j] -= delta
            j0 = j1
            if p[j0] == 0:
                break
        while j0:
            j1 = way[j0]
            p[j0] = p[j1]
            j0 = j1
    linha_col = [0] * n
    for j in range(1, n + 1):
        if p[j]:
            linha_col[p[j] - 1] = j - 1
    return linha_col


def parear(grupos, arquivos, info, proibido=None):
    """Pareamento 1-para-1 grupo<->arquivo maximizando: nº de pares (prioridade) + semelhança de nome
    - diferença de duração. Retorna ({grupo_idx: arquivo_idx}, valor_total)."""
    G, F = len(grupos), len(arquivos)
    n = max(G, F)
    ganho = [[0.0] * n for _ in range(n)]
    for gi, g in enumerate(grupos):
        for fi, f in enumerate(arquivos):
            d = abs(info[f]["dur"] - g["seg"])
            if d <= TOLERANCIA and (gi, fi) != proibido:
                ganho[gi][fi] = 10.0 + g["sim"][f] - 0.05 * (d / TOLERANCIA)
    col = hungaro([[-x for x in linha] for linha in ganho])
    pares = {gi: col[gi] for gi in range(G) if col[gi] < F and ganho[gi][col[gi]] > 0}
    return pares, sum(ganho[gi][fi] for gi, fi in pares.items())


def resolver_componente(grupos, arquivos, info):
    """Retorna {grupo_idx: (arquivo|None, conferir, obs)}."""
    for g in grupos:
        g["sim"] = {f: similaridade(g["titulo"], f.name) for f in arquivos}
    pares, total = parear(grupos, arquivos, info)
    res = {}
    for gi, fi in pares.items():
        obs, conferir = [], False
        # existe outro pareamento quase tão bom em que este grupo NÃO recebe este arquivo?
        _, alt = parear(grupos, arquivos, info, proibido=(gi, fi))
        if total - alt < MARGEM_EMPATE:
            conferir = True
            obs.append("empate: outro arquivo com duração compatível e nome igualmente parecido")
        res[gi] = (arquivos[fi], conferir, obs)
    # grupos sem arquivo: compartilham vídeo de aula com título parecido (ex.: mesmo vídeo em 2 lugares)
    for gi, g in enumerate(grupos):
        if gi in res:
            continue
        melhor, melhor_s = None, 0.0
        for gj, (f, _, _) in list(res.items()):
            if f is not None and abs(info[f]["dur"] - g["seg"]) <= TOLERANCIA:
                s = similaridade_titulos(g["titulo"], grupos[gj]["titulo"])
                if s > melhor_s:
                    melhor, melhor_s = gj, s
        if melhor is not None and melhor_s >= LIMIAR_TITULO_PARECIDO:
            f = res[melhor][0]
            res[gi] = (f, True, [f"mesmo vídeo de \"{grupos[melhor]['titulo']}\" (títulos parecidos, duração igual)"])
        else:
            res[gi] = (None, True, ["havia vídeo de duração compatível, mas ele foi pareado com outra aula"])
    return res


def montar_plano(aulas, videos, destino):
    info = {}
    print(f"Lendo duração de {len(videos)} vídeo(s) com ffprobe...", flush=True)
    for n, v in enumerate(videos, 1):
        info[v] = {"dur": duracao_real(v)}
        if n % 20 == 0:
            print(f"  {n}/{len(videos)}", flush=True)

    linhas = []
    dup_dir = destino / "_duplicados"
    ni_dir = destino / "_nao_identificados"

    # 1) cópias " (1)", " (2)"...
    grupos_copia = defaultdict(list)
    for v in videos:
        m = COPIA_RE.match(v.stem)
        base, n = (m["base"], int(m["n"])) if m else (v.stem, 0)
        grupos_copia[(base, v.suffix.lower())].append((n, v))
    candidatos = []
    for membros in grupos_copia.values():
        membros.sort(key=lambda x: x[0])
        principal = membros[0][1]
        candidatos.append(principal)
        for n, v in membros[1:]:
            dp, dv = info[principal]["dur"], info[v]["dur"]
            if dp is not None and dv is not None and abs(dp - dv) > 1.0:
                candidatos.append(v)
                info[v]["obs"] = f"tem ' ({n})' no nome mas a duração difere de '{principal.name}'; tratado como vídeo distinto"
            else:
                linhas.append({"acao": "DUPLICADO", "status": "OK", "origem": str(v),
                               "destino": str(dup_dir / v.name), "duracao_arquivo": fmt(dv),
                               "observacao": f"cópia de {principal.name}"})

    # 2) vídeos sem duração legível
    validos = []
    for v in candidatos:
        if info[v]["dur"] is None:
            linhas.append({"acao": "NAO_IDENTIFICADO", "status": "OK", "origem": str(v),
                           "destino": str(ni_dir / v.name), "observacao": "ffprobe não conseguiu ler a duração"})
        else:
            validos.append(v)

    # 3) agrupa aulas de título idêntico e mesma duração (= um único vídeo usado em vários lugares)
    grupos = []
    for a in sorted(aulas, key=lambda a: a["seg"]):
        chave = normalizar(a["titulo"])
        for g in grupos:
            if g["chave"] == chave and abs(g["seg"] - a["seg"]) <= TOLERANCIA:
                g["aulas"].append(a)
                break
        else:
            grupos.append({"chave": chave, "titulo": a["titulo"], "seg": a["seg"], "aulas": [a]})

    # 4) componentes conectados grupo<->arquivo (|dif| <= 3 s), resolvidos separadamente
    pai = {}

    def achar(x):
        pai.setdefault(x, x)
        while pai[x] != x:
            pai[x] = pai[pai[x]]
            x = pai[x]
        return x

    validos_ord = sorted(validos, key=lambda v: info[v]["dur"])
    durs = [info[v]["dur"] for v in validos_ord]
    for gi, g in enumerate(grupos):
        achar(("G", gi))
        lo = bisect.bisect_left(durs, g["seg"] - TOLERANCIA)
        hi = bisect.bisect_right(durs, g["seg"] + TOLERANCIA)
        for v in validos_ord[lo:hi]:
            pai[achar(("G", gi))] = achar(("F", v))
    comp = defaultdict(lambda: ([], []))
    for gi in range(len(grupos)):
        comp[achar(("G", gi))][0].append(gi)
    for v in validos:
        if ("F", v) in pai:
            comp[achar(("F", v))][1].append(v)

    escolha = {}       # aula_id -> (arquivo, conferir, obs)
    sem_video_obs = {}
    usados = set()
    for c_gis, c_arqs in comp.values():
        if not c_arqs:
            continue
        r = resolver_componente([grupos[gi] for gi in c_gis], c_arqs, info)
        for k, (f, conf, obs) in r.items():
            g = grupos[c_gis[k]]
            if len(g["aulas"]) > 1 and f is not None:
                obs = obs + ["mesmo vídeo usado em outra(s) aula(s) de mesmo título (cópia)"]
            for a in g["aulas"]:
                if f is None:
                    sem_video_obs[a["id"]] = "; ".join(obs)
                else:
                    escolha[a["id"]] = (f, conf, "; ".join(obs))
            if f is not None:
                usados.add(f)

    # 5) linhas das aulas (copiar para todas menos a última; mover para a última)
    por_arquivo = defaultdict(list)
    for a in aulas:
        if a["id"] in escolha:
            por_arquivo[escolha[a["id"]][0]].append(a["id"])
    destinos_vistos = set()
    for a in aulas:
        base = {"trilha": a["trilha"], "curso": f"{int(a['curso_n']):02d} - {a['curso']}",
                "modulo": f"{int(a['modulo_n']):02d} - {a['modulo']}", "aula_n": a["aula_n"],
                "titulo": a["titulo"], "duracao_tabela": a["duracao"]}
        if a["id"] not in escolha:
            linhas.append({**base, "acao": "SEM_VIDEO", "status": "FALTANDO", "origem": "", "destino": "",
                           "observacao": sem_video_obs.get(a["id"], "nenhum vídeo com duração até 3 s de diferença")})
            continue
        f, conferir, obs = escolha[a["id"]]
        if info[f].get("obs"):
            obs = "; ".join(x for x in (obs, info[f]["obs"]) if x)
        dest = destino / a["pasta"] / (a["arquivo_base"] + f.suffix.lower())
        if str(dest).lower() in destinos_vistos:
            dest = dest.with_name(f"{dest.stem} (linha {a['id'] + 2}){dest.suffix}")
        destinos_vistos.add(str(dest).lower())
        ultimo = por_arquivo[f][-1] == a["id"]
        linhas.append({**base, "acao": "MOVER" if ultimo else "COPIAR",
                       "status": "CONFERIR" if conferir else "OK", "origem": str(f), "destino": str(dest),
                       "duracao_arquivo": fmt(info[f]["dur"]),
                       "diferenca_s": f"{abs(info[f]['dur'] - a['seg']):.1f}",
                       "similaridade": f"{similaridade(a['titulo'], f.name):.2f}", "observacao": obs})

    # 6) vídeos que não casaram com nenhuma aula
    for v in validos:
        if v not in usados:
            linhas.append({"acao": "NAO_IDENTIFICADO", "status": "OK", "origem": str(v),
                           "destino": str(ni_dir / v.name), "duracao_arquivo": fmt(info[v]["dur"]),
                           "observacao": info[v].get("obs", "nenhuma aula com duração compatível (ou aula já pareada com outro arquivo)")})
    return linhas


# ---------------------------------------------------------------- saída
def salvar_csv(linhas, caminho):
    caminho.parent.mkdir(parents=True, exist_ok=True)
    with open(caminho, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=CAMPOS, delimiter=";")
        w.writeheader()
        for l in linhas:
            w.writerow({k: l.get(k, "") for k in CAMPOS})


def ler_csv(caminho):
    with open(caminho, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, delimiter=";"))


def contagens(linhas):
    por_curso = OrderedDict()
    for l in linhas:
        if l["acao"] in ("MOVER", "COPIAR", "SEM_VIDEO"):
            chave = (l["trilha"], l["curso"])
            c = por_curso.setdefault(chave, {"total": 0, "ok": 0})
            c["total"] += 1
            if l["acao"] != "SEM_VIDEO":
                c["ok"] += 1
    return por_curso


def resumo(linhas):
    from collections import Counter
    acoes = Counter(l["acao"] for l in linhas)
    conferir = [l for l in linhas if l.get("status") == "CONFERIR"]
    faltando = [l for l in linhas if l["acao"] == "SEM_VIDEO"]
    print("\n================ RESUMO DO ENSAIO ================")
    print(f"Aulas com vídeo encontrado : {acoes['MOVER'] + acoes['COPIAR']}  "
          f"(mover: {acoes['MOVER']}, cópias p/ aulas que reutilizam vídeo: {acoes['COPIAR']})")
    print(f"Aulas SEM vídeo            : {acoes['SEM_VIDEO']}")
    print(f"Pareamentos a CONFERIR     : {len(conferir)}")
    print(f"-> _duplicados             : {acoes['DUPLICADO']}")
    print(f"-> _nao_identificados      : {acoes['NAO_IDENTIFICADO']}")
    print("\nPor trilha / curso (aulas com vídeo / total):")
    for (t, c), v in contagens(linhas).items():
        print(f"  {t} / {c}: {v['ok']}/{v['total']}")
    if faltando:
        print("\nAulas sem vídeo:")
        for l in faltando:
            print(f"  - [{l['duracao_tabela']}] {l['trilha']} > {l['curso']} > aula {l['aula_n']}: {l['titulo']}")
    if conferir:
        print("\nCONFERIR:")
        for l in conferir:
            print(f"  - {l['titulo']} [{l['duracao_tabela']}] <- {Path(l['origem']).name} ({l['duracao_arquivo']}) | {l['observacao']}")
    print("==================================================")


def executar(linhas):
    resultado = []
    ordem = {"COPIAR": 0, "MOVER": 1, "DUPLICADO": 2, "NAO_IDENTIFICADO": 3}
    for l in sorted([l for l in linhas if l["acao"] in ordem], key=lambda l: ordem[l["acao"]]):
        o, d = Path(l["origem"]), Path(l["destino"])
        if o.suffix.lower() not in VIDEO_EXT:
            resultado.append((l, "IGNORADO: origem não é vídeo"))
            continue
        if not o.exists():
            resultado.append((l, "ERRO: origem não encontrada"))
            continue
        if d.exists():
            resultado.append((l, "IGNORADO: destino já existe"))
            continue
        d.parent.mkdir(parents=True, exist_ok=True)
        try:
            if l["acao"] == "COPIAR":
                shutil.copy2(o, d)
                if d.stat().st_size != o.stat().st_size:
                    resultado.append((l, "ERRO: cópia com tamanho diferente"))
                    continue
            else:
                shutil.move(str(o), str(d))
            resultado.append((l, "FEITO"))
        except OSError as e:
            resultado.append((l, f"ERRO: {e}"))
    return resultado


def relatorio(linhas, resultado, caminho):
    status = {(r[0]["acao"], r[0]["origem"], r[0]["destino"]): r[1] for r in resultado}
    st = lambda l: status.get((l["acao"], l["origem"], l["destino"]), "")
    feitos = [l for l in linhas if l["acao"] in ("MOVER", "COPIAR") and st(l) == "FEITO"]
    out = ["# Relatório de organização — TM Club", ""]
    total_aulas = sum(1 for l in linhas if l["acao"] in ("MOVER", "COPIAR", "SEM_VIDEO"))
    out += [f"- Aulas na tabela: **{total_aulas}**",
            f"- Aulas organizadas: **{len(feitos)}**",
            f"- Aulas sem vídeo: **{sum(1 for l in linhas if l['acao'] == 'SEM_VIDEO')}**",
            f"- Pareamentos a conferir: **{sum(1 for l in linhas if l.get('status') == 'CONFERIR')}**", ""]
    out += ["## Aulas organizadas por trilha / curso", "", "| Trilha | Curso | Organizadas | Total |", "|---|---|---:|---:|"]
    cont = OrderedDict()
    for l in linhas:
        if l["acao"] in ("MOVER", "COPIAR", "SEM_VIDEO"):
            c = cont.setdefault((l["trilha"], l["curso"]), [0, 0])
            c[1] += 1
            if l in feitos:
                c[0] += 1
    for (t, c), (ok, tot) in cont.items():
        out.append(f"| {t} | {c} | {ok} | {tot} |")

    out += ["", "## Aulas SEM vídeo encontrado", ""]
    falt = [l for l in linhas if l["acao"] == "SEM_VIDEO"]
    out += [f"- **{l['titulo']}** ({l['duracao_tabela']}) — {l['trilha']} › {l['curso']} › {l['modulo']} › aula {l['aula_n']}"
            for l in falt] or ["Nenhuma."]

    out += ["", "## Pareamentos para CONFERIR", ""]
    conf = [l for l in linhas if l.get("status") == "CONFERIR"]
    if conf:
        out += ["| Aula | Duração tabela | Arquivo original | Duração arquivo | Motivo |", "|---|---|---|---|---|"]
        out += [f"| {l['titulo']} | {l['duracao_tabela']} | `{Path(l['origem']).name}` | {l['duracao_arquivo']} | {l['observacao']} |"
                for l in conf]
    else:
        out.append("Nenhum.")

    for titulo, acao in (("_nao_identificados", "NAO_IDENTIFICADO"), ("_duplicados", "DUPLICADO")):
        out += ["", f"## Arquivos em {titulo}", ""]
        itens = [l for l in linhas if l["acao"] == acao]
        out += [f"- `{Path(l['origem']).name}` ({l.get('duracao_arquivo', '')}) — {l['observacao']}"
                + ("" if st(l) == "FEITO" else f" **[{st(l) or 'não executado'}]**") for l in itens] or ["Nenhum."]

    problemas = [r for r in resultado if r[1] != "FEITO"]
    if problemas:
        out += ["", "## Problemas na execução", ""]
        out += [f"- {r[0]['acao']} `{r[0]['origem']}` → `{r[0]['destino']}`: {r[1]}" for r in problemas]
    caminho.write_text("\n".join(out) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--origem", default="~/Downloads")
    ap.add_argument("--destino", default="~/TM Club")
    ap.add_argument("--tsv", default=None, help="padrão: <origem>/aulas_tm_club.tsv")
    ap.add_argument("--executar", action="store_true", help="executa o plano já gerado no CSV")
    args = ap.parse_args()

    origem = Path(args.origem).expanduser()
    destino = Path(args.destino).expanduser()
    plano = destino / "plano_organizacao.csv"

    if args.executar:
        if not plano.exists():
            sys.exit(f"Plano não encontrado: {plano}. Rode primeiro sem --executar (ensaio).")
        linhas = ler_csv(plano)
        resultado = executar(linhas)
        rel = destino / "RELATORIO_ORGANIZACAO.md"
        relatorio(linhas, resultado, rel)
        erros = [r for r in resultado if r[1] != "FEITO"]
        print(f"Concluído: {len(resultado) - len(erros)} operações feitas, {len(erros)} com problema.")
        print(f"Relatório: {rel}")
        return

    if not shutil.which("ffprobe"):
        sys.exit("ffprobe não encontrado. Instale com:  sudo apt install ffmpeg")
    tsv = Path(args.tsv).expanduser() if args.tsv else origem / "aulas_tm_club.tsv"
    aulas = ler_aulas(tsv)
    videos = listar_videos(origem)
    print(f"{len(aulas)} aulas na tabela; {len(videos)} vídeo(s) em {origem}")
    linhas = montar_plano(aulas, videos, destino)
    salvar_csv(linhas, plano)
    resumo(linhas)
    print(f"\nPlano salvo em: {plano}")
    print("Nada foi movido. Revise o plano e, se estiver certo, rode com --executar.")


if __name__ == "__main__":
    main()
