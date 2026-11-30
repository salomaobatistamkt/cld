import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { TechRow } from '../components/TechRow';
import { Accordion, BeltBadge, Button, Card, Chip, ChipRow, Field, ProgressBar, Screen, SectionLabel, Sheet } from '../components/ui';
import { IDEA_GROUPS, PATHS, RULES, RuleStatus } from '../data/content';
import { KINDS, SITUATIONS, TECH_BY_ID, arrivesFrom, leadsTo, youtubeSearchUrl } from '../data/techniques';
import { useNav } from '../lib/nav';
import { attemptTotals, progressLevel } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { BELTS, Belt, beltColors, colors, space, type } from '../theme';

const STEPS = [
  { key: 'studied' as const, label: 'Estudei', hint: 'Vi o vídeo e entendi os detalhes', icon: 'eye-outline' as const },
  { key: 'drilled' as const, label: 'Fiz drill', hint: 'Repeti com um parceiro', icon: 'repeat-outline' as const },
  { key: 'tried' as const, label: 'Tentei no rola', hint: 'Usei num treino de verdade', icon: 'flash-outline' as const },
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

  const saveVideo = (folderId: string) => {
    update((s) => ({
      ...s,
      folders: s.folders.map((f) =>
        f.id === folderId && !f.videos.some((v) => v.url === youtubeSearchUrl(t))
          ? { ...f, videos: [...f.videos, { id: newId(), title: t.name, url: youtubeSearchUrl(t) }] }
          : f,
      ),
    }));
    setSaveOpen(false);
  };

  return (
    <Screen title={t.name} subtitle={[t.nameEn, ...t.synonyms].join(' · ')} onBack={nav.pop}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <BeltBadge belt={t.belt} />
        <Text style={type.small}>Faixa {beltColors[t.belt].label.toLowerCase()}</Text>
        <Text style={type.small}>· {SITUATIONS[t.situation]}</Text>
        <Text style={type.small}>· {KINDS[t.kind]}</Text>
      </View>

      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="logo-youtube" size={28} color="#FF3B30" />
          <View style={{ flex: 1 }}>
            <Text style={type.h3}>Vídeos da técnica</Text>
            <Text style={type.small}>Abre a busca no YouTube com os melhores tutoriais</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label="Assistir" icon="play" onPress={() => Linking.openURL(youtubeSearchUrl(t))} style={{ flex: 1 }} />
          <Button label="Salvar" icon="bookmark-outline" variant="secondary" onPress={() => setSaveOpen(true)} />
        </View>
      </Card>

      <SectionLabel right={<Text style={type.small}>{level}/3</Text>}>Etapas</SectionLabel>
      <Card style={{ gap: 4 }}>
        <ProgressBar value={level / 3} />
        {STEPS.map((s) => {
          const on = !!p[s.key];
          return (
            <Pressable key={s.key} onPress={() => setProgress(id, { [s.key]: !on })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? colors.accent : colors.textFaint} />
              <View style={{ flex: 1 }}>
                <Text style={[type.body, { fontWeight: '600' }]}>{s.label}</Text>
                <Text style={type.small}>{s.hint}</Text>
              </View>
              <Ionicons name={s.icon} size={18} color={colors.textDim} />
            </Pressable>
          );
        })}
      </Card>

      <Button
        label={p.inGame ? 'No meu jogo' : 'Adicionar ao meu jogo'}
        icon={p.inGame ? 'star' : 'star-outline'}
        variant={p.inGame ? 'secondary' : 'primary'}
        onPress={() => setProgress(id, { inGame: !p.inGame })}
      />

      {totals ? (
        <Card style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <Stat label="Tentativas" value={String(totals.tried)} />
          <Stat label="Acertos" value={String(totals.hit)} />
          <Stat label="Aproveitamento" value={totals.tried ? `${Math.round((totals.hit / totals.tried) * 100)}%` : '–'} />
        </Card>
      ) : null}

      <Field label="Minhas anotações" multiline value={p.notes ?? ''} onChangeText={(v) => setProgress(id, { notes: v })} placeholder="Detalhes, pegadas, o que o professor corrigiu…" />

      {next.length ? (
        <>
          <SectionLabel>Leva a</SectionLabel>
          <Card style={{ paddingVertical: 0 }}>
            {next.map((x) => (
              <TechRow key={x.id} t={x} />
            ))}
          </Card>
        </>
      ) : null}
      {from.length ? (
        <>
          <SectionLabel>Chega de</SectionLabel>
          <Card style={{ paddingVertical: 0 }}>
            {from.map((x) => (
              <TechRow key={x.id} t={x} />
            ))}
          </Card>
        </>
      ) : null}

      <Sheet visible={saveOpen} onClose={() => setSaveOpen(false)} title="Salvar na biblioteca">
        {state.folders.map((f) => (
          <Card key={f.id} onPress={() => saveVideo(f.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="folder-outline" size={20} color={colors.accent} />
            <Text style={[type.body, { flex: 1 }]}>{f.name}</Text>
            <Text style={type.small}>{f.videos.length}</Text>
          </Card>
        ))}
      </Sheet>
    </Screen>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text style={[type.h2, { color: colors.accent }]}>{value}</Text>
      <Text style={type.small}>{label}</Text>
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
    <Screen title={p.title} subtitle={p.subtitle} onBack={nav.pop}>
      <Card style={{ gap: 8 }}>
        <Text style={type.body}>
          {done} de {p.steps.length} técnicas concluídas
        </Text>
        <ProgressBar value={done / p.steps.length} />
      </Card>
      <Card style={{ paddingVertical: 0 }}>
        {p.steps.map((s, i) => (TECH_BY_ID[s] ? <TechRow key={s} t={TECH_BY_ID[s]} index={i} /> : null))}
      </Card>
    </Screen>
  );
}

export function IdeasScreen() {
  const nav = useNav();
  const total = IDEA_GROUPS.reduce((a, g) => a + g.ideas.length, 0);
  return (
    <Screen title="Ideias" subtitle={`${total} princípios em ${IDEA_GROUPS.length} grupos`} onBack={nav.pop}>
      {IDEA_GROUPS.map((g, gi) => (
        <Accordion key={g.id} title={g.title} subtitle={`${g.ideas.length} ideias`} initiallyOpen={gi === 0}>
          {g.ideas.map((i) => (
            <View key={i.id} style={{ gap: 2 }}>
              <Text style={[type.body, { fontWeight: '700' }]}>{i.title}</Text>
              <Text style={type.small}>{i.text}</Text>
            </View>
          ))}
        </Accordion>
      ))}
    </Screen>
  );
}

const STATUS: Record<RuleStatus, { label: string; color: string; icon: 'close-circle' | 'help-circle' | 'checkmark-circle' }> = {
  proibido: { label: 'Proibido', color: colors.danger, icon: 'close-circle' },
  cinza: { label: 'Zona cinzenta', color: colors.warning, icon: 'help-circle' },
  permitido: { label: 'Permitido', color: colors.success, icon: 'checkmark-circle' },
};

export function RulesScreen() {
  const nav = useNav();
  const { state } = useStore();
  const [belt, setBelt] = useState<Belt>(state.profile.belt);
  const order: RuleStatus[] = ['proibido', 'cinza', 'permitido'];
  return (
    <Screen title="Regras" subtitle="Resumo IBJJF · adulto com kimono" onBack={nav.pop}>
      <ChipRow>
        {BELTS.map((b) => (
          <Chip key={b} label={beltColors[b].label} active={b === belt} onPress={() => setBelt(b)} />
        ))}
      </ChipRow>
      {order.map((st) => {
        const list = RULES.filter((r) => r.byBelt[belt] === st);
        if (!list.length) return null;
        return (
          <View key={st} style={{ gap: space.sm }}>
            <SectionLabel>{`${STATUS[st].label} (${list.length})`}</SectionLabel>
            {list.map((r) => (
              <Card key={r.id} style={{ flexDirection: 'row', gap: 12 }}>
                <Ionicons name={STATUS[st].icon} size={22} color={STATUS[st].color} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[type.body, { fontWeight: '700' }]}>{r.title}</Text>
                  <Text style={type.small}>{r.note}</Text>
                </View>
              </Card>
            ))}
          </View>
        );
      })}
      <Text style={[type.small, { color: colors.textFaint }]}>
        As regras mudam com frequência. Antes de competir, confira o livro de regras atual da IBJJF e o regulamento do evento.
      </Text>
    </Screen>
  );
}
