import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Hanko } from '../components/deco';
import { TechRow } from '../components/TechRow';
import { Accordion, Appear, BeltBadge, Button, Card, Chip, ChipRow, Field, PressableScale, ProgressBar, Screen, SectionLabel, Sheet, EASE } from '../components/ui';
import { VideoPlayer, watchUrl } from '../components/VideoPlayer';
import { Anim3D } from '../components/Anim3D';
import { ANIMS } from '../data/anim3d';
import { IDEA_GROUPS, PATHS, RULES, RuleStatus } from '../data/content';
import { KINDS, KIND_ICON, SITUATIONS, TECH_BY_ID, Technique, arrivesFrom, leadsTo, youtubeSearchUrl } from '../data/techniques';
import { VIDEOS } from '../data/videos';
import { useNav } from '../lib/nav';
import { attemptTotals, progressLevel } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { BELTS, Belt, beltColors, colors, fonts, radius, space, type } from '../theme';

const STEPS = [
  { key: 'studied' as const, label: 'Estudei', hint: 'Vi o vídeo e entendi os detalhes', icon: 'eye' as const },
  { key: 'drilled' as const, label: 'Fiz drill', hint: 'Repeti com um parceiro', icon: 'repeat' as const },
  { key: 'tried' as const, label: 'Tentei no rola', hint: 'Usei num treino de verdade', icon: 'flash' as const },
];

export function TechniqueScreen({ id }: { id: string }) {
  const nav = useNav();
  const { state, setProgress, update } = useStore();
  const t = TECH_BY_ID[id];
  const [saveOpen, setSaveOpen] = useState(false);
  if (!t) return <Screen title="Técnica não encontrada" onBack={nav.pop}>{null}</Screen>;
  const p = state.progress[id] ?? {};
  const level = progressLevel(p);
  const totals = attemptTotals(state.sessions)[id];
  const next = leadsTo(id);
  const from = arrivesFrom(id);
  const v = VIDEOS[id];
  const url = v ? watchUrl(v) : youtubeSearchUrl(t);

  const saveVideo = (folderId: string) => {
    update((s) => ({
      ...s,
      folders: s.folders.map((f) => (f.id === folderId && !f.videos.some((x) => x.url === url) ? { ...f, videos: [...f.videos, { id: newId(), title: t.name, url }] } : f)),
    }));
    setSaveOpen(false);
  };

  return (
    <Screen
      title={t.name}
      eyebrow={`${SITUATIONS[t.situation]} · ${KINDS[t.kind]}`}
      info={`Também chamada de: ${[t.nameEn, ...t.synonyms].join(', ')}.`}
      onBack={nav.pop}
      right={
        <PressableScale onPress={() => setProgress(id, { inGame: !p.inGame })} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: p.inGame ? colors.kinSoft : colors.surface2, borderWidth: 1, borderColor: p.inGame ? colors.kin : colors.border }} accessibilityLabel="Estudar no meu treino">
          <Ionicons name={p.inGame ? 'bookmark' : 'bookmark-outline'} size={18} color={p.inGame ? colors.kin : colors.text} />
        </PressableScale>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <BeltBadge belt={t.belt} size="md" />
        <Text style={type.small}>A partir da faixa {beltColors[t.belt].label.toLowerCase()}</Text>
      </View>

      {ANIMS[id] ? (
        <Appear index={1}>
          <SectionLabel>Animação 3D</SectionLabel>
          <View style={{ marginTop: space.sm }}>
            <Anim3D anim={ANIMS[id]} />
          </View>
        </Appear>
      ) : null}

      {v ? (
        <Appear index={1}>
          <VideoPlayer v={v} />
        </Appear>
      ) : (
        <Card onPress={() => Linking.openURL(url)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Ionicons name="logo-youtube" size={26} color="#FF4E45" />
          <Text style={[type.body, { flex: 1 }]}>Ver vídeos desta técnica no YouTube</Text>
          <Ionicons name="open-outline" size={18} color={colors.textDim} />
        </Card>
      )}

      <SectionLabel info="Estudei: viu o vídeo e entendeu os detalhes. Fiz drill: repetiu com um parceiro. Tentei no rola: usou num treino de verdade." right={<Text style={type.small}>{level}/3</Text>}>
        Etapas
      </SectionLabel>
      <Card style={{ gap: 2 }}>
        <ProgressBar value={level / 3} />
        {STEPS.map((s) => {
          const on = !!p[s.key];
          return (
            <Pressable key={s.key} onPress={() => setProgress(id, { [s.key]: !on })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 }}>
              {on ? (
                <Animated.View entering={ZoomIn.duration(380).easing(EASE)}>
                  <Hanko icon={s.icon} size={38} />
                </Animated.View>
              ) : (
                <View style={{ width: 38, height: 38, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={s.icon} size={18} color={colors.textFaint} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={[type.bodyBold, on && { color: colors.text }]}>{s.label}</Text>
              </View>
            </Pressable>
          );
        })}
      </Card>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button
          style={{ flex: 1 }}
          label={p.inGame ? 'No meu treino' : 'Estudar no meu treino'}
          icon={p.inGame ? 'bookmark' : 'bookmark-outline'}
          variant={p.inGame ? 'secondary' : 'primary'}
          onPress={() => setProgress(id, { inGame: !p.inGame })}
        />
        <Button label="Salvar" icon="albums-outline" variant="ghost" onPress={() => setSaveOpen(true)} />
      </View>

      {totals ? (
        <Card style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <Stat label="Tentativas" value={String(totals.tried)} />
          <Stat label="Acertos" value={String(totals.hit)} />
          <Stat label="Aproveitamento" value={totals.tried ? `${Math.round((totals.hit / totals.tried) * 100)}%` : '–'} />
        </Card>
      ) : null}

      <Field label="Minhas anotações" multiline value={p.notes ?? ''} onChangeText={(x) => setProgress(id, { notes: x })} placeholder="Detalhes, pegadas, o que o professor corrigiu…" />

      {next.length ? <Web title="Leva a" list={next} /> : null}
      {from.length ? <Web title="Chega de" list={from} /> : null}

      <Sheet visible={saveOpen} onClose={() => setSaveOpen(false)} title="Salvar na biblioteca">
        {state.folders.map((f) => (
          <Card key={f.id} onPress={() => saveVideo(f.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="folder-outline" size={20} color={colors.kin} />
            <Text style={[type.body, { flex: 1 }]}>{f.name}</Text>
            <Text style={type.small}>{f.videos.length}</Text>
          </Card>
        ))}
      </Sheet>
    </Screen>
  );
}

function Web({ title, list }: { title: string; list: Technique[] }) {
  const nav = useNav();
  return (
    <View>
      <SectionLabel>{title}</SectionLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg, marginTop: space.sm }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
        {list.map((x, i) => (
          <Appear key={x.id} index={i}>
            <PressableScale onPress={() => nav.push({ name: 'tech', id: x.id })} style={{ width: 150, padding: space.md, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', gap: 4, minHeight: 96 }}>
              <Ionicons name={KIND_ICON[x.kind] as never} size={18} color={colors.shu} />
              <Text style={type.bodyBold} numberOfLines={2}>
                {x.name}
              </Text>
              <Text style={[type.small, { fontSize: 11 }]}>{SITUATIONS[x.situation]}</Text>
            </PressableScale>
          </Appear>
        ))}
      </ScrollView>
    </View>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text style={[type.number, { fontSize: 24, color: colors.text }]}>{value}</Text>
      <Text style={[type.small, { fontSize: 11.5 }]}>{label}</Text>
    </View>
  );
}

export function PathScreen({ id }: { id: string }) {
  const nav = useNav();
  const { state } = useStore();
  const p = PATHS.find((x) => x.id === id);
  if (!p) return <Screen title="Caminho" onBack={nav.pop}>{null}</Screen>;
  const done = p.steps.filter((s) => progressLevel(state.progress[s]) === 3).length;
  return (
    <Screen title={p.title} info={p.subtitle} onBack={nav.pop}>
      <Card style={{ gap: 8 }}>
        <Text style={type.body}>
          {done} de {p.steps.length} técnicas dominadas
        </Text>
        <ProgressBar value={done / p.steps.length} />
      </Card>
      <Card style={{ paddingVertical: 0 }}>
        {p.steps.map((s, i) => (TECH_BY_ID[s] ? <TechRow key={s} t={TECH_BY_ID[s]} index={i} /> : null))}
      </Card>
    </Screen>
  );
}

const GROUP_ICON: Record<string, React.ComponentProps<typeof Ionicons>['name']> = { base: 'compass', guarda: 'shield-half', passagem: 'arrow-redo', defesa: 'shield-checkmark', treino: 'barbell' };

export function IdeasScreen() {
  const nav = useNav();
  const total = IDEA_GROUPS.reduce((a, g) => a + g.ideas.length, 0);
  return (
    <Screen title="Princípios" info={`${total} ideias, em ${IDEA_GROUPS.length} grupos, para pensar o jogo.`} onBack={nav.pop}>
      {IDEA_GROUPS.map((g, gi) => (
        <Appear key={g.id} index={gi}>
          <Accordion title={g.title} subtitle={`${g.ideas.length} ideias`} initiallyOpen={gi === 0} left={<Hanko icon={GROUP_ICON[g.id] ?? 'bulb'} size={34} />}>
            {g.ideas.map((i) => (
              <View key={i.id} style={{ gap: 2, borderLeftWidth: 2, borderLeftColor: colors.shuDeep, paddingLeft: 12 }}>
                <Text style={type.bodyBold}>{i.title}</Text>
                <Text style={type.small}>{i.text}</Text>
              </View>
            ))}
          </Accordion>
        </Appear>
      ))}
    </Screen>
  );
}

const STATUS: Record<RuleStatus, { label: string; color: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  proibido: { label: 'Proibido', color: colors.danger, icon: 'close' },
  cinza: { label: 'Zona cinzenta', color: colors.warning, icon: 'alert' },
  permitido: { label: 'Permitido', color: colors.success, icon: 'checkmark' },
};

export function RulesScreen() {
  const nav = useNav();
  const { state } = useStore();
  const [belt, setBelt] = useState<Belt>(state.profile.belt);
  const order: RuleStatus[] = ['proibido', 'cinza', 'permitido'];
  return (
    <Screen title="Regras" info="Resumo das regras da IBJJF para adulto com kimono. As regras mudam com frequência: antes de competir, confira o livro de regras atual e o regulamento do evento." onBack={nav.pop}>
      <ChipRow>
        {BELTS.map((b) => (
          <Chip key={b} label={beltColors[b].label} active={b === belt} onPress={() => setBelt(b)} />
        ))}
      </ChipRow>
      {order.map((st) => {
        const list = RULES.filter((r) => r.byBelt[belt] === st);
        if (!list.length) return null;
        return (
          <View key={`${belt}-${st}`} style={{ gap: space.sm }}>
            <SectionLabel>{`${STATUS[st].label} (${list.length})`}</SectionLabel>
            {list.map((r, i) => (
              <Appear key={r.id} index={i}>
                <Card style={{ flexDirection: 'row', gap: 12 }}>
                  <Hanko icon={STATUS[st].icon} size={32} color={STATUS[st].color} filled={st === 'proibido'} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={type.bodyBold}>{r.title}</Text>
                    <Text style={type.small}>{r.note}</Text>
                  </View>
                </Card>
              </Appear>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}
