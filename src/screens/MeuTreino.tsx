import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { Hanko } from '../components/deco';
import { TechRow } from '../components/TechRow';
import { Appear, BeltBadge, Button, Card, Empty, Field, IconButton, PressableScale, ProgressBar, Screen, SectionLabel, Sheet, Stepper } from '../components/ui';
import { SITUATIONS, Situation, TECHNIQUES, TECH_BY_ID } from '../data/techniques';
import { formatMinutes } from '../lib/dates';
import { useNav } from '../lib/nav';
import { attemptTotals, progressLevel, totalMinutes } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { BELTS, beltColors, colors, fonts, radius, space, type } from '../theme';
import { Stat } from './Learn';

export function confirm(title: string, msg: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${msg}`)) onOk();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Apagar', style: 'destructive', onPress: onOk },
  ]);
}

export function MeuTreino() {
  const nav = useNav();
  const { state } = useStore();
  const { belt, degrees } = state.profile;
  const mine = TECHNIQUES.filter((t) => state.progress[t.id]?.inGame);
  const done = TECHNIQUES.filter((t) => progressLevel(state.progress[t.id]) === 3).length;
  const hours = totalMinutes(state.sessions) / 60;
  const totals = attemptTotals(state.sessions);
  const ranked = Object.entries(totals)
    .filter(([, v]) => v.tried > 0)
    .sort((a, b) => b[1].hit / b[1].tried - a[1].hit / a[1].tried || b[1].tried - a[1].tried)
    .slice(0, 5);
  const bySit = new Map<Situation, typeof mine>();
  for (const t of mine) bySit.set(t.situation, [...(bySit.get(t.situation) ?? []), t]);

  return (
    <Screen title="Meu treino" info="Sua faixa, seus números, o que mais encaixa no rola e as técnicas que você está estudando.">
      {/* Faixa */}
      <Appear index={0}>
        <PressableScale onPress={() => nav.push({ name: 'belt' })} scaleTo={0.98} style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.06)', padding: space.lg, gap: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Hanko icon="ribbon" size={52} />
            <View style={{ flex: 1 }}>
              <Text style={type.label}>Minha faixa</Text>
              <Text style={type.h2}>
                {beltColors[belt].label}
                {degrees ? ` · ${degrees}º grau` : ''}
              </Text>
            </View>
            <Ionicons name="create-outline" size={18} color={colors.textDim} />
          </View>
          <BeltBadge belt={belt} degrees={degrees} size="lg" />
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            <Stat label="treinos" value={String(state.sessions.length)} />
            <Stat label="horas" value={hours >= 10 ? String(Math.round(hours)) : hours.toFixed(1).replace('.', ',')} />
            <Stat label="dominadas" value={String(done)} />
          </View>
        </PressableScale>
      </Appear>

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Appear index={1} style={{ flex: 1 }}>
          <Card onPress={() => nav.push({ name: 'history' })} style={{ gap: 4 }}>
            <Ionicons name="time" size={24} color={colors.shu} />
            <Text style={type.bodyBold}>Histórico</Text>
            <Text style={[type.small, { fontSize: 11.5 }]}>{formatMinutes(totalMinutes(state.sessions))} no tatame</Text>
          </Card>
        </Appear>
        <Appear index={2} style={{ flex: 1 }}>
          <Card onPress={() => nav.push({ name: 'library' })} style={{ gap: 4 }}>
            <Ionicons name="albums" size={24} color={colors.shu} />
            <Text style={type.bodyBold}>Biblioteca</Text>
            <Text style={[type.small, { fontSize: 11.5 }]}>{state.folders.reduce((a, f) => a + f.videos.length, 0)} vídeos salvos</Text>
          </Card>
        </Appear>
      </View>

      <SectionLabel info="Ranking das técnicas com mais acertos. Ao registrar um treino, marque as técnicas que tentou e quantas vezes encaixou.">O que mais encaixa no rola</SectionLabel>
      {ranked.length ? (
        <Card style={{ gap: space.md }}>
          {ranked.map(([id, v], i) => {
            const pct = v.hit / v.tried;
            return (
              <Appear key={id} index={i}>
                <Pressable onPress={() => nav.push({ name: 'tech', id })} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row' }}>
                    <Text style={[type.bodyBold, { flex: 1 }]}>{TECH_BY_ID[id]?.name ?? id}</Text>
                    <Text style={type.small}>
                      {v.hit}/{v.tried} · <Text style={{ color: colors.text, fontFamily: fonts.bodyBold }}>{Math.round(pct * 100)}%</Text>
                    </Text>
                  </View>
                  <ProgressBar value={pct} color={pct >= 0.5 ? colors.shu : colors.kin} />
                </Pressable>
              </Appear>
            );
          })}
        </Card>
      ) : (
        <Text style={type.small}>Nada registrado ainda.</Text>
      )}

      <SectionLabel>Estudando agora</SectionLabel>
      {mine.length ? (
        [...bySit.entries()].map(([sit, list]) => (
          <View key={sit} style={{ gap: 6 }}>
            <Text style={[type.small, { fontFamily: fonts.bodyBold, color: colors.textDim }]}>{SITUATIONS[sit]}</Text>
            <Card style={{ paddingVertical: 0 }}>
              {list.map((t, i) => (
                <TechRow key={t.id} t={t} index={undefined} animate={i < 8} />
              ))}
            </Card>
          </View>
        ))
      ) : (
        <Empty
         
          icon="book-outline"
         
          title="Nenhuma técnica em estudo"
          text="Abra uma técnica e toque em “Estudar no meu treino” para acompanhar aqui."
          action={<Button label="Ver técnicas" variant="ghost" icon="arrow-forward" onPress={() => nav.goTab('tecnicas')} style={{ marginTop: space.sm }} />}
        />
      )}
    </Screen>
  );
}

export function BeltScreen() {
  const nav = useNav();
  const { state, update } = useStore();
  const { belt, degrees } = state.profile;
  return (
    <Screen title="Minha faixa" onBack={nav.pop}>
      <Card style={{ alignItems: 'center', gap: space.lg, paddingVertical: space.xl }}>
        <Hanko icon="ribbon" size={64} />
        <BeltBadge belt={belt} degrees={degrees} size="lg" />
        <Text style={type.h2}>{beltColors[belt].label}</Text>
      </Card>
      <SectionLabel>Faixa</SectionLabel>
      {BELTS.map((b, i) => (
        <Appear key={b} index={i}>
          <Card onPress={() => update((s) => ({ ...s, profile: { ...s.profile, belt: b } }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: b === belt ? colors.shu : colors.border }}>
            <BeltBadge belt={b} size="md" />
            <Text style={[type.bodyBold, { flex: 1 }]}>{beltColors[b].label}</Text>
            {b === belt ? <Ionicons name="checkmark-circle" size={22} color={colors.shu} /> : null}
          </Card>
        </Appear>
      ))}
      <SectionLabel>Graus</SectionLabel>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[type.body, { flex: 1 }]}>Graus na faixa</Text>
        <Stepper value={degrees} min={0} max={4} onChange={(v) => update((s) => ({ ...s, profile: { ...s.profile, degrees: v } }))} />
      </Card>
    </Screen>
  );
}

export function LibraryScreen() {
  const nav = useNav();
  const { state, update } = useStore();
  const [newFolder, setNewFolder] = useState(false);
  const [name, setName] = useState('');
  const [addTo, setAddTo] = useState<string | null>(null);
  const [vTitle, setVTitle] = useState('');
  const [vUrl, setVUrl] = useState('');

  const createFolder = () => {
    if (!name.trim()) return;
    update((s) => ({ ...s, folders: [...s.folders, { id: newId(), name: name.trim(), videos: [] }] }));
    setName('');
    setNewFolder(false);
  };
  const addVideo = () => {
    if (!addTo || !vUrl.trim()) return;
    const url = /^https?:\/\//.test(vUrl.trim()) ? vUrl.trim() : `https://${vUrl.trim()}`;
    update((s) => ({ ...s, folders: s.folders.map((f) => (f.id === addTo ? { ...f, videos: [...f.videos, { id: newId(), title: vTitle.trim() || url, url }] } : f)) }));
    setVTitle('');
    setVUrl('');
    setAddTo(null);
  };

  return (
    <Screen title="Biblioteca" info="Seus vídeos salvos, organizados em pastas." onBack={nav.pop} right={<IconButton icon="folder-open-outline" label="Nova pasta" onPress={() => setNewFolder(true)} />}>
      {state.folders.map((f, i) => (
        <Appear key={f.id} index={i}>
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="folder" size={20} color={colors.kin} />
              <Text style={[type.h3, { flex: 1 }]}>{f.name}</Text>
              <IconButton icon="add" label="Adicionar vídeo" size={32} onPress={() => setAddTo(f.id)} />
              {f.id !== 'favoritos' ? (
                <IconButton
                  icon="trash-outline"
                  label="Apagar pasta"
                  size={32}
                  color={colors.danger}
                  onPress={() => confirm('Apagar pasta?', `"${f.name}" e seus vídeos serão removidos.`, () => update((s) => ({ ...s, folders: s.folders.filter((x) => x.id !== f.id) })))}
                />
              ) : null}
            </View>
            {f.videos.length ? (
              f.videos.map((v) => (
                <Pressable key={v.id} onPress={() => Linking.openURL(v.url)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                  <Ionicons name="play-circle" size={22} color={colors.shu} />
                  <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>
                    {v.title}
                  </Text>
                  <Ionicons
                    name="close"
                    size={18}
                    color={colors.textFaint}
                    onPress={() => update((s) => ({ ...s, folders: s.folders.map((x) => (x.id === f.id ? { ...x, videos: x.videos.filter((y) => y.id !== v.id) } : x)) }))}
                  />
                </Pressable>
              ))
            ) : (
              <Text style={type.small}>Pasta vazia.</Text>
            )}
          </Card>
        </Appear>
      ))}

      <Sheet visible={newFolder} onClose={() => setNewFolder(false)} title="Nova pasta">
        <Field label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Guarda De la Riva" autoFocus />
        <Button label="Criar pasta" onPress={createFolder} disabled={!name.trim()} />
      </Sheet>
      <Sheet visible={!!addTo} onClose={() => setAddTo(null)} title="Adicionar vídeo">
        <Field label="Título" value={vTitle} onChangeText={setVTitle} placeholder="Ex.: Detalhe do triângulo" />
        <Field label="Link" value={vUrl} onChangeText={setVUrl} placeholder="https://youtube.com/…" autoCapitalize="none" keyboardType="url" />
        <Button label="Adicionar" onPress={addVideo} disabled={!vUrl.trim()} />
      </Sheet>
    </Screen>
  );
}
