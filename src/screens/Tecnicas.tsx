import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Glass } from '../components/glass';
import { TechRow } from '../components/TechRow';
import { Appear, BeltBadge, Card, Chip, ChipRow, PressableScale, ProgressBar, Screen, SectionLabel } from '../components/ui';
import { PATHS } from '../data/content';
import { KINDS, Kind, SITUATIONS, SITUATION_META, Situation, TECHNIQUES } from '../data/techniques';
import { useNav } from '../lib/nav';
import { searchTechniques } from '../lib/search';
import { progressLevel } from '../lib/stats';
import { useStore } from '../lib/store';
import { BELTS, Belt, beltColors, colors, fonts, radius, space, type } from '../theme';

export const SIT_ORDER: Situation[] = ['EP', 'GF', 'GA', 'MG', 'PA', 'CQ', 'MO', 'JB', 'CO', 'PN', 'DE'];

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14 }}>
      <Ionicons name="search" size={18} color={colors.textDim} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        style={{ flex: 1, color: colors.text, paddingVertical: 12, paddingHorizontal: 10, fontSize: 15, fontFamily: fonts.body }}
        autoCorrect={false}
      />
      {value ? <Ionicons name="close-circle" size={18} color={colors.textDim} onPress={() => onChange('')} /> : null}
    </View>
  );
}

/** Bloco de categoria com ícone grande ao fundo. */
export function CategoryTile({ sit, onPress, index, count, done, selected }: { sit: Situation; onPress: () => void; index: number; count: number; done?: number; selected?: number }) {
  return (
    <Appear index={index} style={{ width: '48%' }}>
      <PressableScale onPress={onPress} scaleTo={0.95}>
        <Glass tint={selected ? 'shu' : 'neutral'} r={radius.md} style={{ padding: space.md, minHeight: 96 }}>
        <View style={{ position: 'absolute', right: -10, bottom: -12, opacity: 0.12 }}>
          <Ionicons name={SITUATION_META[sit].icon as never} size={78} color={colors.shu} />
        </View>
        <Ionicons name={SITUATION_META[sit].icon as never} size={22} color={colors.shu} />
        <Text style={[type.bodyBold, { marginTop: 6 }]}>{SITUATIONS[sit]}</Text>
        <Text style={[type.small, { fontSize: 11, marginTop: 4, color: selected ? colors.shu : colors.textFaint, fontFamily: fonts.bodyBold }]}>
          {selected ? `${selected} selecionada${selected > 1 ? 's' : ''}` : done !== undefined ? `${done}/${count}` : `${count} técnicas`}
        </Text>
        </Glass>
      </PressableScale>
    </Appear>
  );
}

export function Tecnicas() {
  const nav = useNav();
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchTechniques(TECHNIQUES, { query }), [query]);
  const done = TECHNIQUES.filter((t) => progressLevel(state.progress[t.id]) === 3).length;

  return (
    <Screen title="Técnicas" info={`${TECHNIQUES.length} técnicas, ${done} dominadas. Escolha pela posição, busque pelo nome ou siga A Escada, da faixa branca à preta.`}>
      <SearchBar value={query} onChange={setQuery} placeholder="Buscar: triângulo, armbar, juji-gatame…" />

      {query.trim() ? (
        <Animated.View entering={FadeIn}>
          <SectionLabel>{`${results.length} resultado${results.length === 1 ? '' : 's'}`}</SectionLabel>
          <Card style={{ paddingVertical: 0 }}>
            {results.map((t, i) => (
              <TechRow key={t.id} t={t} index={undefined} animate={i < 12} />
            ))}
            {!results.length ? <Text style={[type.small, { paddingVertical: space.lg }]}>Nada encontrado. Tente outro nome ou escolha pela posição.</Text> : null}
          </Card>
        </Animated.View>
      ) : (
        <>
          <SectionLabel>Por posição</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md }}>
            {SIT_ORDER.map((s, i) => {
              const list = TECHNIQUES.filter((t) => t.situation === s);
              return (
                <CategoryTile
                  key={s}
                  sit={s}
                  index={i}
                  count={list.length}
                  done={list.filter((t) => progressLevel(state.progress[t.id]) === 3).length}
                  onPress={() => nav.push({ name: 'category', sit: s })}
                />
              );
            })}
            <Appear index={11} style={{ width: '48%' }}>
              <PressableScale onPress={() => nav.push({ name: 'ladder' })} scaleTo={0.95} style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.shuDeep, backgroundColor: 'rgba(210,69,47,0.14)', padding: space.md, minHeight: 104, overflow: 'hidden' }}>
                <Ionicons name="podium" size={22} color={colors.shu} />
                <Text style={[type.bodyBold, { marginTop: 2 }]}>A Escada</Text>
                <Text style={[type.small, { fontSize: 11.5 }]}>Todas, por faixa</Text>
              </PressableScale>
            </Appear>
          </View>

          <SectionLabel>Caminhos</SectionLabel>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
            {PATHS.map((p, i) => {
              const d = p.steps.filter((id) => progressLevel(state.progress[id]) === 3).length;
              return (
                <Appear key={p.id} index={i}>
                  <Card onPress={() => nav.push({ name: 'path', id: p.id })} style={{ width: 230, gap: 8, minHeight: 130 }}>
                    <Text style={type.h3}>{p.title}</Text>
                    <Text style={[type.small, { flex: 1 }]}>{p.subtitle}</Text>
                    <ProgressBar value={d / p.steps.length} />
                    <Text style={[type.small, { fontSize: 11 }]}>
                      {d}/{p.steps.length} técnicas
                    </Text>
                  </Card>
                </Appear>
              );
            })}
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.sm }}>
            <Appear index={1} style={{ flex: 1 }}>
              <Card onPress={() => nav.push({ name: 'ideas' })} style={{ gap: 4 }}>
                <Ionicons name="bulb" size={24} color={colors.kin} />
                <Text style={type.bodyBold}>Princípios</Text>
                <Text style={[type.small, { fontSize: 11.5 }]}>32 ideias para pensar o jogo</Text>
              </Card>
            </Appear>
            <Appear index={2} style={{ flex: 1 }}>
              <Card onPress={() => nav.push({ name: 'rules' })} style={{ gap: 4 }}>
                <Ionicons name="shield-checkmark" size={24} color={colors.kin} />
                <Text style={type.bodyBold}>Regras</Text>
                <Text style={[type.small, { fontSize: 11.5 }]}>O que pode em cada faixa</Text>
              </Card>
            </Appear>
          </View>
        </>
      )}
    </Screen>
  );
}

const KIND_ORDER: Kind[] = ['fundamento', 'queda', 'controle', 'transicao', 'raspagem', 'passagem', 'finalizacao', 'fuga', 'defesa'];

export function CategoryScreen({ sit }: { sit: Situation }) {
  const nav = useNav();
  const [belt, setBelt] = useState<Belt | null>(null);
  const list = TECHNIQUES.filter((t) => t.situation === sit && (!belt || t.belt === belt));
  const kinds = KIND_ORDER.filter((k) => list.some((t) => t.kind === k));
  return (
    <Screen title={SITUATIONS[sit]} info={SITUATION_META[sit].hint} onBack={nav.pop}>
      <ChipRow>
        <Chip label="Todas" active={!belt} onPress={() => setBelt(null)} />
        {BELTS.map((b) => (
          <Chip key={b} label={beltColors[b].label} active={belt === b} onPress={() => setBelt(belt === b ? null : b)} />
        ))}
      </ChipRow>
      {kinds.map((k) => (
        <View key={k}>
          <SectionLabel>{KINDS[k]}</SectionLabel>
          <Card style={{ paddingVertical: 0, marginTop: space.sm }}>
            {list
              .filter((t) => t.kind === k)
              .map((t, i) => (
                <TechRow key={t.id} t={t} index={i} showSituation={false} />
              ))}
          </Card>
        </View>
      ))}
      {!list.length ? <Text style={type.small}>Nenhuma técnica desta faixa nesta posição.</Text> : null}
    </Screen>
  );
}

export function LadderScreen() {
  const nav = useNav();
  const { state } = useStore();
  return (
    <Screen title="A Escada" info="Ordem sugerida de estudo, da faixa branca à preta." onBack={nav.pop}>
      {BELTS.map((b) => {
        const list = TECHNIQUES.filter((t) => t.belt === b);
        const d = list.filter((t) => progressLevel(state.progress[t.id]) === 3).length;
        return (
          <View key={b} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: space.md }}>
              <BeltBadge belt={b} size="md" />
              <Text style={[type.h2, { flex: 1 }]}>{beltColors[b].label}</Text>
              <Text style={type.small}>
                {d}/{list.length}
              </Text>
            </View>
            <Card style={{ paddingVertical: 0 }}>
              {list.map((t, i) => (
                <TechRow key={t.id} t={t} index={i} animate={i < 10} />
              ))}
            </Card>
          </View>
        );
      })}
    </Screen>
  );
}
