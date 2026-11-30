import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Field, IconButton, Screen, SectionLabel, Sheet, Stepper } from '../components/ui';
import { TECHNIQUES, TECH_BY_ID } from '../data/techniques';
import { addDays, formatLong, formatMinutes, fromKey, toKey, weekKey } from '../lib/dates';
import { useNav } from '../lib/nav';
import { searchTechniques } from '../lib/search';
import { normalizeAttempt } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { Attempt, SESSION_TYPES, Session, SessionType } from '../lib/types';
import { colors, radius, space, type } from '../theme';
import { confirm } from './MeuJogo';

const EFFORT = ['Leve', 'Tranquilo', 'Moderado', 'Puxado', 'No limite'];

export function ComporScreen({ sessionId, date, minutes }: { sessionId?: string; date?: string; minutes?: number }) {
  const nav = useNav();
  const { state, update, setProgress } = useStore();
  const existing = state.sessions.find((s) => s.id === sessionId);
  const [s, setS] = useState<Session>(
    existing ?? {
      id: newId(),
      type: 'aula',
      title: '',
      date: date ?? toKey(new Date()),
      durationMin: minutes ?? 90,
      effort: 3,
      notes: '',
      attempts: [],
    },
  );
  const [picker, setPicker] = useState(false);
  const set = (patch: Partial<Session>) => setS((cur) => ({ ...cur, ...patch }));
  const setAttempt = (techId: string, patch: Partial<Attempt>) =>
    set({ attempts: s.attempts.map((a) => (a.techId === techId ? normalizeAttempt({ ...a, ...patch }) : a)) });

  const focus = state.focus[weekKey(fromKey(s.date))] ?? [];

  const save = () => {
    update((st) => ({
      ...st,
      sessions: existing ? st.sessions.map((x) => (x.id === s.id ? s : x)) : [...st.sessions, s],
    }));
    // técnica usada no rola marca a etapa "Tentei"
    for (const a of s.attempts) if (a.tried > 0) setProgress(a.techId, { tried: true });
    nav.pop();
  };

  return (
    <Screen
      title={existing ? 'Editar treino' : 'Compor treino'}
      onBack={nav.pop}
      right={
        existing ? (
          <IconButton
            icon="trash-outline"
            label="Apagar treino"
            color={colors.danger}
            onPress={() =>
              confirm('Apagar treino?', 'Esse registro será removido.', () => {
                update((st) => ({ ...st, sessions: st.sessions.filter((x) => x.id !== s.id) }));
                nav.pop();
              })
            }
          />
        ) : null
      }
    >
      <SectionLabel>Tipo</SectionLabel>
      <ChipRow>
        {(Object.keys(SESSION_TYPES) as SessionType[]).map((t) => (
          <Chip key={t} label={SESSION_TYPES[t]} active={s.type === t} onPress={() => set({ type: t })} />
        ))}
      </ChipRow>

      <Field label="Título" value={s.title} onChangeText={(v) => set({ title: v })} placeholder="Ex.: Aula de passagem de guarda" />

      <SectionLabel>Data</SectionLabel>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="chevron-back" label="Dia anterior" onPress={() => set({ date: toKey(addDays(fromKey(s.date), -1)) })} />
        <Text style={[type.body, { flex: 1, textAlign: 'center' }]}>{formatLong(s.date)}</Text>
        <IconButton icon="chevron-forward" label="Próximo dia" onPress={() => set({ date: toKey(addDays(fromKey(s.date), 1)) })} />
      </Card>

      <SectionLabel>Duração</SectionLabel>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[type.body, { flex: 1 }]}>Tempo no tatame</Text>
        <Stepper value={s.durationMin} min={5} max={600} step={15} onChange={(v) => set({ durationMin: v })} format={formatMinutes} />
      </Card>

      <SectionLabel>Esforço</SectionLabel>
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => set({ effort: n })} hitSlop={6}>
              <Ionicons name="flame" size={34} color={n <= s.effort ? colors.accent : colors.surface2} />
            </Pressable>
          ))}
        </View>
        <Text style={[type.small, { textAlign: 'center' }]}>{EFFORT[s.effort - 1]}</Text>
      </Card>

      <SectionLabel right={<Button label="Adicionar" icon="add" variant="ghost" onPress={() => setPicker(true)} style={{ paddingVertical: 6 }} />}>
        Técnicas no rola
      </SectionLabel>
      {s.attempts.length ? (
        <Card style={{ gap: space.md }}>
          {s.attempts.map((a) => (
            <View key={a.techId} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[type.body, { flex: 1, fontWeight: '600' }]}>{TECH_BY_ID[a.techId]?.name ?? a.techId}</Text>
                <Ionicons name="close" size={18} color={colors.textFaint} onPress={() => set({ attempts: s.attempts.filter((x) => x.techId !== a.techId) })} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={type.small}>Tentei</Text>
                  <Stepper value={a.tried} min={0} max={50} onChange={(v) => setAttempt(a.techId, { tried: v })} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={type.small}>Acertei</Text>
                  <Stepper value={a.hit} min={0} max={a.tried} onChange={(v) => setAttempt(a.techId, { hit: v })} />
                </View>
              </View>
            </View>
          ))}
        </Card>
      ) : (
        <Text style={type.small}>Registre o que você tentou e quantas vezes deu certo. Isso alimenta as estatísticas do Meu jogo.</Text>
      )}

      <Field label="Notas" multiline value={s.notes} onChangeText={(v) => set({ notes: v })} placeholder="O que funcionou, o que deu errado, dúvidas para o professor…" />

      <Button label="Salvar treino" icon="checkmark" onPress={save} />

      <TechPicker
        visible={picker}
        onClose={() => setPicker(false)}
        suggested={focus}
        exclude={s.attempts.map((a) => a.techId)}
        onPick={(id) => {
          set({ attempts: [...s.attempts, { techId: id, tried: 1, hit: 0 }] });
          setPicker(false);
        }}
      />
    </Screen>
  );
}

export function TechPicker({
  visible,
  onClose,
  onPick,
  exclude = [],
  suggested = [],
  title = 'Escolher técnica',
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
  exclude?: string[];
  suggested?: string[];
  title?: string;
}) {
  const [q, setQ] = useState('');
  const { state } = useStore();
  const list = useMemo(() => {
    const base = q.trim()
      ? searchTechniques(TECHNIQUES, { query: q })
      : [...suggested.map((id) => TECH_BY_ID[id]).filter(Boolean), ...TECHNIQUES.filter((t) => state.progress[t.id]?.inGame && !suggested.includes(t.id))];
    return base.filter((t) => !exclude.includes(t.id)).slice(0, 40);
  }, [q, exclude, suggested, state.progress]);
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Buscar técnica"
        placeholderTextColor={colors.textFaint}
        style={{ backgroundColor: colors.surface2, color: colors.text, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 }}
      />
      {!q.trim() ? <Text style={type.small}>Foco da semana e técnicas do seu jogo. Busque para ver todas.</Text> : null}
      {list.map((t) => (
        <Pressable key={t.id} onPress={() => onPick(t.id)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {suggested.includes(t.id) ? <Ionicons name="locate" size={14} color={colors.accent} /> : null}
          <Text style={[type.body, { flex: 1 }]}>{t.name}</Text>
          <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
        </Pressable>
      ))}
    </Sheet>
  );
}
