#!/usr/bin/env python3
"""
Garimpeiro Shopee -> Telegram
Busca produtos pela API oficial de Afiliados da Shopee, filtra por regras,
gera uma legenda (IA local via Ollama, se disponivel) e envia foto + link
de afiliado para o seu Telegram.

So usa a biblioteca padrao do Python: nao precisa de pip install.

Uso:
  python bot.py              # execucao normal
  python bot.py --simular    # testa sem chamar Shopee nem Telegram
"""
import hashlib
import html
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import date

PASTA = os.path.dirname(os.path.abspath(__file__))
ARQ_CONFIG = os.path.join(PASTA, "config.json")
ARQ_ENVIADOS = os.path.join(PASTA, "enviados.json")
ARQ_LOG = os.path.join(PASTA, "bot.log")

SHOPEE_URL = "https://open-api.affiliate.shopee.com.br/graphql"
OLLAMA_URL = "http://127.0.0.1:11434/api/generate"

QUERY = """
query ($keyword: String, $sortType: Int, $page: Int, $limit: Int) {
  productOfferV2(keyword: $keyword, sortType: $sortType, page: $page, limit: $limit) {
    nodes {
      itemId
      productName
      priceMin
      priceMax
      sales
      ratingStar
      commissionRate
      imageUrl
      offerLink
      shopName
    }
    pageInfo { page limit hasNextPage }
  }
}
"""


def log(msg):
    linha = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    print(linha)
    try:
        with open(ARQ_LOG, "a", encoding="utf-8") as f:
            f.write(linha + "\n")
    except OSError:
        pass


def carregar_json(caminho, padrao):
    try:
        with open(caminho, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return padrao


def salvar_json(caminho, dados):
    with open(caminho, "w", encoding="utf-8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)


def http_post(url, corpo, headers=None, timeout=30):
    dados = json.dumps(corpo).encode("utf-8")
    req = urllib.request.Request(url, data=dados, method="POST")
    req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


# ---------------------------------------------------------------- Shopee
def buscar_shopee(cfg, palavra, pagina):
    corpo = {
        "query": QUERY,
        "variables": {
            "keyword": palavra,
            "sortType": cfg["ordenacao"],
            "page": pagina,
            "limit": 50,
        },
    }
    payload = json.dumps(corpo, separators=(",", ":"))
    ts = str(int(time.time()))
    app_id = str(cfg["shopee_app_id"])
    assinatura = hashlib.sha256(
        (app_id + ts + payload + cfg["shopee_secret"]).encode("utf-8")
    ).hexdigest()
    req = urllib.request.Request(SHOPEE_URL, data=payload.encode("utf-8"), method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header(
        "Authorization",
        f"SHA256 Credential={app_id}, Timestamp={ts}, Signature={assinatura}",
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        resp = json.loads(r.read().decode("utf-8"))
    if resp.get("errors"):
        raise RuntimeError(f"Erro da API Shopee: {resp['errors']}")
    return resp["data"]["productOfferV2"]["nodes"] or []


def produtos_simulados(palavra, pagina):
    return [
        {
            "itemId": f"{palavra}-{pagina}-{i}",
            "productName": f"{palavra.title()} modelo {pagina}.{i} - produto de teste",
            "priceMin": f"{19.9 + i * 7:.2f}",
            "priceMax": f"{29.9 + i * 7:.2f}",
            "sales": 300 + i * 150,
            "ratingStar": "4.8" if i % 3 else "4.2",
            "commissionRate": f"{0.03 + (i % 5) * 0.02:.2f}",
            "imageUrl": "https://placehold.co/600x600.png",
            "offerLink": f"https://s.shopee.com.br/teste{i}",
            "shopName": "Loja Teste",
        }
        for i in range(10)
    ]


def passa_no_filtro(p, f):
    try:
        comissao = float(p.get("commissionRate") or 0) * 100
        preco = float(p.get("priceMin") or 0)
        nota = float(p.get("ratingStar") or 0)
        vendas = int(p.get("sales") or 0)
    except (TypeError, ValueError):
        return False
    return (
        comissao >= f["comissao_minima_pct"]
        and vendas >= f["vendas_minimas"]
        and nota >= f["nota_minima"]
        and f["preco_minimo"] <= preco <= f["preco_maximo"]
    )


# ---------------------------------------------------------------- Legenda
_IA_OK = [True]


def legenda_ia(cfg, p):
    if not cfg.get("usar_ia_local") or not _IA_OK[0]:
        return None
    prompt = (
        "Escreva UMA frase curta e chamativa (max 20 palavras), em portugues do Brasil, "
        "para divulgar este produto numa rede social. Sem hashtags, sem aspas, sem inventar "
        f"caracteristicas. Produto: {p['productName']}"
    )
    try:
        resp = http_post(
            OLLAMA_URL,
            {"model": cfg["modelo_ia"], "prompt": prompt, "stream": False},
            timeout=180,
        )
        texto = (resp.get("response") or "").strip().strip('"')
        return texto.split("\n")[0][:200] or None
    except (urllib.error.URLError, OSError, ValueError) as e:
        log(f"IA local indisponivel ({e}); usando legenda padrao.")
        _IA_OK[0] = False
        return None


def montar_legenda(cfg, p):
    preco_min = float(p.get("priceMin") or 0)
    preco_max = float(p.get("priceMax") or 0)
    preco = f"R$ {preco_min:.2f}".replace(".", ",")
    if preco_max > preco_min:
        preco += f" a R$ {preco_max:.2f}".replace(".", ",")
    comissao = float(p.get("commissionRate") or 0) * 100
    frase = legenda_ia(cfg, p)

    partes = [f"<b>{html.escape(p['productName'])}</b>"]
    if frase:
        partes.append(f"\n{html.escape(frase)}")
    partes.append(
        f"\n💰 {preco}\n⭐ {p.get('ratingStar')}  |  🛒 {p.get('sales')} vendidos"
        f"\n🏷️ Comissão: {comissao:.0f}%"
        f"\n\n🔗 {html.escape(p['offerLink'])}"
    )
    return "".join(partes)[:1024]  # limite de legenda de foto no Telegram


# ---------------------------------------------------------------- Telegram
def enviar_telegram(cfg, p, legenda, simular):
    if simular:
        print("\n----- (simulado) FOTO:", p["imageUrl"])
        print(legenda.replace("<b>", "").replace("</b>", ""))
        return True
    base = f"https://api.telegram.org/bot{cfg['telegram_token']}"
    try:
        http_post(
            f"{base}/sendPhoto",
            {
                "chat_id": cfg["telegram_chat_id"],
                "photo": p["imageUrl"],
                "caption": legenda,
                "parse_mode": "HTML",
            },
        )
        return True
    except (urllib.error.URLError, OSError) as e:
        log(f"Falha ao enviar foto ({e}); tentando so texto.")
    try:
        http_post(
            f"{base}/sendMessage",
            {"chat_id": cfg["telegram_chat_id"], "text": legenda, "parse_mode": "HTML"},
        )
        return True
    except (urllib.error.URLError, OSError) as e:
        log(f"Falha ao enviar mensagem: {e}")
        return False


# ---------------------------------------------------------------- Principal
def main():
    simular = "--simular" in sys.argv
    cfg = carregar_json(ARQ_CONFIG, None)
    if cfg is None:
        sys.exit("Crie o config.json (copie de config.exemplo.json) antes de rodar.")

    enviados = carregar_json(ARQ_ENVIADOS, {"ids": [], "hoje": "", "qtd_hoje": 0})
    hoje = date.today().isoformat()
    if enviados["hoje"] != hoje:
        enviados["hoje"], enviados["qtd_hoje"] = hoje, 0

    meta = cfg["produtos_por_dia"] - enviados["qtd_hoje"]
    if not simular:
        meta = min(meta, cfg["produtos_por_execucao"])
    else:
        meta = min(cfg["produtos_por_execucao"], 5)
    if meta <= 0:
        log("Meta do dia ja atingida.")
        return

    ja_vistos = set(enviados["ids"])
    escolhidos = []
    for palavra in cfg["palavras_chave"]:
        for pagina in range(1, cfg["paginas_por_palavra"] + 1):
            try:
                lista = (
                    produtos_simulados(palavra, pagina)
                    if simular
                    else buscar_shopee(cfg, palavra, pagina)
                )
            except Exception as e:  # noqa: BLE001 - registra e segue
                log(f"Erro buscando '{palavra}' pag {pagina}: {e}")
                break
            for p in lista:
                pid = str(p.get("itemId"))
                if pid in ja_vistos or not passa_no_filtro(p, cfg["filtros"]):
                    continue
                ja_vistos.add(pid)
                escolhidos.append(p)
            if len(escolhidos) >= meta * 3:
                break
            time.sleep(1)

    # melhores primeiro: comissao x vendas
    escolhidos.sort(
        key=lambda p: float(p.get("commissionRate") or 0) * int(p.get("sales") or 0),
        reverse=True,
    )

    enviados_agora = 0
    for p in escolhidos[:meta]:
        if enviar_telegram(cfg, p, montar_legenda(cfg, p), simular):
            enviados_agora += 1
            if not simular:
                enviados["ids"].append(str(p["itemId"]))
                enviados["qtd_hoje"] += 1
            time.sleep(0 if simular else 3)

    if not simular:
        enviados["ids"] = enviados["ids"][-5000:]  # memoria para nao repetir
        salvar_json(ARQ_ENVIADOS, enviados)
    log(
        f"Enviados {enviados_agora} produtos "
        f"({len(escolhidos)} passaram no filtro). Hoje: {enviados['qtd_hoje']}/{cfg['produtos_por_dia']}."
    )


if __name__ == "__main__":
    main()
