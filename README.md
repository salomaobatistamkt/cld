# Mangekyou Jiu-Jitsu

App de Jiu-Jitsu feito com Expo (SDK 58) e TypeScript. Visual escuro inspirado na estética japonesa (tinta sumi, vermelho shu, ondas seigaiha, ensō), com animações suaves.

## Abas

- **Treino** (primeira aba): iniciar treino ao vivo, registrar treino, timer de rounds, semana, sequência, tempo de tatame, foco e últimos treinos.
- **Técnicas**: 143 técnicas por posição (sem precisar digitar), A Escada por faixa, busca em PT/EN/JP, caminhos, princípios e regras IBJJF. Cada técnica tem um vídeo do YouTube escolhido (até 10 min, Shorts de preferência) tocando dentro do app.
- **Agenda**: calendário, horários fixos com lembrete semanal e foco da semana.
- **Meu treino**: faixa e graus, números, o que mais encaixa no rola, técnicas em estudo, histórico e biblioteca.

## Scripts

- `scripts/buscar-videos.py`: busca os vídeos no YouTube (precisa de acesso a www.youtube.com).
- `scripts/gen-videos.py scripts/data/videos.json scripts/data/overrides.json`: gera `src/data/videos.ts` (os overrides são as escolhas revisadas à mão).
- `scripts/gen-logo.py scripts/data/logo-original.png`: gera o logo 3D, as camadas animadas e os ícones.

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

- `Tatame.apk` para Android (Mangekyou Jiu-Jitsu)
- `Tatame-sem-assinatura.ipa` para iPhone, para instalar com Sideloadly ou AltStore

Os dois arquivos aparecem em **Releases** do repositório.
