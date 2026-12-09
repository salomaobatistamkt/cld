#!/data/data/com.termux/files/usr/bin/bash
# =====================================================================
#  Instalador do GARIMPEIRO SHOPEE -> TELEGRAM (Termux / Android)
#  Rode:  bash instalar.sh
#  Pode rodar de novo quantas vezes quiser (atualiza sem perder nada).
# =====================================================================
set -u
ORIGEM="$(cd "$(dirname "$0")" && pwd)"
DESTINO="$HOME/garimpeiro"
APT_OPTS="-y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold"
export DEBIAN_FRONTEND=noninteractive

passo() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }
ok()    { printf '\033[1;32m  ✔ %s\033[0m\n' "$1"; }
aviso() { printf '\033[1;33m  ! %s\033[0m\n' "$1"; }
erro()  { printf '\033[1;31m  ✘ %s\033[0m\n' "$1"; }

if [ ! -d /data/data/com.termux ]; then
  aviso "Isto nao parece o Termux. O instalador foi feito para o Termux no Android."
fi

termux-wake-lock 2>/dev/null || true

# ---------------------------------------------------------------- 1
passo "1/6 Atualizando o Termux (pode levar alguns minutos)"
if ! apt-get update; then
  erro "Nao consegui atualizar a lista de pacotes."
  echo "    Rode:  termux-change-repo  (escolha 'Mirror group' > 'All mirrors' ou outro)"
  echo "    e depois rode este instalador de novo:  bash $ORIGEM/instalar.sh"
  exit 1
fi
apt-get $APT_OPTS full-upgrade || aviso "A atualizacao geral teve avisos; seguindo."
if ! apt-get $APT_OPTS install python; then
  erro "Nao consegui instalar o Python. Rode 'termux-change-repo' e tente de novo."
  exit 1
fi
ok "Python $(python --version 2>&1 | cut -d' ' -f2) instalado"

# ---------------------------------------------------------------- 2
passo "2/6 Copiando o Garimpeiro para $DESTINO"
mkdir -p "$DESTINO"
if [ "$ORIGEM" != "$DESTINO" ]; then
  cp -f "$ORIGEM/bot.py" "$ORIGEM/LEIA-ME.md" "$ORIGEM/instalar.sh" "$ORIGEM/config.exemplo.json" "$DESTINO/"
fi
chmod +x "$DESTINO/bot.py" "$DESTINO/instalar.sh"
python -m py_compile "$DESTINO/bot.py" && ok "Arquivos no lugar"

# Se ja estava rodando (atualizacao), para para trocar a versao
python "$DESTINO/bot.py" parar >/dev/null 2>&1 || true
# Remove agendamento da versao antiga (cron), se existir
if command -v crontab >/dev/null 2>&1; then
  (crontab -l 2>/dev/null | grep -v "shopee-bot") | crontab - 2>/dev/null || true
fi

# ---------------------------------------------------------------- 3
passo "3/6 IA local (opcional: escreve uma frase para cada produto)"
echo "  Ocupa ~1,3 GB e e lenta no Moto G8 Power (~30-90s por frase)."
echo "  SEM ela o bot funciona igual, so que sem a frase."
printf "  Instalar a IA local? [s/N] "
read -r RESP_IA </dev/tty || RESP_IA="n"
SEM_IA="--sem-ia"
case "$RESP_IA" in
  s|S|sim|SIM)
    if apt-get $APT_OPTS install ollama; then
      SEM_IA=""   # IA ligada; se o modelo nao baixar agora, o bot baixa sozinho depois
      (ollama serve >/dev/null 2>&1 &); sleep 6
      BAIXOU=0
      for t in 1 2 3; do
        if ollama pull qwen2.5:1.5b; then BAIXOU=1; break; fi
        aviso "Download falhou (tentativa $t/3); tentando de novo..."; sleep 10
      done
      if [ "$BAIXOU" = 1 ]; then ok "IA local pronta (qwen2.5:1.5b)"
      else aviso "Modelo nao baixou agora; o bot envia sem frase e tenta baixar sozinho depois."; fi
    else
      aviso "Pacote ollama indisponivel neste Termux; seguindo sem IA."
    fi
    ;;
  *) ok "Seguindo sem IA local (pode instalar depois rodando este instalador de novo)";;
esac

# ---------------------------------------------------------------- 4
passo "4/6 Auto-inicio"
mkdir -p "$HOME/.termux/boot"
cat > "$HOME/.termux/boot/garimpeiro.sh" <<EOF
#!/data/data/com.termux/files/usr/bin/sh
# Liga o Garimpeiro quando o celular reinicia (precisa do app Termux:Boot)
termux-wake-lock
sleep 20
python "$DESTINO/bot.py" iniciar --silencioso
EOF
chmod +x "$HOME/.termux/boot/garimpeiro.sh"
LINHA="python \"$DESTINO/bot.py\" iniciar --silencioso 2>/dev/null"
touch "$HOME/.bashrc"
grep -qF "garimpeiro/bot.py\" iniciar" "$HOME/.bashrc" || echo "$LINHA" >> "$HOME/.bashrc"
ok "Liga sozinho ao abrir o Termux e ao reiniciar o celular (com Termux:Boot)"

# ---------------------------------------------------------------- 5
passo "5/6 Configuracao (suas chaves - cada uma e testada na hora)"
cd "$DESTINO" || exit 1
REFAZER="s"
if [ -f config.json ]; then
  printf "  Ja existe uma configuracao. Refazer? [s/N] "
  read -r REFAZER </dev/tty || REFAZER="n"
fi
case "$REFAZER" in
  s|S|sim|SIM) python bot.py configurar $SEM_IA </dev/tty ;;
  *) ok "Mantendo a configuracao atual" ;;
esac

# ---------------------------------------------------------------- 6
passo "6/6 Ligando o Garimpeiro"
python bot.py iniciar

cat <<'FIM'

=====================================================================
 PRONTO! Faltam 3 ajustes no ANDROID (so uma vez, nao pule):

 1) Configuracoes > Apps > Termux > Bateria > "Sem restricoes"
    (Motorola: "Otimizacao de bateria" > Termux > "Nao otimizar")
 2) Instale o app "Termux:Boot" pelo F-Droid e ABRA ele uma vez.
 3) Deixe o celular na tomada, no Wi-Fi, e NAO feche o Termux
    pelo "exit" (pode so sair do app com o botao Home).

 Comandos uteis (dentro do Termux):
   cd ~/garimpeiro
   python bot.py status        -> como esta
   python bot.py diagnostico   -> testa tudo
   python bot.py logs          -> ultimos registros
 Ou direto no Telegram: /status  /agora  /buscar termo  /ajuda
=====================================================================
FIM
