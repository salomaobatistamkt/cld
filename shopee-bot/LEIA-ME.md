# Garimpeiro Shopee → Telegram (roda no celular, grátis)

Todo dia o bot busca produtos na Shopee, filtra os melhores e manda para o seu Telegram
**15 produtos com foto, preço, nota, vendas, comissão e o seu link de afiliado**.

- Sem custo: Termux, Python, Ollama, API de Afiliados e Telegram são gratuitos.
- Não repete produto já enviado.
- A IA local (opcional) escreve uma frase de divulgação. Se ela não estiver rodando, o bot
  envia mesmo assim, com legenda padrão.

## Passo 1: ter acesso à API de Afiliados da Shopee
1. Cadastre-se em **affiliate.shopee.com.br** e aguarde a aprovação.
2. No painel, procure **Open API / API** e solicite acesso.
3. Anote o **App ID** e a **Secret** (chave secreta).

## Passo 2: criar o bot do Telegram
1. No Telegram, abra o **@BotFather** → `/newbot` → escolha um nome → copie o **token**.
2. Abra o seu bot novo e mande um "oi".
3. No navegador, acesse `https://api.telegram.org/botSEU_TOKEN/getUpdates` e copie o número
   em `"chat":{"id": ...}`. Esse é o seu **chat_id**.
   (Para mandar num grupo ou canal, adicione o bot lá como administrador e use o id do grupo.)

## Passo 3: instalar no celular
1. Instale o **Termux pelo F-Droid** (f-droid.org). Não use a versão da Play Store.
2. Instale também o app **Termux:API** pelo F-Droid.
3. No Termux:
   ```bash
   pkg install -y git
   git clone https://github.com/salomaobatistamkt/cld.git
   cd cld/shopee-bot
   bash instalar.sh
   nano config.json      # cole App ID, Secret, token e chat_id
   python bot.py --simular   # teste sem internet/chaves
   python bot.py             # primeiro envio de verdade
   ```
   > Se o repositório for privado, copie a pasta `shopee-bot` para o celular de outro jeito
   > (Google Drive, cabo USB) e rode `bash instalar.sh` dentro dela.

## Passo 4: deixar rodando sozinho
- O instalador agenda 3 envios por dia (**9h, 13h e 19h**, com 5 produtos cada = 15/dia).
- Nas configurações do Android: **Bateria → Termux → Sem restrições** (tire da otimização).
- Deixe o celular na tomada e com Wi-Fi.
- A notificação do Termux deve continuar ativa ("wake lock").

## Ajustando o garimpo (`config.json`)
| Campo | O que faz |
|---|---|
| `palavras_chave` | Nichos que você quer buscar |
| `produtos_por_dia` | Meta diária (padrão 15) |
| `ordenacao` | 2 = mais vendidos, 5 = maior comissão, 1 = relevância |
| `filtros.comissao_minima_pct` | Comissão mínima em % |
| `filtros.vendas_minimas` | Mínimo de vendas do produto |
| `filtros.nota_minima` | Nota mínima (ex.: 4.6) |
| `filtros.preco_minimo` / `preco_maximo` | Faixa de preço em R$ |
| `usar_ia_local` | `true` usa a IA do celular para a frase; `false` desliga |

Se vierem menos de 15 produtos, afrouxe os filtros ou adicione palavras-chave.

## Problemas comuns
- **Nada chega no Telegram:** confira o token e o chat_id e se você mandou "oi" ao bot.
- **"Erro da API Shopee":** App ID ou Secret errados, ou o acesso à API ainda não foi liberado.
- **Parou de rodar à noite:** o Android matou o Termux. Revise a bateria (Passo 4).
- **Histórico:** veja o arquivo `bot.log`.
