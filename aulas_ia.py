#!/usr/bin/env python3
"""
Transcreve e resume as aulas do TM Club 100% local e gratuito (sem placa de vídeo).

  1) Transcrição: faster-whisper (Whisper otimizado para CPU) -> "<aula>.txt" e "<aula>.srt"
  2) Documento:   modelo local via Ollama                      -> "<aula>.md"
  3) Apostila:    junta todos os .md em "00 - Apostila <Trilha>.md"

Uso:
  ~/.venv-tm/bin/python ~/aulas_ia.py                       # Trilha Vendas, tudo
  ~/.venv-tm/bin/python ~/aulas_ia.py --so-transcrever      # só a etapa 1
  ~/.venv-tm/bin/python ~/aulas_ia.py --trilha "Trilha Marketing e Tráfego"
  ~/.venv-tm/bin/python ~/aulas_ia.py --whisper medium      # transcrição melhor, ~2-3x mais lenta

Pode interromper (Ctrl+C) e rodar de novo: o que já foi feito é pulado.
Os vídeos nunca são alterados; só são criados arquivos .txt/.srt/.md ao lado deles.
"""
import argparse
import functools
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

VIDEO_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi"}
OLLAMA = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434").rstrip("/")
# preferência de modelos, do melhor para o mais leve (usa o primeiro que já existir no servidor)
PREFERIDOS = ["qwen2.5:14b", "qwen3:14b", "gemma3:12b", "qwen2.5:7b", "qwen3:8b", "llama3.1:8b",
              "gemma3:4b", "qwen3:4b", "qwen2.5:3b", "llama3.2:3b"]
PADRAO_SE_NENHUM = "qwen2.5:7b"
PALAVRAS_POR_PARTE = 2200   # aulas longas são resumidas em partes
NUM_CTX = 8192

PROMPT_NOTAS = """Você é um assistente que faz anotações de aulas em português do Brasil.
Abaixo está a PARTE {i} de {n} da transcrição automática da aula "{titulo}".
Faça anotações detalhadas em tópicos: ideias, conceitos, passo a passo, exemplos, números,
ferramentas, scripts/frases de venda citados. Use SOMENTE o que está na transcrição; não invente.
A transcrição pode ter pequenos erros de reconhecimento de fala: corrija palavras óbvias.

TRANSCRIÇÃO:
{texto}
"""

PROMPT_DOC = """Você é um assistente que cria materiais de estudo em português do Brasil.
Com base no conteúdo abaixo (da aula "{titulo}", do curso "{curso}", módulo "{modulo}"),
escreva um documento em Markdown com EXATAMENTE estas seções:

## Resumo
(um parágrafo de 4 a 6 frases)

## Principais ideias
(tópicos)

## Passo a passo / como aplicar
(lista numerada; se a aula não tiver passo a passo, descreva como aplicar o conteúdo)

## Exemplos, números e ferramentas citados
(tópicos; escreva "Nenhum citado." se não houver)

## Frases e scripts para usar
(frases de abordagem, respostas a objeções etc. citadas na aula; "Nenhum citado." se não houver)

## Checklist de ação
(5 a 8 itens no formato "- [ ] ...")

Regras: use SOMENTE informações do conteúdo; não invente dados, números ou nomes.
Não repita o título da aula. Seja claro e prático.

CONTEÚDO:
{texto}
"""


CABECALHO_PROMPT = """%% Prompt usado para escrever o documento de cada aula.
%% Edite à vontade. Linhas começando com %% são comentários e são ignoradas.
%% Marcadores substituídos automaticamente: {titulo} {curso} {modulo} {texto}
%% ({texto} é o conteúdo da aula; se você apagá-lo, o conteúdo vai no final.)
%% Para voltar ao prompt original, apague este arquivo.
"""


def carregar_prompt(pasta):
    arq = pasta / "prompt_documento.txt"
    if not arq.exists():
        arq.write_text(CABECALHO_PROMPT + "\n" + PROMPT_DOC, encoding="utf-8")
        log(f"Prompt salvo em: {arq} (edite para mudar o formato dos documentos)")
    linhas = [l for l in arq.read_text(encoding="utf-8").splitlines() if not l.lstrip().startswith("%%")]
    modelo = "\n".join(linhas).strip()
    if "{texto}" not in modelo:
        modelo += "\n\nCONTEÚDO:\n{texto}"
    return modelo


def preencher(modelo, **campos):
    for k, v in campos.items():
        modelo = modelo.replace("{" + k + "}", v)
    return modelo


@functools.lru_cache(maxsize=None)
def duracao(p):
    import subprocess
    try:
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                            "-of", "default=nw=1:nk=1", str(p)], capture_output=True, text=True, timeout=60)
        return float(r.stdout.strip())
    except (ValueError, OSError, subprocess.TimeoutExpired):
        return 0.0


# ---------------------------------------------------------------- utilidades
LOG_ARQ = None   # arquivo de registro (para saber onde parou, mesmo se o PC travar)


def log(msg):
    linha = time.strftime("[%H:%M:%S] ") + msg
    print(linha, flush=True)
    if LOG_ARQ:
        try:
            with open(LOG_ARQ, "a", encoding="utf-8") as f:
                f.write(time.strftime("%Y-%m-%d ") + linha + "\n")
                f.flush()
                os.fsync(f.fileno())
        except OSError:
            pass


def fmt_tempo(seg):
    seg = int(seg)
    h, r = divmod(seg, 3600)
    m, s = divmod(r, 60)
    return f"{h}h{m:02d}min" if h else f"{m}min{s:02d}s"


def srt_ts(t):
    ms = int(round(t * 1000))
    h, r = divmod(ms, 3_600_000)
    m, r = divmod(r, 60_000)
    s, ms = divmod(r, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def impressao_digital(p):
    """Identifica cópias idênticas do mesmo vídeo sem ler o arquivo inteiro."""
    h = hashlib.sha1(str(p.stat().st_size).encode())
    with open(p, "rb") as f:
        h.update(f.read(2 * 1024 * 1024))
    return h.hexdigest()


def info_aula(video, raiz):
    partes = video.relative_to(raiz).parts
    curso = re.sub(r"^\d+ - ", "", partes[0]) if len(partes) > 2 else ""
    modulo = re.sub(r"^\d+ - ", "", partes[1]) if len(partes) > 2 else ""
    titulo = re.sub(r"^\d+ - ", "", video.stem)
    return curso, modulo, titulo


def memoria_gb():
    try:
        with open("/proc/meminfo") as f:
            for linha in f:
                if linha.startswith("MemTotal:"):
                    return int(linha.split()[1]) / 1024 / 1024
    except OSError:
        pass
    return 8.0


# ---------------------------------------------------------------- etapa 1: transcrição
def carregar_audio(caminho):
    """Lê o áudio com o ffmpeg (mono, 16 kHz). Evita depender da biblioteca PyAV,
    cuja versão 19 é incompatível com o faster-whisper 1.2.1."""
    import subprocess
    import numpy as np
    r = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(caminho), "-vn", "-ac", "1",
                        "-ar", "16000", "-f", "f32le", "-"], capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg não conseguiu ler o áudio: {r.stderr.decode(errors='ignore').strip()[:300]}")
    return np.frombuffer(r.stdout, np.float32)


def transcrever_uma(v, modelo_whisper, threads):
    """Transcreve UM vídeo. Roda num processo separado (--uma-aula), que termina ao final
    e devolve toda a memória ao sistema antes da próxima aula."""
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print("faster-whisper não está instalado. Rode:  ~/.venv-tm/bin/pip install faster-whisper")
        return 2
    try:
        audio = carregar_audio(v)
    except RuntimeError as e:
        print(f"    PULANDO esta aula: {e}")
        return 3
    if audio.size < 16000:
        print("    PULANDO esta aula: vídeo sem áudio.")
        return 3
    modelo = WhisperModel(modelo_whisper, device="cpu", compute_type="int8", cpu_threads=threads)
    segmentos, info = modelo.transcribe(audio, language="pt", vad_filter=True, beam_size=5)
    txt, srt = v.with_suffix(".txt"), v.with_suffix(".srt")
    linhas_srt, paragrafos, atual = [], [], []
    for i, s in enumerate(segmentos, 1):
        texto = s.text.strip()
        if not texto:
            continue
        linhas_srt.append(f"{i}\n{srt_ts(s.start)} --> {srt_ts(s.end)}\n{texto}\n")
        atual.append(texto)
        if len(" ".join(atual)) > 600 and texto.endswith((".", "?", "!")):
            paragrafos.append(" ".join(atual))
            atual = []
        print(f"\r    {fmt_tempo(s.end)} de {fmt_tempo(info.duration)}", end="", flush=True)
    print()
    if atual:
        paragrafos.append(" ".join(atual))
    # grava primeiro em arquivo temporário: se interromper no meio, a aula é refeita
    tmp = v.with_name(v.stem + ".parcial.txt")
    tmp.write_text("\n\n".join(paragrafos) + "\n", encoding="utf-8")
    srt.write_text("\n".join(linhas_srt), encoding="utf-8")
    os.replace(tmp, txt)
    return 0


def transcrever_todos(videos, modelo_whisper, threads, pausa):
    import subprocess
    pendentes = [v for v in videos if not v.with_suffix(".txt").exists()]
    if not pendentes:
        log("Transcrição: todas as aulas já estão transcritas.")
        return 0.0
    try:
        import faster_whisper  # noqa: F401  (só confere se está instalado)
    except ImportError:
        sys.exit("faster-whisper não está instalado. Rode:  ~/.venv-tm/bin/pip install faster-whisper")

    # aproveita transcrições de cópias idênticas (vídeo usado em mais de uma aula)
    feitas = {}
    for v in videos:
        if v.with_suffix(".txt").exists():
            try:
                feitas[impressao_digital(v)] = v
            except OSError:
                pass

    log(f"Transcrição: {len(pendentes)} aula(s) pendente(s), UMA POR VEZ, usando {threads} núcleo(s) "
        f"e pausa de {pausa}s entre aulas. (Na 1ª vez o Whisper '{modelo_whisper}' é baixado da internet.)")
    gasto_total = 0.0
    seg_feitos = 0.0
    falhas = []
    for n, v in enumerate(pendentes, 1):
        txt, srt = v.with_suffix(".txt"), v.with_suffix(".srt")
        digital = impressao_digital(v)
        if digital in feitas:
            origem = feitas[digital]
            txt.write_text(origem.with_suffix(".txt").read_text(encoding="utf-8"), encoding="utf-8")
            if origem.with_suffix(".srt").exists():
                srt.write_text(origem.with_suffix(".srt").read_text(encoding="utf-8"), encoding="utf-8")
            log(f"[{n}/{len(pendentes)}] {v.name}: mesma gravação de '{origem.name}', transcrição reaproveitada.")
            continue

        log(f"[{n}/{len(pendentes)}] Transcrevendo: {v.relative_to(v.parents[2]) if len(v.parents) > 2 else v.name}")
        t0 = time.time()
        cmd = [sys.executable, os.path.abspath(__file__), "--uma-aula", str(v),
               "--whisper", modelo_whisper, "--threads", str(threads)]
        codigo = subprocess.run(cmd).returncode
        gasto = time.time() - t0
        if codigo == 0 and txt.exists():
            feitas[digital] = v
            dur = duracao(v)
            seg_feitos += dur
            gasto_total += gasto
            vel = seg_feitos / gasto_total if gasto_total else 0
            restante = sum(duracao(x) for x in pendentes[n:] if not x.with_suffix(".txt").exists())
            log(f"    pronto em {fmt_tempo(gasto)} (vídeo de {fmt_tempo(dur)}; velocidade média {vel:.1f}x; "
                f"faltam ~{fmt_tempo(restante / vel) if vel else '?'})")
        elif codigo == 3:
            falhas.append((v, "sem áudio ou ilegível"))
        else:
            falhas.append((v, f"erro (código {codigo})"))
            log(f"    FALHOU (código {codigo}); seguindo para a próxima aula.")
        if n < len(pendentes) and pausa:
            time.sleep(pausa)
    if falhas:
        log("Aulas que NÃO foram transcritas (rode o mesmo comando de novo para tentar outra vez):")
        for v, motivo in falhas:
            log(f"    - {v.name}: {motivo}")
    return gasto_total


# ---------------------------------------------------------------- etapa 2: documentos
def ollama(caminho, dados=None, timeout=3600):
    req = urllib.request.Request(OLLAMA + caminho, data=json.dumps(dados).encode() if dados is not None else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode()


def listar_modelos():
    try:
        tags = json.loads(ollama("/api/tags", timeout=15))
    except (urllib.error.URLError, OSError) as e:
        sys.exit(f"Não consegui falar com o Ollama em {OLLAMA} ({e}).\n"
                 "Confira se o túnel SSH para o servidor está aberto em outro terminal\n"
                 "e se o endereço passado em --ollama está certo.\n"
                 "(Para só transcrever, sem o Ollama, use --so-transcrever.)")
    return [m["name"] for m in tags.get("models", [])]


def baixar_modelo(modelo):
    log(f"Baixando o modelo '{modelo}' no servidor Ollama (só na 1ª vez, alguns GB)...")
    req = urllib.request.Request(OLLAMA + "/api/pull", data=json.dumps({"name": modelo}).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=None) as r:
        ultimo = ""
        for linha in r:
            ev = json.loads(linha)
            if "error" in ev:
                sys.exit(f"Erro ao baixar o modelo: {ev['error']}")
            st = ev.get("status", "")
            if ev.get("total"):
                st += f" {100 * ev.get('completed', 0) / ev['total']:.0f}%"
            if st != ultimo:
                print(f"\r    {st[:70]:<70}", end="", flush=True)
                ultimo = st
    print()


def escolher_modelo(pedido):
    nomes = listar_modelos()
    tem = lambda m: m in nomes or f"{m}:latest" in nomes
    if pedido:
        if not tem(pedido):
            baixar_modelo(pedido)
        return pedido
    for m in PREFERIDOS:
        if tem(m):
            return m
    log(f"Nenhum modelo conhecido no servidor (tem: {', '.join(nomes) or 'nenhum'}).")
    baixar_modelo(PADRAO_SE_NENHUM)
    return PADRAO_SE_NENHUM


def gerar(modelo, prompt):
    resp = json.loads(ollama("/api/generate", {
        "model": modelo, "prompt": prompt, "stream": False,
        "options": {"num_ctx": NUM_CTX, "temperature": 0.3},
    }))
    texto = resp.get("response", "")
    texto = re.sub(r"(?s)<think>.*?</think>", "", texto)   # modelos que "pensam alto" (ex.: qwen3)
    return texto.strip()


def partes(texto, tamanho):
    palavras = texto.split()
    return [" ".join(palavras[i:i + tamanho]) for i in range(0, len(palavras), tamanho)] or [""]


def documentar_todos(videos, raiz, modelo, prompt_doc):
    pendentes = [v for v in videos if v.with_suffix(".txt").exists() and not v.with_suffix(".md").exists()]
    if not pendentes:
        log("Documentos: nada pendente.")
        return 0.0
    modelo = escolher_modelo(modelo)
    log(f"Modelo usado para os documentos: {modelo} (servidor {OLLAMA})")
    inicio = time.time()
    cache = {}
    for n, v in enumerate(pendentes, 1):
        curso, modulo, titulo = info_aula(v, raiz)
        texto = v.with_suffix(".txt").read_text(encoding="utf-8").strip()
        cab = f"# {titulo}\n\n*{raiz.name} › {curso} › {modulo}*\n\n"
        if len(texto.split()) < 30:
            v.with_suffix(".md").write_text(cab + "> Transcrição vazia ou muito curta (aula sem fala?). Assista ao vídeo.\n",
                                            encoding="utf-8")
            log(f"[{n}/{len(pendentes)}] {v.name}: transcrição curta demais, documento mínimo criado.")
            continue
        chave = hashlib.sha1(texto.encode()).hexdigest()
        log(f"[{n}/{len(pendentes)}] Escrevendo documento: {titulo}")
        t0 = time.time()
        if chave in cache:
            corpo = cache[chave]
        else:
            pedacos = partes(texto, PALAVRAS_POR_PARTE)
            if len(pedacos) > 1:
                notas = []
                for i, p in enumerate(pedacos, 1):
                    log(f"    anotando parte {i}/{len(pedacos)}...")
                    notas.append(gerar(modelo, PROMPT_NOTAS.format(i=i, n=len(pedacos), titulo=titulo, texto=p)))
                base = "\n\n".join(notas)
                # se as anotações ainda forem enormes, encurta antes do documento final
                if len(base.split()) > PALAVRAS_POR_PARTE * 1.5:
                    base = "\n\n".join(gerar(modelo, PROMPT_NOTAS.format(i=i, n=2, titulo=titulo, texto=p))
                                       for i, p in enumerate(partes(base, PALAVRAS_POR_PARTE), 1))
            else:
                base = texto
            corpo = gerar(modelo, preencher(prompt_doc, titulo=titulo, curso=curso, modulo=modulo, texto=base))
            cache[chave] = corpo
        rodape = f"\n\n---\n*Gerado automaticamente a partir da transcrição do vídeo (modelo {modelo} via Ollama). Pode conter imprecisões.*\n"
        tmp = v.with_name(v.stem + ".parcial.md")
        tmp.write_text(cab + corpo + rodape, encoding="utf-8")
        os.replace(tmp, v.with_suffix(".md"))
        log(f"    pronto em {fmt_tempo(time.time() - t0)}")
    return time.time() - inicio


def montar_apostila(videos, raiz):
    docs = [v.with_suffix(".md") for v in videos if v.with_suffix(".md").exists()]
    if not docs:
        return
    saida = raiz / f"00 - Apostila {raiz.name}.md"
    partes_txt = [f"# Apostila — {raiz.name}\n\n{len(docs)} aulas.\n"]
    ultimo_curso = ultimo_mod = None
    for d in docs:
        rel = d.relative_to(raiz).parts
        if len(rel) > 2:
            if rel[0] != ultimo_curso:
                partes_txt.append(f"\n# {rel[0]}\n")
                ultimo_curso, ultimo_mod = rel[0], None
            if rel[1] != ultimo_mod:
                partes_txt.append(f"\n## {rel[1]}\n")
                ultimo_mod = rel[1]
        conteudo = d.read_text(encoding="utf-8")
        conteudo = re.sub(r"^# ", "### ", conteudo, count=1)          # título da aula
        conteudo = re.sub(r"(?m)^## ", "#### ", conteudo)              # seções
        partes_txt.append(conteudo)
    saida.write_text("\n".join(partes_txt), encoding="utf-8")
    log(f"Apostila: {saida}")


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--pasta", default="~/TM Club")
    ap.add_argument("--trilha", default="Trilha Vendas")
    ap.add_argument("--whisper", default="small", help="tiny, base, small (padrão), medium, large-v3-turbo")
    ap.add_argument("--modelo", default=None, help="modelo do Ollama (padrão: o melhor que já estiver instalado no servidor)")
    ap.add_argument("--ollama", default=None, help="endereço do Ollama, ex.: http://127.0.0.1:11435 (túnel SSH para o servidor)")
    ap.add_argument("--so-transcrever", action="store_true")
    ap.add_argument("--limite", type=int, default=0, help="TESTE: processa só as N primeiras aulas e estima o tempo total")
    ap.add_argument("--threads", type=int, default=max(1, (os.cpu_count() or 2) // 2),
                    help="núcleos usados pelo Whisper (padrão: metade dos núcleos do PC)")
    ap.add_argument("--pausa", type=int, default=5, help="segundos de descanso entre uma aula e outra (padrão: 5)")
    ap.add_argument("--uma-aula", default=None, help=argparse.SUPPRESS)   # uso interno
    args = ap.parse_args()

    try:
        os.nice(10)   # prioridade baixa: o PC continua usável enquanto transcreve
    except OSError:
        pass
    if args.uma_aula:
        sys.exit(transcrever_uma(Path(args.uma_aula), args.whisper, args.threads))

    raiz = Path(args.pasta).expanduser() / args.trilha
    if not raiz.is_dir():
        sys.exit(f"Pasta não encontrada: {raiz}")
    global LOG_ARQ
    LOG_ARQ = raiz.parent / "processamento.log"
    videos = sorted(p for p in raiz.rglob("*") if p.is_file() and p.suffix.lower() in VIDEO_EXT)
    global OLLAMA
    if args.ollama:
        OLLAMA = args.ollama.rstrip("/")
    modelo = args.modelo
    log(f"{len(videos)} aulas em {raiz}  |  CPU deste PC: {os.cpu_count()} núcleos, RAM: {memoria_gb():.0f} GB  "
        f"|  registro: {LOG_ARQ}")
    if not args.so_transcrever:
        # confere a conexão com o servidor ANTES de passar horas transcrevendo
        nomes = listar_modelos()
        log(f"Ollama do servidor OK ({OLLAMA}); modelos instalados: {', '.join(nomes) or 'nenhum'}")

    todos = videos
    if args.limite:
        videos = videos[:args.limite]
        log(f"MODO TESTE: só {len(videos)} aula(s).")
    t_transc = transcrever_todos(videos, args.whisper, args.threads, args.pausa)
    if args.so_transcrever:
        log("Transcrição concluída (--so-transcrever).")
        return
    prompt_doc = carregar_prompt(Path(args.pasta).expanduser())
    t_docs = documentar_todos(videos, raiz, modelo, prompt_doc)
    if args.limite:
        seg_teste = sum(duracao(v) for v in videos)
        seg_total = sum(duracao(v) for v in todos)
        if seg_teste > 0 and (t_transc + t_docs) > 0:
            est = (t_transc + t_docs) * seg_total / seg_teste
            log(f"Teste: {fmt_tempo(seg_teste)} de vídeo levou {fmt_tempo(t_transc + t_docs)} "
                f"(transcrição {fmt_tempo(t_transc)}, documento {fmt_tempo(t_docs)}).")
            log(f"ESTIMATIVA para as {len(todos)} aulas ({fmt_tempo(seg_total)} de vídeo): cerca de {fmt_tempo(est)}.")
        for v in videos:
            if v.with_suffix(".md").exists():
                log(f"Veja o resultado: {v.with_suffix('.md')}")
        log("Teste concluído. Para processar tudo, rode sem --limite.")
        return
    montar_apostila(videos, raiz)
    log("Tudo pronto!")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nInterrompido. Rode o mesmo comando de novo para continuar de onde parou.")
