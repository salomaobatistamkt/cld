import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { TechRow } from '../components/TechRow';
import { BeltBadge, Button, Card, Empty, Field, IconButton, Screen, SectionLabel, Sheet, Stepper } from '../components/ui';
import { SITUATIONS, Situation, TECHNIQUES } from '../data/techniques';
import { useNav } from '../lib/nav';
import { attemptTotals, progressLevel } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { BELTS, beltColors, colors, space, type } from '../theme';
import { Stat } from './Learn';

function confirm(title: string, msg: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (globalThis.confirm?.(`${title}\n\n${msg}`)) onOk();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Apagar', style: 'destructive', onPress: onOk },
  ]);
}
export { confirm };

export function MeuJogo() {
  const nav = useNav();
  const { state } = useStore();
  const mine = TECHNIQUES.filter((t) => state.progress[t.id]?.inGame);
  const studied = TECHNIQUES.filter((t) => progressLevel(state.progress[t.id]) > 0).length;
  const done = TECHNIQUES.filter((t) => progressLevel(state.progress[t.id]) === 3).length;
  const totals = attemptTotals(state.sessions);
  const best = Object.entries(totals)
    .filter(([, v]) => v.tried >= 3)
    .sort((a, b) => b[1].hit / b[1].tried - a[1].hit / a[1].tried)
    .slice(0, 3);

  const bySit = new Map<Situation, typeof mine>();
  for (const t of mine) bySit.set(t.situation, [...(bySit.get(t.situation) ?? []), t]);

  const { belt, degrees } = state.profile;
  return (
    <Screen title="Meu jogo">
      <Card onPress={() => nav.push({ name: 'belt' })} style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={type.label}>Minha faixa</Text>
            <BeltBadge belt={belt} degrees={degrees} size="lg" />
            <Text style={type.small}>
              {beltColors[belt].label}
              {degrees ? ` · ${degrees} grau${degrees > 1 ? 's' : ''}` : ''}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <Stat label="No meu jogo" value={String(mine.length)} />
          <Stat label="Em estudo" value={String(studied)} />
          <Stat label="Concluídas" value={String(done)} />
        </View>
      </Card>

      <Card onPress={() => nav.push({ name: 'library' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="albums-outline" size={24} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Text style={type.h3}>Biblioteca</Text>
          <Text style={type.small}>
            {state.folders.length} pasta{state.folders.length === 1 ? '' : 's'} · {state.folders.reduce((a, f) => a + f.videos.length, 0)} vídeos
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
      </Card>

      {best.length ? (
        <>
          <SectionLabel>O que mais funciona no rola</SectionLabel>
          <Card style={{ gap: 8 }}>
            {best.map(([id, v]) => {
              const t = TECHNIQUES.find((x) => x.id === id);
              return (
                <View key={id} style={{ flexDirection: 'row' }}>
                  <Text style={[type.body, { flex: 1 }]}>{t?.name ?? id}</Text>
                  <Text style={type.small}>
                    {v.hit}/{v.tried} · {Math.round((v.hit / v.tried) * 100)}%
                  </Text>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      <SectionLabel>Técnicas do meu jogo</SectionLabel>
      {mine.length ? (
        [...bySit.entries()].map(([sit, list]) => (
          <View key={sit} style={{ gap: 6 }}>
            <Text style={type.h3}>{SITUATIONS[sit]}</Text>
            <Card style={{ paddingVertical: 0 }}>
              {list.map((t) => (
                <TechRow key={t.id} t={t} />
              ))}
            </Card>
          </View>
        ))
      ) : (
        <Empty icon="star-outline" title="Seu jogo está vazio" text="Abra uma técnica em Aprender e toque em “Adicionar ao meu jogo”." />
      )}
    </Screen>
  );
}

export function BeltScreen() {
  const nav = useNav();
  const { state, update } = useStore();
  const { belt, degrees } = state.profile;
  return (
    <Screen title="Definir a faixa" onBack={nav.pop}>
      <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
        <BeltBadge belt={belt} degrees={degrees} size="lg" />
        <Text style={type.h2}>{beltColors[belt].label}</Text>
      </Card>
      <SectionLabel>Faixa</SectionLabel>
      {BELTS.map((b) => (
        <Card key={b} onPress={() => update((s) => ({ ...s, profile: { ...s.profile, belt: b } }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BeltBadge belt={b} />
          <Text style={[type.body, { flex: 1 }]}>{beltColors[b].label}</Text>
          {b === belt ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : null}
        </Card>
      ))}
      <SectionLabel>Graus</SectionLabel>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[type.body, { flex: 1 }]}>Graus na faixa</Text>
        <Stepper value={degrees} min={0} max={4} onChange={(v) => update((s) => ({ ...s, profile: { ...s.profile, degrees: v } }))} />
      </Card>
      <Text style={type.small}>A faixa define o que aparece em “Próximos em qualquer ordem” e as regras mostradas primeiro.</Text>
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
    update((s) => ({
      ...s,
      folders: s.folders.map((f) => (f.id === addTo ? { ...f, videos: [...f.videos, { id: newId(), title: vTitle.trim() || url, url }] } : f)),
    }));
    setVTitle('');
    setVUrl('');
    setAddTo(null);
  };

  return (
    <Screen title="Biblioteca" subtitle="Seus vídeos organizados em pastas" onBack={nav.pop} right={<IconButton icon="folder-open-outline" label="Nova pasta" onPress={() => setNewFolder(true)} />}>
      {state.folders.map((f) => (
        <Card key={f.id} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="folder" size={20} color={colors.accent} />
            <Text style={[type.h3, { flex: 1 }]}>{f.name}</Text>
            <IconButton icon="add" label="Adicionar vídeo" onPress={() => setAddTo(f.id)} />
            {f.id !== 'favoritos' ? (
              <IconButton
                icon="trash-outline"
                label="Apagar pasta"
                color={colors.danger}
                onPress={() => confirm('Apagar pasta?', `"${f.name}" e seus vídeos serão removidos.`, () => update((s) => ({ ...s, folders: s.folders.filter((x) => x.id !== f.id) })))}
              />
            ) : null}
          </View>
          {f.videos.length ? (
            f.videos.map((v) => (
              <Pressable key={v.id} onPress={() => Linking.openURL(v.url)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                <Ionicons name="play-circle" size={22} color="#FF3B30" />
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
            <Text style={type.small}>Pasta vazia. Salve vídeos pela ficha da técnica ou cole um link.</Text>
          )}
        </Card>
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
