#!/data/data/com.termux/files/usr/bin/bash
# Instalador para o Termux (Android). Rode: bash instalar.sh
set -e
cd "$(dirname "$0")"

echo ">> Atualizando pacotes..."
pkg update -y && pkg upgrade -y
pkg install -y python cronie termux-services termux-api

echo ">> Instalando IA local (Ollama) - opcional, ~1 GB de download..."
if pkg install -y ollama; then
  (ollama serve > /dev/null 2>&1 &) ; sleep 5
  ollama pull qwen2.5:1.5b || echo "!! Nao baixou o modelo; o bot usa legenda padrao."
else
  echo "!! Ollama nao instalado; o bot usa legenda padrao."
fi

[ -f config.json ] || cp config.exemplo.json config.json

echo ">> Agendando: 3 envios por dia (9h, 13h e 19h), 5 produtos cada = 15/dia"
PASTA="$(pwd)"
( crontab -l 2>/dev/null | grep -v "shopee-bot" ; \
  echo "0 9,13,19 * * * cd $PASTA && (pgrep -x ollama >/dev/null || ollama serve >/dev/null 2>&1 &) ; sleep 5 ; python bot.py # shopee-bot" \
) | crontab -

sv-enable crond 2>/dev/null || true
termux-wake-lock || true

echo
echo "Pronto! Agora edite o config.json com suas chaves:  nano config.json"
echo "Teste sem chaves:  python bot.py --simular"
echo "Teste de verdade:  python bot.py"
