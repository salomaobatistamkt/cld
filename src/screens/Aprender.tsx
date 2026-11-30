import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { TechRow } from '../components/TechRow';
import { Card, Chip, ChipRow, ProgressBar, Screen, SectionLabel } from '../components/ui';
import { PATHS } from '../data/content';
import { SITUATIONS, Situation, TECHNIQUES } from '../data/techniques';
import { useNav } from '../lib/nav';
import { searchTechniques } from '../lib/search';
import { progressLevel } from '../lib/stats';
import { useStore } from '../lib/store';
import { BELTS, Belt, beltColors, colors, radius, space, type } from '../theme';

export function Aprender() {
  const nav = useNav();
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const [belts, setBelts] = useState<Belt[]>([]);
  const [sits, setSits] = useState<Situation[]>([]);

  const filtering = !!query.trim() || belts.length > 0 || sits.length > 0;
  const results = useMemo(() => searchTechniques(TECHNIQUES, { query, belts, situations: sits }), [query, belts, sits]);

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  // Próximos em qualquer ordem: técnicas da faixa atual ainda não concluídas
  const next = useMemo(() => {
    const beltIdx = BELTS.indexOf(state.profile.belt);
    return TECHNIQUES.filter((t) => BELTS.indexOf(t.belt) <= beltIdx && progressLevel(state.progress[t.id]) < 3).slice(0, 5);
  }, [state.profile.belt, state.progress]);

  const done = TECHNIQUES.filter((t) => progressLevel(state.progress[t.id]) === 3).length;

  return (
    <Screen title="Aprender" subtitle={`${TECHNIQUES.length} técnicas · ${done} concluídas`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 }}>
        <Ionicons name="search" size={18} color={colors.textDim} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar: triângulo, armbar, juji-gatame…"
          placeholderTextColor={colors.textFaint}
          style={{ flex: 1, color: colors.text, paddingVertical: 12, paddingHorizontal: 10, fontSize: 15 }}
          autoCorrect={false}
        />
        {query ? <Ionicons name="close-circle" size={18} color={colors.textDim} onPress={() => setQuery('')} /> : null}
      </View>

      <ChipRow>
        {BELTS.map((b) => (
          <Chip key={b} label={beltColors[b].label} active={belts.includes(b)} onPress={() => setBelts(toggle(belts, b))} />
        ))}
      </ChipRow>
      <ChipRow>
        {(Object.keys(SITUATIONS) as Situation[]).map((s) => (
          <Chip key={s} label={SITUATIONS[s]} active={sits.includes(s)} onPress={() => setSits(toggle(sits, s))} />
        ))}
      </ChipRow>

      {filtering ? (
        <>
          <SectionLabel>{`${results.length} resultado${results.length === 1 ? '' : 's'}`}</SectionLabel>
          <Card style={{ paddingVertical: 0 }}>
            {results.map((t) => (
              <TechRow key={t.id} t={t} />
            ))}
            {!results.length ? <Text style={[type.small, { paddingVertical: space.lg }]}>Nada encontrado. Tente outro nome ou tire os filtros.</Text> : null}
          </Card>
        </>
      ) : (
        <>
          {next.length ? (
            <>
              <SectionLabel>Próximos em qualquer ordem</SectionLabel>
              <Card style={{ paddingVertical: 0 }}>
                {next.map((t) => (
                  <TechRow key={t.id} t={t} />
                ))}
              </Card>
            </>
          ) : null}

          <SectionLabel>Caminhos</SectionLabel>
          {PATHS.map((p) => {
            const doneSteps = p.steps.filter((id) => progressLevel(state.progress[id]) === 3).length;
            return (
              <Card key={p.id} onPress={() => nav.push({ name: 'path', id: p.id })} style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.h3}>{p.title}</Text>
                    <Text style={type.small}>{p.subtitle}</Text>
                  </View>
                  <Text style={type.small}>
                    {doneSteps}/{p.steps.length}
                  </Text>
                </View>
                <ProgressBar value={doneSteps / p.steps.length} />
              </Card>
            );
          })}

          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Card style={{ flex: 1, gap: 6 }} onPress={() => nav.push({ name: 'ideas' })}>
              <Ionicons name="bulb-outline" size={22} color={colors.accent} />
              <Text style={type.h3}>Ideias</Text>
              <Text style={type.small}>Princípios para pensar o jogo</Text>
            </Card>
            <Card style={{ flex: 1, gap: 6 }} onPress={() => nav.push({ name: 'rules' })}>
              <Ionicons name="shield-checkmark-outline" size={22} color={colors.accent} />
              <Text style={type.h3}>Regras</Text>
              <Text style={type.small}>O que pode em cada faixa (IBJJF)</Text>
            </Card>
          </View>

          <SectionLabel>A Escada</SectionLabel>
          {BELTS.map((b) => {
            const list = TECHNIQUES.filter((t) => t.belt === b);
            if (!list.length) return null;
            const d = list.filter((t) => progressLevel(state.progress[t.id]) === 3).length;
            return (
              <View key={b} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.sm }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: beltColors[b].bg, borderWidth: 1, borderColor: colors.border }} />
                  <Text style={[type.h3, { flex: 1 }]}>Faixa {beltColors[b].label.toLowerCase()}</Text>
                  <Text style={type.small}>
                    {d}/{list.length}
                  </Text>
                </View>
                <Card style={{ paddingVertical: 0 }}>
                  {list.map((t, i) => (
                    <TechRow key={t.id} t={t} index={i} />
                  ))}
                </Card>
              </View>
            );
          })}
        </>
      )}
    </Screen>
  );
}
