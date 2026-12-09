#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GARIMPEIRO SHOPEE -> TELEGRAM  (v2)
====================================
Garimpa produtos pela API oficial de Afiliados da Shopee, filtra os melhores,
escreve a legenda (IA local opcional) e envia FOTO + LINK DE AFILIADO para o
seu Telegram, espalhando a meta diaria (padrao 15) ao longo do dia.

Usa somente a biblioteca padrao do Python (nada de pip install).

Comandos (no Termux, dentro da pasta ~/garimpeiro):
  python bot.py configurar    assistente: pede e TESTA cada chave
  python bot.py iniciar       liga o servico em segundo plano
  python bot.py parar         desliga o servico
  python bot.py status        mostra como esta
  python bot.py diagnostico   testa tudo e diz o que corrigir
  python bot.py agora [N]     envia N produtos agora (padrao 3)
  python bot.py simular       teste offline, sem chaves
  python bot.py logs          ultimas linhas do registro

Comandos pelo Telegram (no chat privado com o bot):
  /status /agora /buscar termo /pausar /retomar /nichos /addnicho /delnicho /meta /ajuda
"""
import email.utils
import hashlib
import html
import http.client
import json
import math
import os
import re
import shutil
import signal
import subprocess
import sys
import time
import traceback
import urllib.error
import urllib.request
import uuid
from datetime import datetime

VERSAO = "2.0"

PASTA = os.path.dirname(os.path.abspath(__file__))
DADOS = os.path.join(PASTA, "dados")
ARQ_CONFIG = os.path.join(PASTA, "config.json")
ARQ_ESTADO = os.path.join(DADOS, "estado.json")
ARQ_POOL = os.path.join(DADOS, "lista_produtos.json")
ARQ_LOG = os.path.join(DADOS, "bot.log")
ARQ_SAIDA = os.path.join(DADOS, "servico.out")
ARQ_PID = os.path.join(DADOS, "servico.pid")

SHOPEE_URL = os.environ.get(
    "GARIMPEIRO_SHOPEE_URL", "https://open-api.affiliate.shopee.com.br/graphql"
)
TELEGRAM_API = os.environ.get("GARIMPEIRO_TELEGRAM_API", "https://api.telegram.org")
OLLAMA_URL = os.environ.get("GARIMPEIRO_OLLAMA_URL", "http://127.0.0.1:11434")
ESCALA_TEMPO = float(os.environ.get("GARIMPEIRO_ESCALA_TEMPO", "1"))  # so para testes
UA = "Mozilla/5.0 (Linux; Android 11; moto g(8) power) Garimpeiro/2.0"

SIMULACAO = False

PADRAO = {
    "shopee_app_id": "",
    "shopee_secret": "",
    "telegram_token": "",
    "telegram_destino": "",
    "telegram_admin": "",
    "produtos_por_dia": 15,
    "horario_inicio": 8,
    "horario_fim": 22,
    "intervalo_minutos": 30,
    "max_por_ciclo": 5,
    "pausa_entre_envios_seg": 4,
    "palavras_chave": [
        "achadinhos casa",
        "utilidades cozinha",
        "fone bluetooth",
        "organizador",
        "skincare",
        "acessorios celular",
        "ferramentas",
        "pet",
    ],
    "ordenacoes": [2, 5],
    "paginas_por_busca": 1,
    "atualizar_lista_horas": 6,
    "filtros": {
        "comissao_minima_pct": 5,
        "vendas_minimas": 100,
        "nota_minima": 4.5,
        "preco_minimo": 10,
        "preco_maximo": 300,
    },
    "relaxar_filtros_se_faltar": True,
    "repetir_produto_apos_dias": 30,
    "max_por_loja_por_dia": 2,
    "mostrar_comissao": True,
    "assinatura_mensagem": "",
    "sub_id": "telegram",
    "usar_ia_local": True,
    "modelo_ia": "qwen2.5:1.5b",
    "ia_timeout_seg": 120,
}

ESTADO_PADRAO = {
    "dia": "",
    "enviados_hoje": 0,
    "enviados": {},
    "lojas_hoje": {},
    "nomes_recentes": [],
    "pausado": False,
    "update_offset": 0,
    "rodizio": 0,
    "alertas": {},
    "resumo_dia": "",
    "ultimo_erro": "",
    "ultimo_ciclo": "",
    "ultimo_envio": "",
    "puxar_modelo_em": 0,
}


# =====================================================================
# Utilidades
# =====================================================================
def dormir(seg):
    time.sleep(max(0.0, seg) * ESCALA_TEMPO)


def agora():
    return datetime.now()


def log(msg):
    linha = f"[{agora():%Y-%m-%d %H:%M:%S}] {msg}"
    print(linha, flush=True)
    if SIMULACAO:
        return
    try:
        os.makedirs(DADOS, exist_ok=True)
        if os.path.exists(ARQ_LOG) and os.path.getsize(ARQ_LOG) > 1_000_000:
            os.replace(ARQ_LOG, ARQ_LOG + ".1")
        with open(ARQ_LOG, "a", encoding="utf-8") as f:
            f.write(linha + "\n")
    except OSError:
        pass


def sair(msg, codigo=1):
    print("\n" + msg + "\n")
    sys.exit(codigo)


def ler_json(caminho, padrao):
    for c in (caminho, caminho + ".bak"):
        try:
            with open(c, encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            continue
        except (OSError, ValueError):
            log(f"Arquivo danificado: {os.path.basename(c)} (usando copia de seguranca).")
    return padrao


def salvar_json(caminho, dados):
    if SIMULACAO:
        return
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    tmp = caminho + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=1)
        f.flush()
        os.fsync(f.fileno())
    if os.path.exists(caminho):
        try:
            shutil.copyfile(caminho, caminho + ".bak")
        except OSError:
            pass
    os.replace(tmp, caminho)


def mesclar(padrao, usuario):
    saida = json.loads(json.dumps(padrao))
    for k, v in (usuario or {}).items():
        if isinstance(v, dict) and isinstance(saida.get(k), dict):
            saida[k] = mesclar(saida[k], v)
        else:
            saida[k] = v
    return saida


def num(valor, padrao=0.0):
    """Converte '12.90', 'R$ 1.234,56', 4.8, None... em float."""
    if valor is None:
        return padrao
    if isinstance(valor, (int, float)):
        return float(valor)
    s = re.sub(r"[^\d,.\-]", "", str(valor))
    if not s:
        return padrao
    if "," in s and "." in s:
        s = s.replace(".", "").replace(",", ".") if s.rfind(",") > s.rfind(".") else s.replace(",", "")
    elif "," in s:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return padrao


def brl(v):
    s = f"{v:,.2f}"
    return "R$ " + s.replace(",", "X").replace(".", ",").replace("X", ".")


def esc(t):
    return html.escape(str(t or ""), quote=False)


def perguntar(texto, padrao=""):
    try:
        r = input(texto).strip()
    except EOFError:
        sair("\nEntrada encerrada. Rode de novo:  python bot.py configurar")
    return r or padrao


# =====================================================================
# Configuracao
# =====================================================================
VARIAVEIS_AMBIENTE = {
    "GARIMPEIRO_SHOPEE_APP_ID": "shopee_app_id",
    "GARIMPEIRO_SHOPEE_SECRET": "shopee_secret",
    "GARIMPEIRO_TELEGRAM_TOKEN": "telegram_token",
    "GARIMPEIRO_TELEGRAM_DESTINO": "telegram_destino",
    "GARIMPEIRO_TELEGRAM_ADMIN": "telegram_admin",
    "GARIMPEIRO_PRODUTOS_POR_DIA": "produtos_por_dia",
    "GARIMPEIRO_PALAVRAS_CHAVE": "palavras_chave",
    "GARIMPEIRO_INTERVALO_MINUTOS": "intervalo_minutos",
    "GARIMPEIRO_USAR_IA": "usar_ia_local",
}


def config_do_ambiente():
    """Modo nuvem (GitHub Actions): chaves vem dos Secrets, nao de arquivo."""
    usuario = {}
    for var, chave in VARIAVEIS_AMBIENTE.items():
        valor = os.environ.get(var, "").strip()
        if not valor:
            continue
        if chave == "usar_ia_local":
            valor = valor.lower() in ("1", "true", "sim", "s", "yes")
        usuario[chave] = valor
    return usuario


def carregar_config(exigir=True):
    ambiente = config_do_ambiente()
    if ambiente.get("shopee_app_id") or ambiente.get("telegram_token"):
        base = ler_json(ARQ_CONFIG, {}) if os.path.exists(ARQ_CONFIG) else {}
        return normalizar_config(mesclar(mesclar(PADRAO, base), ambiente))
    if not os.path.exists(ARQ_CONFIG):
        if exigir:
            sair("Ainda nao configurado. Rode:   python bot.py configurar")
        return mesclar(PADRAO, {})
    try:
        with open(ARQ_CONFIG, encoding="utf-8") as f:
            usuario = json.load(f)
    except ValueError as e:
        sair(
            f"O config.json tem um erro de digitacao ({e}).\n"
            "Refaca com:   python bot.py configurar"
        )
    return normalizar_config(mesclar(PADRAO, usuario))


def normalizar_config(cfg):
    def inteiro(chave, minimo, maximo):
        try:
            cfg[chave] = max(minimo, min(maximo, int(num(cfg[chave], PADRAO[chave]))))
        except (TypeError, ValueError):
            cfg[chave] = PADRAO[chave]

    inteiro("produtos_por_dia", 1, 200)
    inteiro("horario_inicio", 0, 23)
    inteiro("horario_fim", 1, 24)
    inteiro("intervalo_minutos", 5, 240)
    inteiro("max_por_ciclo", 1, 30)
    inteiro("paginas_por_busca", 1, 5)
    inteiro("repetir_produto_apos_dias", 1, 3650)
    inteiro("max_por_loja_por_dia", 1, 100)
    inteiro("ia_timeout_seg", 20, 600)
    if cfg["horario_fim"] <= cfg["horario_inicio"]:
        cfg["horario_inicio"], cfg["horario_fim"] = PADRAO["horario_inicio"], PADRAO["horario_fim"]
    kws = cfg.get("palavras_chave")
    if isinstance(kws, str):
        kws = kws.split(",")
    kws = [str(k).strip() for k in (kws or []) if str(k).strip()]
    cfg["palavras_chave"] = kws or list(PADRAO["palavras_chave"])
    ords = [int(o) for o in (cfg.get("ordenacoes") or []) if str(o).strip() in "12345"]
    cfg["ordenacoes"] = ords or [2, 5]
    for k, v in PADRAO["filtros"].items():
        cfg["filtros"][k] = num(cfg["filtros"].get(k), v)
    for k in ("telegram_destino", "telegram_admin", "shopee_app_id", "shopee_secret", "telegram_token"):
        cfg[k] = str(cfg.get(k) or "").strip()
    if not cfg["telegram_destino"]:
        cfg["telegram_destino"] = cfg["telegram_admin"]
    return cfg


def salvar_config(cfg):
    salvar_json(ARQ_CONFIG, cfg)


def config_mtime():
    try:
        return os.path.getmtime(ARQ_CONFIG)
    except OSError:
        return 0


# =====================================================================
# HTTP
# =====================================================================
class ErroRede(Exception):
    pass


def requisitar(url, corpo=None, headers=None, timeout=30):
    req = urllib.request.Request(url, data=corpo, method="POST" if corpo is not None else "GET")
    req.add_header("User-Agent", UA)
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, {k.lower(): v for k, v in r.headers.items()}, r.read()
    except urllib.error.HTTPError as e:
        try:
            raw = e.read()
        except Exception:  # noqa: BLE001
            raw = b""
        hdr = {k.lower(): v for k, v in (e.headers.items() if e.headers else [])}
        return e.code, hdr, raw
    except (urllib.error.URLError, OSError, http.client.HTTPException, ValueError) as e:
        raise ErroRede(str(getattr(e, "reason", e)) or e.__class__.__name__)


# =====================================================================
# Shopee (API oficial de Afiliados)
# =====================================================================
ERROS_SHOPEE = {
    10020: "A Shopee recusou a autenticacao: App ID ou Secret errados, app desativado, ou relogio do celular errado.",
    10030: "Limite de requisicoes da Shopee atingido.",
    10031: "Acesso negado pela Shopee.",
    10032: "ID de afiliado invalido.",
    10033: "Sua conta de afiliado esta congelada.",
    10034: "Sua conta de afiliado esta bloqueada.",
    10035: "Sua conta ainda NAO tem acesso a Open API. Solicite no painel de afiliados (affiliate.shopee.com.br > Open API).",
    11000: "Erro interno da Shopee.",
    11001: "Parametro recusado pela Shopee.",
    11002: "Erro de vinculo da conta de afiliado.",
}
CODIGOS_FATAIS = {10020, 10031, 10032, 10033, 10034, 10035}

CAMPOS = [
    "itemId", "productName", "priceMin", "priceMax", "priceDiscountRate", "sales",
    "ratingStar", "commissionRate", "imageUrl", "offerLink", "productLink",
    "shopId", "shopName",
]
CAMPOS_ESSENCIAIS = {"itemId", "productName", "priceMin", "imageUrl", "offerLink"}


class ErroShopee(Exception):
    def __init__(self, codigo, msg):
        self.codigo = codigo
        self.msg = msg
        super().__init__(f"[{codigo}] {msg}")

    @property
    def fatal(self):
        return self.codigo in CODIGOS_FATAIS

    def explicacao(self):
        base = ERROS_SHOPEE.get(self.codigo, "Erro inesperado da Shopee.")
        return f"{base} (codigo {self.codigo}: {self.msg[:200]})"


def gql_str(s):
    return json.dumps(str(s), ensure_ascii=False)


class Shopee:
    def __init__(self, app_id, secret):
        self.app_id = str(app_id).strip()
        self.secret = str(secret).strip()
        self.campos = list(CAMPOS)
        self.offset_relogio = 0
        self.limite = 50

    def _post(self, query):
        corpo = json.dumps({"query": query}, ensure_ascii=False, separators=(",", ":"))
        relogio_ajustado = False
        ultimo = (10030, "limite de requisicoes persistente")
        for tent in range(6):
            ts = str(int(time.time()) + self.offset_relogio)
            assinatura = hashlib.sha256(
                (self.app_id + ts + corpo + self.secret).encode("utf-8")
            ).hexdigest()
            hdr = {
                "Content-Type": "application/json",
                "Authorization": f"SHA256 Credential={self.app_id}, Timestamp={ts}, Signature={assinatura}",
            }
            try:
                st, rh, raw = requisitar(SHOPEE_URL, corpo.encode("utf-8"), hdr, timeout=40)
            except ErroRede as e:
                if tent >= 3:
                    raise
                log(f"Shopee: falha de internet ({e}); nova tentativa...")
                dormir(10 * (tent + 1))
                continue
            try:
                resp = json.loads(raw.decode("utf-8", "replace"))
            except ValueError:
                if st >= 500 or st == 429:
                    ultimo = (0, f"Shopee instavel (HTTP {st}); tento de novo no proximo ciclo")
                    log(f"Shopee instavel (HTTP {st}); nova tentativa...")
                    dormir(15 * (tent + 1))
                    continue
                raise ErroShopee(0, f"resposta inesperada (HTTP {st}): {raw[:150]!r}")
            erros = resp.get("errors") or []
            if not erros:
                if resp.get("data") is None:
                    raise ErroShopee(0, f"resposta sem dados: {str(resp)[:200]}")
                return resp["data"]
            e0 = erros[0] if isinstance(erros[0], dict) else {"message": str(erros[0])}
            ext = e0.get("extensions") or {}
            msg = str(ext.get("message") or e0.get("message") or "")
            try:
                cod = int(ext.get("code"))
            except (TypeError, ValueError):
                m = re.search(r"\b(1[01]\d{3})\b", json.dumps(e0))
                cod = int(m.group(1)) if m else 0
            if cod == 10030 or st == 429:
                ultimo = (10030, "limite de requisicoes persistente")
                espera = 60 * (tent + 1)
                log(f"Shopee: limite de requisicoes; aguardando {espera}s.")
                dormir(espera)
                continue
            if cod == 10020 and not relogio_ajustado and re.search(r"time|expire", msg, re.I):
                data_srv = rh.get("date")
                if data_srv:
                    try:
                        srv = email.utils.parsedate_to_datetime(data_srv).timestamp()
                        self.offset_relogio = int(srv - time.time())
                        relogio_ajustado = True
                        log(f"Relogio do celular diferente da Shopee; compensando {self.offset_relogio}s.")
                        continue
                    except (TypeError, ValueError):
                        pass
            if st >= 500 and not cod and tent < 3:
                ultimo = (0, f"Shopee instavel (HTTP {st}): {msg[:100]}")
                dormir(15 * (tent + 1))
                continue
            raise ErroShopee(cod, msg or json.dumps(e0)[:300])
        raise ErroShopee(*ultimo)

    def buscar(self, palavra=None, ordem=2, pagina=1, lista=None):
        for _ in range(len(CAMPOS) + 4):
            args = [f"sortType:{int(ordem)}", f"page:{int(pagina)}", f"limit:{self.limite}"]
            if palavra:
                args.append(f"keyword:{gql_str(palavra)}")
            if lista is not None:
                args.append(f"listType:{int(lista)}")
            q = "query{productOfferV2(%s){nodes{%s}}}" % (",".join(args), " ".join(self.campos))
            try:
                dados = self._post(q)
            except ErroShopee as e:
                m = re.search(r'Cannot query field "(\w+)"', e.msg)
                if m and m.group(1) in self.campos and m.group(1) not in CAMPOS_ESSENCIAIS:
                    log(f"Shopee nao reconhece o campo {m.group(1)}; removendo e repetindo.")
                    self.campos.remove(m.group(1))
                    continue
                if e.codigo == 11001 and self.limite > 10:
                    self.limite = 20 if self.limite > 20 else 10
                    log(f"Shopee recusou o tamanho da pagina; usando {self.limite}.")
                    continue
                raise
            bloco = (dados or {}).get("productOfferV2") or {}
            return bloco.get("nodes") or []
        return []

    def link_curto(self, url, sub_id="telegram"):
        sub = re.sub(r"[^A-Za-z0-9]", "", sub_id or "")[:20] or "telegram"
        q = "mutation{generateShortLink(input:{originUrl:%s,subIds:[%s]}){shortLink}}" % (
            gql_str(url), gql_str(sub))
        dados = self._post(q)
        return ((dados or {}).get("generateShortLink") or {}).get("shortLink")


def normalizar_produto(n, palavra):
    if not isinstance(n, dict):
        return None
    pid = str(n.get("itemId") or "").strip()
    nome = re.sub(r"\s+", " ", str(n.get("productName") or "")).strip()
    if not pid or not nome:
        return None
    taxa = num(n.get("commissionRate"))
    if taxa > 1:
        taxa /= 100.0  # veio em porcentagem
    pmin = num(n.get("priceMin"))
    pmax = num(n.get("priceMax")) or pmin
    if pmin > 100000:  # veio em micro-unidades
        pmin, pmax = pmin / 100000, pmax / 100000
    img = str(n.get("imageUrl") or "").strip()
    if img.startswith("//"):
        img = "https:" + img
    if img and not img.startswith("http"):
        img = ""
    desconto = int(num(n.get("priceDiscountRate")))
    if desconto > 100 or desconto < 0:
        desconto = 0
    return {
        "id": pid,
        "nome": nome,
        "preco_min": pmin,
        "preco_max": max(pmax, pmin),
        "desconto": desconto,
        "vendas": int(num(n.get("sales"))),
        "nota": num(n.get("ratingStar")),
        "comissao": taxa,
        "comissao_rs": pmin * taxa,
        "img": img,
        "link": str(n.get("offerLink") or "").strip(),
        "link_produto": str(n.get("productLink") or "").strip(),
        "loja": str(n.get("shopName") or "").strip(),
        "loja_id": str(n.get("shopId") or "").strip(),
        "palavra": palavra or "",
    }


# =====================================================================
# IA local (Ollama) - opcional, nunca trava o envio
# =====================================================================
class IA:
    def __init__(self, cfg, estado=None):
        self.ativa = bool(cfg.get("usar_ia_local"))
        self.modelo = cfg.get("modelo_ia") or PADRAO["modelo_ia"]
        self.timeout = cfg.get("ia_timeout_seg", 120)
        self.estado = estado
        self.verificada = False
        self.motivo = ""

    def _online(self):
        try:
            st, _, raw = requisitar(OLLAMA_URL + "/api/tags", timeout=5)
            return st == 200, raw
        except ErroRede:
            return False, b""

    def preparar(self):
        if not self.ativa or self.verificada:
            return self.ativa
        self.verificada = True
        ok, raw = self._online()
        if not ok and shutil.which("ollama"):
            log("Ligando a IA local (ollama serve)...")
            try:
                subprocess.Popen(
                    ["ollama", "serve"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                    stdin=subprocess.DEVNULL, start_new_session=True,
                )
            except OSError as e:
                log(f"Nao consegui ligar o ollama: {e}")
            for _ in range(25):
                dormir(1)
                ok, raw = self._online()
                if ok:
                    break
        if not ok:
            self.motivo = "IA local desligada/nao instalada"
            log(f"{self.motivo}; usando legenda padrao.")
            self.ativa = False
            return False
        try:
            nomes = [m.get("name", "") for m in json.loads(raw).get("models", [])]
        except (ValueError, AttributeError):
            nomes = []
        alvo = self.modelo if ":" in self.modelo else self.modelo + ":latest"
        if not any(n == alvo or n == self.modelo for n in nomes):
            self.motivo = f"modelo {self.modelo} ainda nao baixado"
            log(f"IA: {self.motivo}; usando legenda padrao.")
            ultimo = (self.estado or {}).get("puxar_modelo_em", 0)
            if shutil.which("ollama") and time.time() - ultimo > 6 * 3600:
                log(f"Baixando o modelo {self.modelo} em segundo plano...")
                try:
                    subprocess.Popen(
                        ["ollama", "pull", self.modelo], stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL, stdin=subprocess.DEVNULL, start_new_session=True,
                    )
                    if self.estado is not None:
                        self.estado["puxar_modelo_em"] = time.time()
                except OSError:
                    pass
            self.ativa = False
            return False
        return True

    def frase(self, p):
        if not self.preparar():
            return None
        prompt = (
            "Voce escreve chamadas curtas para ofertas. Escreva UMA frase (no maximo 18 palavras) "
            "em portugues do Brasil, animada e natural, para divulgar o produto abaixo. "
            "Nao invente caracteristicas, precos nem numeros. Sem hashtags e sem aspas.\n"
            f"Produto: {p['nome'][:150]}\nFrase:"
        )
        corpo = json.dumps({
            "model": self.modelo, "prompt": prompt, "stream": False, "keep_alive": "15m",
            "options": {"num_predict": 60, "num_ctx": 512, "temperature": 0.7},
        }).encode("utf-8")
        try:
            st, _, raw = requisitar(
                OLLAMA_URL + "/api/generate", corpo, {"Content-Type": "application/json"},
                timeout=self.timeout,
            )
            if st != 200:
                raise ErroRede(f"HTTP {st}")
            texto = json.loads(raw.decode("utf-8", "replace")).get("response", "")
        except (ErroRede, ValueError, AttributeError) as e:
            self.motivo = f"IA falhou ({e})"
            log(f"{self.motivo}; seguindo sem frase neste ciclo.")
            self.ativa = False
            return None
        return limpar_frase(texto)


def limpar_frase(texto):
    for linha in str(texto or "").splitlines():
        linha = linha.strip()
        if linha:
            break
    else:
        return None
    linha = re.sub(r"^(frase|resposta|chamada)\s*:\s*", "", linha, flags=re.I)
    linha = re.sub(r"#\w+", "", linha)
    linha = linha.strip(" \"'*`“”‘’-").strip()
    linha = re.sub(r"\s+", " ", linha)
    if len(linha) > 160:
        linha = linha[:160].rsplit(" ", 1)[0] + "..."
    if len(linha.split()) < 3:
        return None
    return linha


# =====================================================================
# Telegram
# =====================================================================
class ErroTelegram(Exception):
    def __init__(self, status, desc):
        self.status = status
        self.desc = desc
        super().__init__(f"HTTP {status}: {desc}")

    @property
    def fatal(self):
        d = self.desc.lower()
        return self.status in (401, 403, 404) or "chat not found" in d or "bot was kicked" in d


def multipart(campos, arquivo):
    limite = "----garimpeiro" + uuid.uuid4().hex
    partes = []
    for k, v in campos.items():
        partes.append(
            f'--{limite}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode("utf-8"))
    nome_campo, nome_arq, dados, mime = arquivo
    partes.append(
        f'--{limite}\r\nContent-Disposition: form-data; name="{nome_campo}"; filename="{nome_arq}"\r\n'
        f"Content-Type: {mime}\r\n\r\n".encode("utf-8"))
    partes.append(dados)
    partes.append(f"\r\n--{limite}--\r\n".encode("utf-8"))
    return b"".join(partes), f"multipart/form-data; boundary={limite}"


class Telegram:
    def __init__(self, token):
        self.token = str(token).strip()
        self.base = f"{TELEGRAM_API}/bot{self.token}"

    def chamar(self, metodo, dados=None, arquivo=None, timeout=60):
        for tent in range(5):
            if arquivo:
                corpo, ctype = multipart(dados or {}, arquivo)
            else:
                corpo, ctype = json.dumps(dados or {}).encode("utf-8"), "application/json"
            try:
                st, _, raw = requisitar(f"{self.base}/{metodo}", corpo, {"Content-Type": ctype}, timeout)
            except ErroRede:
                if tent >= 3:
                    raise
                dormir(5 * (tent + 1))
                continue
            try:
                resp = json.loads(raw.decode("utf-8", "replace"))
            except ValueError:
                resp = {"ok": False, "description": raw[:200].decode("utf-8", "replace")}
            if resp.get("ok"):
                return resp.get("result")
            if st == 429:
                espera = int((resp.get("parameters") or {}).get("retry_after") or 5) + 1
                log(f"Telegram pediu para esperar {espera}s.")
                dormir(espera)
                continue
            if st >= 500:
                dormir(5 * (tent + 1))
                continue
            raise ErroTelegram(st, str(resp.get("description") or ""))
        raise ErroTelegram(429, "Telegram sobrecarregado")

    def texto(self, chat_id, texto, html_mode=False):
        dados = {"chat_id": chat_id, "text": texto[:4096]}
        if html_mode:
            dados["parse_mode"] = "HTML"
        try:
            return self.chamar("sendMessage", dados)
        except ErroTelegram as e:
            if html_mode and not e.fatal and "parse" in e.desc.lower():
                limpo = html.unescape(re.sub(r"<[^>]+>", "", texto))
                return self.chamar("sendMessage", {"chat_id": chat_id, "text": limpo[:4096]})
            raise


def enviar_produto(tg, destino, p, legenda):
    """Tenta: foto pela URL -> baixa a foto e envia o arquivo -> texto com previa do link."""
    if p["img"]:
        try:
            tg.chamar("sendPhoto", {"chat_id": destino, "photo": p["img"],
                                    "caption": legenda, "parse_mode": "HTML"})
            return "foto"
        except ErroTelegram as e:
            if e.fatal:
                raise
            log(f"Telegram nao puxou a foto pela URL ({e.desc}); enviando o arquivo.")
        try:
            st, h, dados = requisitar(p["img"], timeout=30)
            if st == 200 and 0 < len(dados) < 10_000_000:
                mime = (h.get("content-type") or "image/jpeg").split(";")[0].strip()
                ext = "png" if "png" in mime else "webp" if "webp" in mime else "jpg"
                tg.chamar("sendPhoto", {"chat_id": destino, "caption": legenda, "parse_mode": "HTML"},
                          arquivo=("photo", f"produto.{ext}", dados, mime), timeout=120)
                return "foto"
            log(f"Nao consegui baixar a foto (HTTP {st}).")
        except ErroRede as e:
            log(f"Nao consegui baixar a foto ({e}).")
        except ErroTelegram as e:
            if e.fatal:
                raise
            log(f"Telegram recusou o arquivo da foto ({e.desc}).")
    tg.texto(destino, legenda, html_mode=True)
    return "texto"


# =====================================================================
# Estado
# =====================================================================
def carregar_estado():
    return mesclar(ESTADO_PADRAO, ler_json(ARQ_ESTADO, {}))


def salvar_estado(estado, cfg=None):
    validade = (cfg or PADRAO)["repetir_produto_apos_dias"] * 86400
    limite = time.time() - validade
    estado["enviados"] = {k: v for k, v in estado["enviados"].items() if v > limite}
    estado["nomes_recentes"] = estado["nomes_recentes"][-3000:]
    salvar_json(ARQ_ESTADO, estado)


def virar_dia(estado):
    hoje = agora().date().isoformat()
    if estado["dia"] != hoje:
        estado["dia"] = hoje
        estado["enviados_hoje"] = 0
        estado["lojas_hoje"] = {}


def chave_nome(nome):
    return re.sub(r"[^a-z0-9]", "", nome.lower())[:45]


# =====================================================================
# Garimpo: coleta, filtro e escolha
# =====================================================================
def coletar(cfg, shopee, estado, palavras=None):
    especifica = bool(palavras)
    palavras = list(palavras or cfg["palavras_chave"])
    if len(palavras) > 1:
        ini = estado.get("rodizio", 0) % len(palavras)
        palavras = palavras[ini:] + palavras[:ini]
        estado["rodizio"] = (ini + 1) % len(palavras)
    achados = {}
    erros = 0
    for kw in palavras:
        for ordem in cfg["ordenacoes"]:
            for pag in range(1, cfg["paginas_por_busca"] + 1):
                try:
                    nodes = shopee.buscar(kw, ordem, pag)
                except ErroShopee as e:
                    if e.fatal:
                        raise
                    erros += 1
                    log(f"Busca '{kw}' falhou: {e.explicacao()}")
                    break
                for n in nodes:
                    p = normalizar_produto(n, kw)
                    if p and p["id"] not in achados:
                        achados[p["id"]] = p
                if len(nodes) < shopee.limite:
                    break
                dormir(1.5)
            dormir(1)
    if not achados and not especifica:
        try:
            for n in shopee.buscar(None, 2, 1, lista=2):  # "top performing" sem palavra-chave
                p = normalizar_produto(n, "destaques")
                if p:
                    achados[p["id"]] = p
        except ErroShopee as e:
            if e.fatal:
                raise
            log(f"Busca de destaques falhou: {e.explicacao()}")
    log(f"Coleta: {len(achados)} produtos encontrados em {len(palavras)} nichos.")
    return list(achados.values())


def niveis_filtro(f):
    return [
        dict(f),
        {
            "comissao_minima_pct": f["comissao_minima_pct"] * 0.6,
            "vendas_minimas": f["vendas_minimas"] / 2,
            "nota_minima": max(0.0, f["nota_minima"] - 0.2),
            "preco_minimo": f["preco_minimo"] * 0.5,
            "preco_maximo": f["preco_maximo"] * 1.5,
        },
        {
            "comissao_minima_pct": 0,
            "vendas_minimas": min(20, f["vendas_minimas"]),
            "nota_minima": min(4.0, f["nota_minima"]),
            "preco_minimo": 0,
            "preco_maximo": max(f["preco_maximo"] * 3, 1000),
        },
    ]


def passa(p, f):
    return (
        p["comissao"] * 100 + 1e-9 >= f["comissao_minima_pct"]
        and p["vendas"] >= f["vendas_minimas"]
        and p["nota"] + 1e-9 >= f["nota_minima"]
        and f["preco_minimo"] <= p["preco_min"] <= f["preco_maximo"]
        and bool(p["link"] or p["link_produto"])
    )


def pontuacao(p):
    return (p["comissao_rs"] + 0.01) * math.log10(p["vendas"] + 10) * (max(p["nota"], 3.0) / 5.0)


def intercalar(grupos):
    filas = [list(g) for g in grupos if g]
    saida = []
    while filas:
        for fila in list(filas):
            saida.append(fila.pop(0))
            if not fila:
                filas.remove(fila)
    return saida


def escolher(cfg, pool, estado, quantidade):
    validade = cfg["repetir_produto_apos_dias"] * 86400
    agora_ts = time.time()
    nomes = set(estado["nomes_recentes"])
    lojas = dict(estado["lojas_hoje"])
    candidatos = [
        p for p in pool
        if agora_ts - estado["enviados"].get(p["id"], 0) > validade
    ]
    niveis = niveis_filtro(cfg["filtros"])
    if not cfg["relaxar_filtros_se_faltar"]:
        niveis = niveis[:1]
    escolhidos, usados = [], set()
    for i, f in enumerate(niveis):
        aprovados = sorted(
            (p for p in candidatos if p["id"] not in usados and passa(p, f)),
            key=pontuacao, reverse=True,
        )
        grupos = {}
        for p in aprovados:
            grupos.setdefault(p["palavra"], []).append(p)
        for p in intercalar(grupos.values()):
            if len(escolhidos) >= quantidade:
                break
            loja = p["loja_id"] or p["loja"]
            if loja and lojas.get(loja, 0) >= cfg["max_por_loja_por_dia"]:
                continue
            chave = chave_nome(p["nome"])
            if chave in nomes:
                continue
            escolhidos.append(p)
            usados.add(p["id"])
            nomes.add(chave)
            if loja:
                lojas[loja] = lojas.get(loja, 0) + 1
        if len(escolhidos) >= quantidade:
            break
        if i + 1 < len(niveis):
            log(f"So {len(escolhidos)}/{quantidade} no filtro nivel {i + 1}; afrouxando um pouco.")
    return escolhidos


def montar_legenda(cfg, p, frase):
    def compor(nome, frase_):
        partes = [f"🛍️ <b>{esc(nome)}</b>"]
        if frase_:
            partes.append(f"\n\n{esc(frase_)}")
        preco = brl(p["preco_min"])
        if p["preco_max"] > p["preco_min"] * 1.01:
            preco = "a partir de " + preco
        linha = f"\n\n💰 <b>{preco}</b>"
        if p["desconto"] > 0:
            linha += f"   🔥 {p['desconto']}% OFF"
        partes.append(linha)
        info = []
        if p["nota"] > 0:
            info.append(f"⭐ {p['nota']:.1f}".replace(".", ","))
        if p["vendas"] > 0:
            v = p["vendas"]
            info.append(f"🛒 {v / 1000:.1f} mil vendidos".replace(".", ",") if v >= 1000 else f"🛒 {v} vendidos")
        if info:
            partes.append("\n" + "   ".join(info))
        if cfg["mostrar_comissao"] and p["comissao"] > 0:
            partes.append(f"\n🏷️ Comissao: {p['comissao'] * 100:.0f}% (≈ {brl(p['comissao_rs'])})")
        partes.append(f"\n\n👉 {esc(p['link'])}")
        if cfg["assinatura_mensagem"]:
            partes.append("\n\n" + esc(cfg["assinatura_mensagem"]))
        return "".join(partes)

    texto = compor(p["nome"][:220], frase)
    if len(texto) > 1000:
        texto = compor(p["nome"][:120], None)
    return texto[:1024]


# =====================================================================
# Ciclo principal
# =====================================================================
def devido_ate_agora(cfg, dt):
    ini, fim, meta = cfg["horario_inicio"], cfg["horario_fim"], cfg["produtos_por_dia"]
    minutos = dt.hour * 60 + dt.minute
    if minutos < ini * 60:
        return 0
    if minutos >= fim * 60:
        return meta
    frac = (minutos - ini * 60 + cfg["intervalo_minutos"]) / ((fim - ini) * 60)
    return min(meta, math.ceil(meta * frac))


def carregar_pool():
    return ler_json(ARQ_POOL, {"coletado_em": 0, "produtos": []})


def ciclo(cfg, estado, shopee, tg, forcar=0, palavra=None):
    """Envia o que estiver devido. Retorna quantos foram enviados."""
    virar_dia(estado)
    dt = agora()
    estado["ultimo_ciclo"] = f"{dt:%d/%m %H:%M}"
    if forcar:
        falta = forcar
    else:
        if estado["pausado"]:
            return 0
        if not (cfg["horario_inicio"] <= dt.hour < cfg["horario_fim"]):
            return 0
        falta = min(devido_ate_agora(cfg, dt) - estado["enviados_hoje"], cfg["max_por_ciclo"])
        if falta <= 0:
            return 0

    recem_coletado = False
    if palavra:
        produtos = coletar(cfg, shopee, estado, [palavra])
        recem_coletado = True
    else:
        pool = carregar_pool()
        produtos = pool.get("produtos") or []
        coletado = pool.get("coletado_em", 0)
        velho = time.time() - coletado > cfg["atualizar_lista_horas"] * 3600
        outro_dia = datetime.fromtimestamp(coletado).date() != agora().date() if coletado else True
        if velho or outro_dia or not produtos:  # todo dia comeca com as melhores ofertas frescas
            produtos = coletar(cfg, shopee, estado)
            salvar_json(ARQ_POOL, {"coletado_em": time.time(), "produtos": produtos})
            recem_coletado = True

    escolhidos = escolher(cfg, produtos, estado, falta)
    if len(escolhidos) < falta and not recem_coletado:
        produtos = coletar(cfg, shopee, estado)
        salvar_json(ARQ_POOL, {"coletado_em": time.time(), "produtos": produtos})
        escolhidos = escolher(cfg, produtos, estado, falta)

    if not escolhidos:
        alertar(tg, cfg, estado, "sem_produtos",
                "Nenhum produto novo passou nos filtros. Adicione nichos (/addnicho termo) "
                "ou baixe os filtros no config.json.")
        return 0

    ia = IA(cfg, estado)
    enviados = 0
    for p in escolhidos:
        if not p["link"] and p["link_produto"]:
            try:
                p["link"] = shopee.link_curto(p["link_produto"], cfg["sub_id"]) or ""
            except (ErroShopee, ErroRede) as e:
                log(f"Nao consegui gerar link de afiliado: {e}")
        if not p["link"]:
            continue
        legenda = montar_legenda(cfg, p, ia.frase(p))
        try:
            modo = enviar_produto(tg, cfg["telegram_destino"], p, legenda)
        except ErroTelegram as e:
            if e.fatal:
                raise
            log(f"Telegram recusou o produto {p['id']}: {e.desc}")
            continue
        except ErroRede as e:
            log(f"Sem internet para enviar ({e}); continuo no proximo ciclo.")
            break
        estado["enviados"][p["id"]] = time.time()
        estado["enviados_hoje"] += 1
        estado["nomes_recentes"].append(chave_nome(p["nome"]))
        loja = p["loja_id"] or p["loja"]
        if loja:
            estado["lojas_hoje"][loja] = estado["lojas_hoje"].get(loja, 0) + 1
        estado["ultimo_envio"] = f"{agora():%d/%m %H:%M}"
        salvar_estado(estado, cfg)
        enviados += 1
        log(f"Enviado ({modo}): {p['nome'][:60]} | {brl(p['preco_min'])} | "
            f"{p['comissao'] * 100:.0f}% | hoje {estado['enviados_hoje']}/{cfg['produtos_por_dia']}")
        dormir(cfg["pausa_entre_envios_seg"])
    return enviados


def alertar(tg, cfg, estado, tipo, texto, horas=6):
    log("ALERTA: " + texto)
    estado["ultimo_erro"] = f"{agora():%d/%m %H:%M} - {texto}"[:400]
    if time.time() - estado["alertas"].get(tipo, 0) < horas * 3600:
        return
    estado["alertas"][tipo] = time.time()
    salvar_estado(estado, cfg)
    if not cfg.get("telegram_admin"):
        return
    try:
        tg.texto(cfg["telegram_admin"], "⚠️ Garimpeiro: " + texto)
    except (ErroTelegram, ErroRede) as e:
        log(f"Nao consegui enviar o alerta: {e}")


def resumo_diario(tg, cfg, estado):
    dt = agora()
    hoje = dt.date().isoformat()
    if dt.hour >= cfg["horario_fim"] and estado["resumo_dia"] != hoje and estado["dia"] == hoje:
        estado["resumo_dia"] = hoje
        n, meta = estado["enviados_hoje"], cfg["produtos_por_dia"]
        msg = f"📊 Resumo de hoje: {n}/{meta} produtos enviados."
        if n < meta:
            msg += "\nFicou abaixo da meta. Veja /status (se o celular desligou ou ficou sem internet, e normal)."
        try:
            tg.texto(cfg["telegram_admin"], msg)
        except (ErroTelegram, ErroRede) as e:
            log(f"Resumo nao enviado: {e}")
        salvar_estado(estado, cfg)


# =====================================================================
# Comandos pelo Telegram
# =====================================================================
AJUDA = (
    "🤖 Comandos do Garimpeiro:\n"
    "/status - como esta hoje\n"
    "/agora 3 - envia 3 produtos agora\n"
    "/buscar termo - garimpa um termo agora (ex: /buscar air fryer)\n"
    "/pausar - pausa os envios\n"
    "/retomar - volta a enviar\n"
    "/nichos - lista os nichos\n"
    "/addnicho termo - adiciona nicho\n"
    "/delnicho termo - remove nicho\n"
    "/meta 15 - muda a meta diaria"
)


def texto_status(cfg, estado):
    pool = carregar_pool()
    idade = (time.time() - pool.get("coletado_em", 0)) / 3600 if pool.get("coletado_em") else None
    virar_dia(estado)
    return (
        f"📈 Garimpeiro v{VERSAO}\n"
        f"Hoje: {estado['enviados_hoje']}/{cfg['produtos_por_dia']} enviados "
        f"(janela {cfg['horario_inicio']}h-{cfg['horario_fim']}h)\n"
        f"Situacao: {'⏸️ PAUSADO' if estado['pausado'] else '▶️ rodando'}\n"
        f"Ultimo envio: {estado['ultimo_envio'] or '-'}\n"
        f"Ultimo ciclo: {estado['ultimo_ciclo'] or '-'}\n"
        f"Produtos na lista: {len(pool.get('produtos') or [])}"
        + (f" (atualizada ha {idade:.1f}h)" if idade is not None else "") + "\n"
        f"Nichos: {', '.join(cfg['palavras_chave'])}\n"
        f"IA local: {'ligada' if cfg['usar_ia_local'] else 'desligada'} ({cfg['modelo_ia']})\n"
        f"Ultimo problema: {estado['ultimo_erro'] or 'nenhum'}"
    )


def processar_comandos(tg, cfg, estado, shopee, espera=25):
    try:
        updates = tg.chamar(
            "getUpdates",
            {"offset": estado["update_offset"], "timeout": espera, "allowed_updates": ["message"]},
            timeout=espera + 20,
        )
    except ErroTelegram as e:
        if e.status == 409:
            try:
                tg.chamar("deleteWebhook", {})
            except (ErroTelegram, ErroRede):
                pass
            log("Telegram: conflito de leitura (o bot esta rodando em outro aparelho?).")
            dormir(espera)
            return
        raise
    if not updates:
        return
    for u in updates:
        estado["update_offset"] = u.get("update_id", 0) + 1
        m = u.get("message") or {}
        chat = str((m.get("chat") or {}).get("id", ""))
        texto = (m.get("text") or "").strip()
        if not texto.startswith("/"):
            continue
        if chat != str(cfg["telegram_admin"]):
            try:
                tg.texto(chat, "Este bot e privado.")
            except (ErroTelegram, ErroRede):
                pass
            continue
        salvar_estado(estado, cfg)  # evita repetir o comando se algo travar
        try:
            executar_comando(tg, cfg, estado, shopee, texto)
        except (ErroShopee,) as e:
            tg.texto(chat, "❌ " + e.explicacao())
    salvar_estado(estado, cfg)


def executar_comando(tg, cfg, estado, shopee, texto):
    admin = cfg["telegram_admin"]
    cmd, _, arg = texto.partition(" ")
    cmd = cmd.split("@")[0].lower()
    arg = arg.strip()
    if cmd in ("/start", "/ajuda", "/help"):
        tg.texto(admin, AJUDA)
    elif cmd == "/status":
        tg.texto(admin, texto_status(cfg, estado))
    elif cmd == "/pausar":
        estado["pausado"] = True
        tg.texto(admin, "⏸️ Envios pausados. Use /retomar para voltar.")
    elif cmd == "/retomar":
        estado["pausado"] = False
        tg.texto(admin, "▶️ Envios retomados.")
    elif cmd == "/agora":
        n = max(1, min(10, int(num(arg, 3) or 3)))
        tg.texto(admin, f"🔎 Garimpando {n} produtos...")
        enviados = ciclo(cfg, estado, shopee, tg, forcar=n)
        tg.texto(admin, f"✅ {enviados} enviados.")
    elif cmd == "/buscar":
        if not arg:
            tg.texto(admin, "Use assim: /buscar air fryer")
            return
        tg.texto(admin, f"🔎 Buscando '{arg}'...")
        enviados = ciclo(cfg, estado, shopee, tg, forcar=3, palavra=arg)
        tg.texto(admin, f"✅ {enviados} enviados para '{arg}'.")
    elif cmd == "/nichos":
        tg.texto(admin, "Nichos atuais:\n- " + "\n- ".join(cfg["palavras_chave"]))
    elif cmd == "/addnicho" and arg:
        if arg.lower() not in [k.lower() for k in cfg["palavras_chave"]]:
            cfg["palavras_chave"].append(arg)
            salvar_config(cfg)
        tg.texto(admin, f"➕ Nicho '{arg}' adicionado. Total: {len(cfg['palavras_chave'])}.")
    elif cmd == "/delnicho" and arg:
        antes = len(cfg["palavras_chave"])
        cfg["palavras_chave"] = [k for k in cfg["palavras_chave"] if k.lower() != arg.lower()] or cfg["palavras_chave"]
        salvar_config(cfg)
        tg.texto(admin, "➖ Removido." if len(cfg["palavras_chave"]) < antes else "Nicho nao encontrado (ou e o unico).")
    elif cmd == "/meta" and arg:
        cfg["produtos_por_dia"] = max(1, min(200, int(num(arg, 15))))
        salvar_config(cfg)
        tg.texto(admin, f"🎯 Meta diaria agora: {cfg['produtos_por_dia']}.")
    else:
        tg.texto(admin, "Comando nao reconhecido.\n\n" + AJUDA)


# =====================================================================
# Servico continuo
# =====================================================================
def pid_rodando():
    try:
        with open(ARQ_PID) as f:
            pid = int(f.read().strip())
    except (OSError, ValueError):
        return None
    if pid == os.getpid():
        return None
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return None
    except PermissionError:
        return pid
    try:
        with open(f"/proc/{pid}/cmdline", "rb") as f:
            if b"bot.py" not in f.read():
                return None
    except OSError:
        pass
    return pid


def wake_lock():
    if shutil.which("termux-wake-lock"):
        try:
            subprocess.Popen(["termux-wake-lock"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError:
            pass


def servico():
    cfg = carregar_config()
    if pid_rodando():
        sair("O servico ja esta rodando.", 0)
    os.makedirs(DADOS, exist_ok=True)
    with open(ARQ_PID, "w") as f:
        f.write(str(os.getpid()))

    def encerrar(*_):
        raise SystemExit(0)

    signal.signal(signal.SIGTERM, encerrar)
    signal.signal(signal.SIGHUP, signal.SIG_IGN)
    wake_lock()
    shopee = Shopee(cfg["shopee_app_id"], cfg["shopee_secret"])
    tg = Telegram(cfg["telegram_token"])
    estado = carregar_estado()
    mtime = config_mtime()
    log(f"Servico iniciado (v{VERSAO}). Meta {cfg['produtos_por_dia']}/dia, "
        f"{cfg['horario_inicio']}h-{cfg['horario_fim']}h.")
    try:
        tg.texto(cfg["telegram_admin"],
                 f"✅ Garimpeiro ligado. Meta: {cfg['produtos_por_dia']} produtos/dia entre "
                 f"{cfg['horario_inicio']}h e {cfg['horario_fim']}h. Envie /ajuda para os comandos.")
    except (ErroTelegram, ErroRede) as e:
        log(f"Aviso de inicio nao enviado: {e}")

    proximo = 0.0
    pausa_shopee_ate = 0.0
    try:
        while True:
            try:
                if config_mtime() != mtime:
                    mtime = config_mtime()
                    cfg = carregar_config()
                    shopee = Shopee(cfg["shopee_app_id"], cfg["shopee_secret"])
                    tg = Telegram(cfg["telegram_token"])
                    log("config.json alterado; configuracao recarregada.")
                if time.time() >= proximo and time.time() >= pausa_shopee_ate:
                    proximo = time.time() + cfg["intervalo_minutos"] * 60
                    ciclo(cfg, estado, shopee, tg)
                    resumo_diario(tg, cfg, estado)
                    salvar_estado(estado, cfg)
                processar_comandos(tg, cfg, estado, shopee, espera=25)
            except ErroShopee as e:
                alertar(tg, cfg, estado, f"shopee{e.codigo}", e.explicacao())
                if e.fatal:
                    pausa_shopee_ate = time.time() + 3600
                    log("Erro de credencial na Shopee; nova tentativa em 1h.")
                dormir(30)
            except ErroTelegram as e:
                log(f"Telegram: {e}")
                if e.fatal:
                    log("Token ou chat do Telegram invalido. Rode: python bot.py configurar")
                    dormir(600)
                else:
                    dormir(30)
            except ErroRede as e:
                log(f"Sem internet ({e}); tento de novo em 1 min.")
                dormir(60)
            except (SystemExit, KeyboardInterrupt):
                raise
            except Exception as e:  # noqa: BLE001 - o servico nunca pode morrer
                log("Erro inesperado:\n" + traceback.format_exc())
                alertar(tg, cfg, estado, "interno", f"erro inesperado: {e.__class__.__name__}: {e}")
                dormir(60)
    finally:
        try:
            salvar_estado(estado, cfg)
            if pid_rodando() is None:
                os.remove(ARQ_PID)
        except OSError:
            pass
        log("Servico encerrado.")


def iniciar(silencioso=False):
    if silencioso and not os.path.exists(ARQ_CONFIG):
        return
    carregar_config()
    pid = pid_rodando()
    if pid:
        if not silencioso:
            print(f"✅ O Garimpeiro ja esta rodando (processo {pid}).")
        return
    os.makedirs(DADOS, exist_ok=True)
    wake_lock()
    with open(ARQ_SAIDA, "a") as saida:
        subprocess.Popen(
            [sys.executable, os.path.abspath(__file__), "servico"],
            stdout=saida, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
            start_new_session=True, cwd=PASTA,
        )
    time.sleep(3)
    pid = pid_rodando()
    if silencioso:
        return
    if pid:
        print(f"✅ Garimpeiro ligado em segundo plano (processo {pid}).\n"
              "   Voce recebera uma mensagem no Telegram. Pode fechar o Termux (sem dar 'exit').")
    else:
        print("❌ O servico nao subiu. Veja o motivo com:  python bot.py logs")


def parar():
    pid = pid_rodando()
    if not pid:
        print("O servico nao esta rodando.")
        return
    os.kill(pid, signal.SIGTERM)
    for _ in range(10):
        time.sleep(1)
        if not pid_rodando():
            break
    print("⏹️ Garimpeiro desligado.")


# =====================================================================
# Assistente de configuracao
# =====================================================================
def configurar(sem_ia=False):
    print("\n========== CONFIGURACAO DO GARIMPEIRO ==========\n")
    estava_rodando = bool(pid_rodando())
    if estava_rodando:
        print("(Pausando o servico durante a configuracao...)")
        parar()
    cfg = mesclar(PADRAO, ler_json(ARQ_CONFIG, {}))

    # ---- Shopee
    print("PASSO 1/4 - Shopee Afiliados (painel affiliate.shopee.com.br > Open API)")
    while True:
        app = perguntar(f"  App ID [{cfg['shopee_app_id'] or 'vazio'}]: ", cfg["shopee_app_id"])
        sec = perguntar("  Secret (chave secreta) [Enter mantem a atual]: ", cfg["shopee_secret"])
        if not app or not sec:
            print("  ⚠️ App ID e Secret sao obrigatorios.")
            continue
        print("  Testando com a Shopee...")
        try:
            achados = Shopee(app, sec).buscar("fone", 2, 1)
            print(f"  ✅ Shopee OK! ({len(achados)} produtos no teste)")
            cfg["shopee_app_id"], cfg["shopee_secret"] = app, sec
            break
        except ErroShopee as e:
            print("  ❌ " + e.explicacao())
        except ErroRede as e:
            print(f"  ❌ Sem internet ({e}).")
        if perguntar("  Tentar de novo? [S/n] ", "s").lower().startswith("n"):
            cfg["shopee_app_id"], cfg["shopee_secret"] = app, sec
            print("  (Salvo mesmo assim. O bot avisara no Telegram enquanto nao funcionar.)")
            break

    # ---- Telegram
    print("\nPASSO 2/4 - Telegram (crie o bot no @BotFather com /newbot e copie o token)")
    while True:
        token = perguntar(f"  Token do bot [{'manter atual' if cfg['telegram_token'] else 'vazio'}]: ",
                          cfg["telegram_token"])
        tg = Telegram(token)
        try:
            eu = tg.chamar("getMe")
            usuario = eu.get("username", "")
            print(f"  ✅ Bot encontrado: @{usuario}")
            cfg["telegram_token"] = token
            break
        except ErroTelegram:
            print("  ❌ Token invalido. Copie de novo do @BotFather (formato 123456:ABC...).")
        except ErroRede as e:
            print(f"  ❌ Sem internet ({e}).")

    admin, nome, offset = "", "", carregar_estado().get("update_offset", 0)
    if cfg["telegram_admin"] and not perguntar(
            f"  Seu chat ja esta cadastrado ({cfg['telegram_admin']}). Enter mantem, ou digite 'novo': ", ""):
        admin = cfg["telegram_admin"]
    else:
        offset = 0
        print(f"\n  Agora abra o Telegram, entre em  t.me/{usuario}  e toque em INICIAR (ou envie /start).")
        print("  Aguardando sua mensagem (ate 3 minutos)...")
    try:
        tg.chamar("deleteWebhook", {})
    except (ErroTelegram, ErroRede):
        pass
    limite = time.time() + 180
    while time.time() < limite and not admin:
        try:
            ups = tg.chamar("getUpdates", {"offset": offset, "timeout": 20}, timeout=40) or []
        except (ErroTelegram, ErroRede):
            ups = []
            time.sleep(3)
        for u in ups:
            offset = u["update_id"] + 1
            m = u.get("message") or {}
            if (m.get("chat") or {}).get("type") == "private" and (
                    not admin or (m.get("text") or "").startswith("/start")):
                admin = str(m["chat"]["id"])
                nome = (m.get("from") or {}).get("first_name", "")
    if not admin:
        admin = perguntar("  Nao recebi. Digite seu chat_id manualmente (ou Enter para manter): ",
                          cfg["telegram_admin"])
    elif nome:
        print(f"  ✅ Oi, {nome}! Seu chat foi identificado ({admin}).")
    cfg["telegram_admin"] = admin
    estado = carregar_estado()
    estado["update_offset"] = offset
    salvar_estado(estado, cfg)

    print("\n  Para onde mandar os PRODUTOS?")
    atual = cfg["telegram_destino"] if cfg["telegram_destino"] not in ("", admin) else ""
    print("   [Enter] = " + (f"manter {atual}" if atual else "aqui no seu chat privado com o bot"))
    print("   ou digite o @ do seu canal/grupo (o bot precisa ser ADMIN la)")
    while True:
        dest = perguntar("  Destino: ", "") or atual or admin
        try:
            tg.texto(dest, "✅ Garimpeiro conectado! Os produtos vao chegar aqui.")
            cfg["telegram_destino"] = dest
            print("  ✅ Mensagem de teste enviada.")
            break
        except ErroTelegram as e:
            print(f"  ❌ Nao consegui enviar para {dest} ({e.desc}).")
            print("     Se for canal/grupo: adicione o bot como ADMINISTRADOR com permissao de postar.")
        except ErroRede as e:
            print(f"  ❌ Sem internet ({e}).")

    # ---- Nichos e meta
    print("\nPASSO 3/4 - Nichos (palavras que o bot vai garimpar)")
    print("  Atuais: " + ", ".join(cfg["palavras_chave"]))
    novos = perguntar("  Digite novos separados por virgula (Enter mantem): ", "")
    if novos:
        cfg["palavras_chave"] = [k.strip() for k in novos.split(",") if k.strip()]
    meta = perguntar(f"  Quantos produtos por dia? [{cfg['produtos_por_dia']}]: ", "")
    if meta:
        cfg["produtos_por_dia"] = int(num(meta, 15)) or 15

    # ---- IA
    print("\nPASSO 4/4 - IA local (escreve uma frase de divulgacao para cada produto)")
    if sem_ia:
        cfg["usar_ia_local"] = False
        print("  IA local nao instalada; o bot usa legenda padrao (pode ligar depois).")
    else:
        r = perguntar(f"  Usar IA local? [{'S/n' if cfg['usar_ia_local'] else 's/N'}]: ", "")
        if r:
            cfg["usar_ia_local"] = r.lower().startswith("s")

    salvar_config(normalizar_config(cfg))
    print("\n✅ Configuracao salva em config.json.")
    if estava_rodando:
        iniciar()
    else:
        print("   Para ligar:  python bot.py iniciar\n")


# =====================================================================
# Diagnostico
# =====================================================================
def diagnostico():
    linhas = []

    def ok(msg):
        linhas.append("✅ " + msg)
        print(linhas[-1])

    def ruim(msg):
        linhas.append("❌ " + msg)
        print(linhas[-1])

    print("\n===== DIAGNOSTICO DO GARIMPEIRO =====\n")
    ok(f"Python {sys.version.split()[0]}")
    cfg = carregar_config()
    ok("config.json valido")

    tg = Telegram(cfg["telegram_token"])
    try:
        eu = tg.chamar("getMe")
        ok(f"Telegram: bot @{eu.get('username')}")
    except ErroTelegram as e:
        ruim(f"Telegram: token invalido ({e.desc}). Rode: python bot.py configurar")
    except ErroRede as e:
        ruim(f"Sem internet ({e})")
    for nome, chat in (("chat de alertas", cfg["telegram_admin"]), ("destino dos produtos", cfg["telegram_destino"])):
        try:
            tg.chamar("getChat", {"chat_id": chat})
            ok(f"Telegram: {nome} acessivel ({chat})")
        except (ErroTelegram, ErroRede) as e:
            ruim(f"Telegram: {nome} inacessivel ({chat}): {e}. Se for canal, o bot precisa ser ADMIN.")

    try:
        st, h, _ = requisitar(TELEGRAM_API, timeout=15)
        data = h.get("date")
        if data:
            dif = abs(email.utils.parsedate_to_datetime(data).timestamp() - time.time())
            (ok if dif < 120 else ruim)(f"Relogio do aparelho: diferenca de {dif:.0f}s"
                                         + ("" if dif < 120 else " (o bot compensa sozinho; no celular ative data/hora automatica)"))
    except (ErroRede, TypeError, ValueError):
        pass

    shopee = Shopee(cfg["shopee_app_id"], cfg["shopee_secret"])
    try:
        nodes = shopee.buscar(cfg["palavras_chave"][0], 2, 1)
        prods = [p for p in (normalizar_produto(n, "") for n in nodes) if p]
        ok(f"Shopee: API respondeu ({len(prods)} produtos para '{cfg['palavras_chave'][0]}')")
        if prods:
            p = prods[0]
            ok(f"Exemplo: {p['nome'][:50]} | {brl(p['preco_min'])} | comissao {p['comissao'] * 100:.0f}% "
               f"| foto {'sim' if p['img'] else 'NAO'} | link {'sim' if p['link'] else 'NAO'}")
            aprov = [x for x in prods if passa(x, cfg["filtros"])]
            (ok if aprov else ruim)(f"Filtros: {len(aprov)}/{len(prods)} passam nos filtros atuais")
    except ErroShopee as e:
        ruim("Shopee: " + e.explicacao())
    except ErroRede as e:
        ruim(f"Shopee: sem conexao ({e})")

    if cfg["usar_ia_local"]:
        ia = IA(cfg)
        t0 = time.time()
        f = ia.frase({"nome": "Garrafa termica inox 500ml"})
        if f:
            ok(f"IA local: ok em {time.time() - t0:.0f}s -> \"{f}\"")
        else:
            ruim(f"IA local: indisponivel ({ia.motivo}). O bot funciona sem ela (legenda padrao).")
    else:
        ok("IA local: desligada (legenda padrao)")

    if os.environ.get("GITHUB_ACTIONS"):
        ok("Rodando na nuvem do GitHub (agendado de hora em hora, 8h-22h)")
        print()
        try:
            tg.texto(cfg["telegram_admin"], "🩺 Diagnostico:\n" + "\n".join(linhas))
        except (ErroTelegram, ErroRede):
            pass
        return
    pid = pid_rodando()
    (ok if pid else ruim)("Servico: " + (f"rodando (processo {pid})" if pid else "PARADO. Rode: python bot.py iniciar"))
    boot = os.path.expanduser("~/.termux/boot/garimpeiro.sh")
    (ok if os.path.exists(boot) else ruim)(
        "Auto-inicio apos reiniciar o celular: " + ("configurado (precisa do app Termux:Boot)" if os.path.exists(boot)
                                                    else "nao configurado (rode o instalar.sh)"))
    print()
    try:
        tg.texto(cfg["telegram_admin"], "🩺 Diagnostico:\n" + "\n".join(linhas))
    except (ErroTelegram, ErroRede):
        pass


# =====================================================================
# Simulacao offline
# =====================================================================
class ShopeeFalsa(Shopee):
    def __init__(self):
        super().__init__("0", "0")

    def buscar(self, palavra=None, ordem=2, pagina=1, lista=None):
        base = palavra or "destaque"
        return [{
            "itemId": int(hashlib.md5(f"{base}{ordem}{i}".encode()).hexdigest()[:10], 16),
            "productName": f"{base.title()} modelo {i} premium",
            "priceMin": f"{15 + i * 9.5:.2f}", "priceMax": f"{15 + i * 9.5 + (i % 2) * 10:.2f}",
            "priceDiscountRate": (i * 7) % 50, "sales": 80 + i * 210, "ratingStar": f"{4.2 + (i % 8) / 10:.1f}",
            "commissionRate": f"{0.02 + (i % 6) * 0.02:.2f}", "imageUrl": "https://exemplo/img.jpg",
            "offerLink": f"https://s.shopee.com.br/{base[:3]}{i}", "productLink": "",
            "shopId": i % 4, "shopName": f"Loja {i % 4}",
        } for i in range(12)]


class TelegramFalso(Telegram):
    def __init__(self):
        super().__init__("0")

    def chamar(self, metodo, dados=None, arquivo=None, timeout=60):
        dados = dados or {}
        txt = dados.get("caption") or dados.get("text") or ""
        print(f"\n--- [{metodo}] para {dados.get('chat_id')} ---")
        print(html.unescape(re.sub(r"</?b>", "", txt)))
        return {"message_id": 1}


def simular():
    global SIMULACAO
    SIMULACAO = True
    cfg = normalizar_config(mesclar(PADRAO, ler_json(ARQ_CONFIG, {})))
    cfg["telegram_destino"] = cfg["telegram_admin"] = "SEU_CHAT"
    cfg["pausa_entre_envios_seg"] = 0
    estado = mesclar(ESTADO_PADRAO, {})
    n = ciclo(cfg, estado, ShopeeFalsa(), TelegramFalso(), forcar=5)
    print(f"\n✅ Simulacao concluida: {n} produtos seriam enviados. Nada foi gravado.")


# =====================================================================
# Modo nuvem (GitHub Actions): uma execucao por hora
# =====================================================================
def rodar_ciclo_unico():
    """Executa um ciclo e sai. Usado pelo agendador do GitHub de hora em hora."""
    cfg = carregar_config()
    faltando = [n for n, k in (("SHOPEE_APP_ID", "shopee_app_id"), ("SHOPEE_SECRET", "shopee_secret"),
                               ("TELEGRAM_TOKEN", "telegram_token"), ("TELEGRAM_ADMIN", "telegram_admin"))
                if not cfg[k]]
    if faltando:
        sair("Faltam os Secrets no GitHub: " + ", ".join(faltando)
             + "\n(GitHub > Settings > Secrets and variables > Actions > New repository secret)")
    estado = carregar_estado()
    shopee = Shopee(cfg["shopee_app_id"], cfg["shopee_secret"])
    tg = Telegram(cfg["telegram_token"])
    codigo = 0
    try:
        processar_comandos(tg, cfg, estado, shopee, espera=0)
        n = ciclo(cfg, estado, shopee, tg)
        log(f"Ciclo concluido: {n} enviados agora; hoje {estado['enviados_hoje']}/{cfg['produtos_por_dia']}.")
        resumo_diario(tg, cfg, estado)
    except ErroShopee as e:
        alertar(tg, cfg, estado, f"shopee{e.codigo}", e.explicacao())
        codigo = 1 if e.fatal else 0
    except ErroTelegram as e:
        log(f"Telegram: {e}")
        codigo = 1 if e.fatal else 0
    except ErroRede as e:
        log(f"Sem conexao ({e}); a proxima hora recupera.")
    finally:
        salvar_estado(estado, cfg)
    sys.exit(codigo)


def descobrir_chat():
    """Lista os chats que falaram com o bot (para achar o ID do seu privado e do canal)."""
    cfg = carregar_config(exigir=False)
    token = cfg["telegram_token"] or os.environ.get("GARIMPEIRO_TELEGRAM_TOKEN", "")
    if not token:
        sair("Configure o Secret TELEGRAM_TOKEN primeiro.")
    tg = Telegram(token)
    try:
        tg.chamar("deleteWebhook", {})
        ups = tg.chamar("getUpdates", {"timeout": 0, "allowed_updates": ["message", "channel_post", "my_chat_member"]})
    except (ErroTelegram, ErroRede) as e:
        sair(f"Nao consegui ler o Telegram: {e}")
    vistos = {}
    for u in ups or []:
        for chave in ("message", "channel_post", "my_chat_member"):
            chat = (u.get(chave) or {}).get("chat")
            if chat:
                vistos[str(chat["id"])] = (chat.get("type"), chat.get("title") or chat.get("first_name") or "",
                                           chat.get("username") or "")
    if not vistos:
        sair("Nenhuma conversa encontrada. Envie /start para o bot no Telegram e poste algo no canal "
             "(com o bot ja como ADMIN), depois rode de novo.")
    print("\nCHATS ENCONTRADOS:\n")
    for cid, (tipo, nome, user) in vistos.items():
        papel = "-> use como TELEGRAM_ADMIN" if tipo == "private" else "-> use como TELEGRAM_DESTINO"
        print(f"  {cid:>16}  {tipo:<10} {nome} {('@' + user) if user else ''}  {papel}")
    print()


# =====================================================================
def main():
    args = sys.argv[1:]
    cmd = (args[0] if args else "ajuda").lower().lstrip("-")
    if cmd == "configurar":
        configurar(sem_ia="--sem-ia" in args)
    elif cmd == "iniciar":
        iniciar(silencioso="--silencioso" in args)
    elif cmd == "parar":
        parar()
    elif cmd == "reiniciar":
        parar()
        iniciar()
    elif cmd == "servico":
        servico()
    elif cmd == "status":
        cfg = carregar_config()
        pid = pid_rodando()
        print(("✅ Servico RODANDO" if pid else "❌ Servico PARADO (python bot.py iniciar)") + "\n")
        print(texto_status(cfg, carregar_estado()))
    elif cmd == "diagnostico":
        diagnostico()
    elif cmd == "agora":
        cfg = carregar_config()
        n = int(num(args[1], 3)) if len(args) > 1 else 3
        estado = carregar_estado()
        enviados = ciclo(cfg, estado, Shopee(cfg["shopee_app_id"], cfg["shopee_secret"]),
                         Telegram(cfg["telegram_token"]), forcar=max(1, min(n, 20)))
        salvar_estado(estado, cfg)
        print(f"✅ {enviados} produtos enviados.")
    elif cmd == "ciclo":
        rodar_ciclo_unico()
    elif cmd in ("descobrir-chat", "descobrir_chat", "descobrirchat"):
        descobrir_chat()
    elif cmd == "simular":
        simular()
    elif cmd == "logs":
        try:
            with open(ARQ_LOG, encoding="utf-8") as f:
                print("".join(f.readlines()[-40:]))
        except OSError:
            print("Ainda nao ha registros.")
    else:
        print(__doc__)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nInterrompido.")
