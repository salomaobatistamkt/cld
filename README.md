# Tatame

App de Jiu-Jitsu feito com Expo (SDK 58) e TypeScript.

## Abas

- **Aprender**: 143 técnicas organizadas em "A Escada" (por faixa). Tem busca por nome e sinônimos em português, inglês e japonês, filtros de faixa e situação, ficha da técnica com vídeos, etapas (Estudei / Fiz drill / Tentei no rola) e navegação em teia (Leva a / Chega de). Também traz 5 caminhos temáticos, 32 ideias e 20 regras IBJJF por faixa.
- **Meu jogo**: faixa e graus, técnicas adicionadas, o que mais funciona no rola e a Biblioteca de vídeos em pastas.
- **Treinar**: faixa da semana, sequência com gráfico de 12 semanas, tempo de tatame por mês, Compor (registro de treino com técnicas tentadas e acertadas), sessão ao vivo e timer de rounds com vibração e aviso.
- **Agenda**: calendário do mês, horários fixos com lembrete semanal, foco da semana e registro de treino em qualquer dia.

Tudo fica salvo no próprio celular.

## Rodar

```bash
npm install
npx expo start        # abre no Expo Go (leia o QR code)
npm test              # testes
npm run typecheck
```

## APK e IPA

A cada push na branch `tatame`, o GitHub Actions (`.github/workflows/build.yml`) roda os testes e gera:

- `Tatame.apk` para Android
- `Tatame-sem-assinatura.ipa` para iPhone, para instalar com Sideloadly ou AltStore

Os dois arquivos aparecem em **Releases** do repositório.
