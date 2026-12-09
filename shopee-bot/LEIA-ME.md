# Garimpeiro Shopee → Telegram (v2)

Roda sozinho no celular, de graça. Todo dia ele garimpa produtos na Shopee,
filtra os melhores e manda **15 produtos no seu Telegram, com foto, preço, nota,
vendas, comissão e o seu link de afiliado**, espalhados das 8h às 22h.

---

## ANTES DE COMEÇAR: separe estas 3 coisas

| # | O quê | Onde conseguir |
|---|---|---|
| 1 | **App ID** e **Secret** da Shopee | affiliate.shopee.com.br → menu **Open API**. Se aparecer "solicitar acesso", solicite. A liberação é manual e pode levar alguns dias. **Sem isso o bot não funciona.** |
| 2 | **Token do bot do Telegram** | No Telegram, abra **@BotFather** → `/newbot` → dê um nome → nome de usuário terminando em `bot` → copie o token (`123456789:AAH...`). |
| 3 | **Apps no celular** | Pelo **F-Droid** (f-droid.org): instale **Termux** e **Termux:Boot**. ⚠️ Não use o Termux da Play Store, ele está abandonado e quebra a instalação. |

O chat_id **você não precisa procurar**: o assistente descobre sozinho.

---

## INSTALAÇÃO (uma vez, ~10 min)

**1. Baixe o projeto no celular.** No navegador do celular, logado no GitHub, abra:

```
https://github.com/salomaobatistamkt/cld/archive/refs/heads/claude/magical-hopper-bv2dc5.zip
```
O arquivo vai para a pasta Downloads.

**2. Abra o Termux e cole estes comandos** (um de cada vez):

```bash
termux-setup-storage
```
(toque em **Permitir**)

```bash
pkg install -y unzip
```

```bash
unzip -o "$(ls -t ~/storage/downloads/cld*.zip | head -1)" -d ~/ && bash ~/cld-*/shopee-bot/instalar.sh
```

**3. Responda o assistente.** Ele pede cada chave e **testa na hora**:
- cole o App ID e o Secret da Shopee → ✅ ou a explicação do erro;
- cole o token do Telegram → ele mostra `t.me/seubot`: abra, toque em **INICIAR** e ele reconhece você;
- escolha o destino: **Enter** para receber no seu privado, ou o `@` do seu canal/grupo (o bot precisa ser **admin** lá);
- nichos, meta diária e se quer a IA local.

**4. Ajustes do Android (obrigatórios, uma vez):**
- **Configurações → Apps → Termux → Bateria → Sem restrições**
  (no Motorola: *Otimização de bateria → Termux → Não otimizar*).
- **Abra o app Termux:Boot uma vez** (é isso que liga o bot quando o celular reinicia).
- Celular **na tomada e no Wi-Fi**. Para sair do Termux use o botão **Home**, nunca `exit`.

Pronto: chega no Telegram "✅ Garimpeiro ligado".

---

## NO DIA A DIA: tudo pelo Telegram

Mande no chat privado com o seu bot:

| Comando | O que faz |
|---|---|
| `/status` | quantos foram enviados hoje, último envio, último problema |
| `/agora 3` | manda 3 produtos agora, fora do horário |
| `/buscar air fryer` | garimpa um termo específico na hora |
| `/addnicho pet` · `/delnicho pet` · `/nichos` | gerencia os nichos |
| `/meta 20` | muda a meta diária |
| `/pausar` · `/retomar` | pausa ou volta a enviar |

Todo dia às 22h chega um **📊 resumo**. Se algo der errado, chega um **⚠️ alerta**
explicando o problema e como resolver. Você não precisa abrir o Termux.

---

## GARGALOS JÁ PREVISTOS (e o que o bot faz sozinho)

| Problema | Solução automática |
|---|---|
| Celular desligou ou ficou sem internet de manhã | A meta é **recalculada**: ele recupera os atrasados nos próximos ciclos (até 5 por vez). |
| Android "mata" o Termux | Wake-lock, religa ao abrir o Termux e religa no boot (Termux:Boot). |
| Celular reiniciou | Termux:Boot liga o bot 20s depois. |
| Internet caiu no meio | Até 4 tentativas com espera crescente; nada se perde. |
| Shopee: "limite de requisições" (10030) | Espera 1, 2, 3 min… e continua. A lista é reaproveitada por 6h, com poucas consultas. |
| Relógio do celular errado (assinatura recusada) | Lê a hora do servidor da Shopee e compensa a diferença. |
| Shopee mudou o nome de algum campo | Remove o campo opcional e continua. |
| App ID/Secret errado, ou sem acesso à Open API (10020/10035) | Alerta no Telegram com a explicação; tenta de novo a cada 1h. |
| Telegram não consegue puxar a foto da Shopee | Baixa a foto e envia o arquivo. Se mesmo assim falhar, envia o texto e o link gera a prévia com a imagem. |
| Telegram: "muitas mensagens" (429) | Espera o tempo pedido e reenvia. |
| Produto sem link de afiliado | Gera o link curto de afiliado pela API. |
| Poucos produtos passam no filtro | Afrouxa os filtros em 2 níveis; se ainda faltar, avisa e sugere nichos. |
| Produto repetido / mesma loja dominando | Não repete por 30 dias, bloqueia nomes iguais de lojas diferentes, máx. 2 por loja/dia. |
| Arquivo corrompido (celular desligou gravando) | Gravação segura + cópia de backup automática. |
| Rodar duas vezes sem querer | Trava de instância única. |
| IA local lenta, sem memória ou não instalada | Desliga a IA no ciclo e envia **sem a frase**; nunca atrasa os produtos. |
| Erro no `config.json` | Você nem precisa editá-lo: use os comandos do Telegram ou `python bot.py configurar`. |
| Log enchendo o celular | Rotação automática (máx. ~2 MB). |

---

## SE PRECISAR (dentro do Termux)

```bash
cd ~/garimpeiro
python bot.py diagnostico   # testa TUDO e manda o relatório no Telegram
python bot.py status
python bot.py logs
python bot.py reiniciar
python bot.py configurar    # refaz as chaves
```

| Sintoma | Causa provável |
|---|---|
| Alerta "ainda NÃO tem acesso à Open API" | Solicite o acesso no painel de afiliados e aguarde a aprovação. |
| Nada chega e `/status` não responde | Serviço parado: abra o Termux (ele religa sozinho) e confira a bateria "Sem restrições". |
| Chega no privado mas não no canal | O bot não é admin do canal. |
| `apt`/`pkg` dá erro na instalação | Rode `termux-change-repo`, escolha outro espelho e rode `bash ~/garimpeiro/instalar.sh`. |

**Atualizar no futuro:** baixe o ZIP novo e repita o passo 2 da instalação.
Suas chaves e o histórico são mantidos.
