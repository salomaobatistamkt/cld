import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInRight, ZoomIn } from 'react-native-reanimated';
import { Hanko } from '../components/deco';
import { LottieAnim } from '../components/LottieAnim';
import { Appear, Button, Card, Chip, Field, IconButton, PressableScale, Screen, SectionLabel, Sheet, Stepper, EASE } from '../components/ui';
import { KIND_ICON, KINDS, SITUATIONS, SITUATION_META, Situation, TECHNIQUES, TECH_BY_ID } from '../data/techniques';
import { WEEKDAYS_SHORT, addDays, formatLong, formatMinutes, fromKey, toKey, weekKey } from '../lib/dates';
import { useNav } from '../lib/nav';
import { searchTechniques } from '../lib/search';
import { normalizeAttempt } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { Attempt, SESSION_TYPES, Session, SessionType } from '../lib/types';
import { colors, fonts, radius, space, type } from '../theme';
import { confirm } from './MeuTreino';
import { CategoryTile, SIT_ORDER, SearchBar } from './Tecnicas';

const EFFORT = [
  { k: '1', label: 'Leve' },
  { k: '2', label: 'Tranquilo' },
  { k: '3', label: 'Moderado' },
  { k: '4', label: 'Puxado' },
  { k: '5', label: 'No limite' },
];
const DURATIONS = [30, 45, 60, 90, 120];

export function ComporScreen({ sessionId, date, minutes }: { sessionId?: string; date?: string; minutes?: number }) {
  const nav = useNav();
  const { state, update, setProgress } = useStore();
  const existing = state.sessions.find((s) => s.id === sessionId);
  const [s, setS] = useState<Session>(
    existing ?? { id: newId(), type: 'aula', title: '', date: date ?? toKey(new Date()), durationMin: minutes ?? 90, effort: 3, notes: '', attempts: [] },
  );
  const [picker, setPicker] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<Session>) => setS((cur) => ({ ...cur, ...patch }));
  const setAttempt = (techId: string, patch: Partial<Attempt>) => set({ attempts: s.attempts.map((a) => (a.techId === techId ? normalizeAttempt({ ...a, ...patch }) : a)) });
  const focus = state.focus[weekKey(fromKey(s.date))] ?? [];
  const today = new Date();
  const days = Array.from({ length: 14 }).map((_, i) => toKey(addDays(today, -i)));
  if (!days.includes(s.date)) days.push(s.date);

  const save = () => {
    update((st) => ({ ...st, sessions: existing ? st.sessions.map((x) => (x.id === s.id ? s : x)) : [...st.sessions, s] }));
    for (const a of s.attempts) if (a.tried > 0) setProgress(a.techId, { tried: true });
    setSaved(true);
  };
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => nav.pop(), 900);
    return () => clearTimeout(t);
  }, [saved, nav]);

  return (
    <View style={{ flex: 1 }}>
      <Screen
        title={existing ? 'Editar treino' : 'Registrar treino'}
       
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
        <SectionLabel>Tipo de treino</SectionLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {(Object.keys(SESSION_TYPES) as SessionType[]).map((t) => (
            <Chip key={t} label={SESSION_TYPES[t]} active={s.type === t} onPress={() => set({ type: t })} />
          ))}
        </View>

        <SectionLabel>Quando</SectionLabel>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
          {days.map((k) => {
            const d = fromKey(k);
            const on = k === s.date;
            return (
              <PressableScale key={k} onPress={() => set({ date: k })} style={[styles.day, on && styles.dayOn]}>
                <Text style={[type.small, { fontSize: 11 }, on && { color: colors.onShu }]}>{k === toKey(today) ? 'Hoje' : WEEKDAYS_SHORT[d.getDay()]}</Text>
                <Text style={[type.number, { fontSize: 20 }, on && { color: colors.onShu }]}>{d.getDate()}</Text>
              </PressableScale>
            );
          })}
        </ScrollView>
        <Text style={type.small}>{formatLong(s.date)}</Text>

        <SectionLabel>Duração</SectionLabel>
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
            {DURATIONS.map((m) => (
              <Chip key={m} label={formatMinutes(m)} active={s.durationMin === m} onPress={() => set({ durationMin: m })} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[type.body, { flex: 1 }]}>Ajustar</Text>
            <Stepper value={s.durationMin} min={5} max={600} step={5} onChange={(v) => set({ durationMin: v })} format={formatMinutes} />
          </View>
        </Card>

        <SectionLabel>Intensidade</SectionLabel>
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {EFFORT.map((e, i) => {
            const on = i + 1 <= s.effort;
            return (
              <Pressable key={e.k} onPress={() => set({ effort: i + 1 })} style={{ alignItems: 'center', gap: 6 }} hitSlop={6}>
                {on ? (
                  <Animated.View key={`on${s.effort}`} entering={ZoomIn.delay(i * 40).duration(380).easing(EASE)}>
                    <Hanko text={e.k} size={42} rotate={i % 2 ? 3 : -4} color={i + 1 === s.effort ? colors.shu : colors.shuDeep} />
                  </Animated.View>
                ) : (
                  <View style={{ width: 42, height: 42, borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 20, color: colors.textFaint }}>{e.k}</Text>
                  </View>
                )}
                <Text style={[type.small, { fontSize: 10.5 }, i + 1 === s.effort && { color: colors.text, fontFamily: fonts.bodyBold }]}>{e.label}</Text>
              </Pressable>
            );
          })}
        </Card>

        <SectionLabel>Técnicas no rola</SectionLabel>
        {s.attempts.map((a, i) => (
          <Appear key={a.techId} index={i}>
            <Card style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name={KIND_ICON[TECH_BY_ID[a.techId]?.kind ?? 'controle'] as never} size={18} color={colors.shu} />
                <Text style={[type.bodyBold, { flex: 1 }]}>{TECH_BY_ID[a.techId]?.name ?? a.techId}</Text>
                <IconButton icon="close" size={30} label="Remover" onPress={() => set({ attempts: s.attempts.filter((x) => x.techId !== a.techId) })} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ gap: 2, alignItems: 'center' }}>
                  <Text style={type.small}>Tentei</Text>
                  <Stepper value={a.tried} min={0} max={50} onChange={(v) => setAttempt(a.techId, { tried: v })} />
                </View>
                <View style={{ gap: 2, alignItems: 'center' }}>
                  <Text style={type.small}>Encaixei</Text>
                  <Stepper value={a.hit} min={0} max={a.tried} onChange={(v) => setAttempt(a.techId, { hit: v })} />
                </View>
              </View>
            </Card>
          </Appear>
        ))}
        <PressableScale onPress={() => setPicker(true)} style={styles.addTech}>
          <Ionicons name="add" size={22} color={colors.shu} />
          <Text style={[type.bodyBold, { color: colors.text }]}>{s.attempts.length ? 'Adicionar mais técnicas' : 'Escolher técnicas que treinei'}</Text>
        </PressableScale>

        <Field label="Título (opcional)" value={s.title} onChangeText={(v) => set({ title: v })} placeholder="Ex.: Aula de passagem de guarda" />
        <Field label="Notas" multiline value={s.notes} onChangeText={(v) => set({ notes: v })} placeholder="O que funcionou, o que deu errado, dúvidas para o professor…" />

        <Button label="Salvar treino" icon="checkmark" onPress={save} style={{ marginTop: space.sm }} />

        <TechPicker
          visible={picker}
          onClose={() => setPicker(false)}
          suggested={focus}
          exclude={s.attempts.map((a) => a.techId)}
          onDone={(ids) => {
            set({ attempts: [...s.attempts, ...ids.map((id) => ({ techId: id, tried: 1, hit: 0 }))] });
            setPicker(false);
          }}
        />
      </Screen>
      {saved ? (
        <Animated.View entering={FadeIn.duration(150)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7,6,5,0.85)', alignItems: 'center', justifyContent: 'center', gap: 16 }]}>
          <Animated.View entering={ZoomIn.duration(380).easing(EASE)}>
            <LottieAnim name="carimbo" size={170} fallback={<Hanko icon="checkmark" size={120} rotate={-8} />} />
          </Animated.View>
          <Text style={type.h2}>Treino registrado</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

/**
 * Seletor de técnicas sem precisar digitar: sugestões no topo, depois blocos por posição.
 * Permite marcar várias de uma vez.
 */
export function TechPicker({
  visible,
  onClose,
  onDone,
  exclude = [],
  suggested = [],
  title = 'Escolher técnicas',
  max,
}: {
  visible: boolean;
  onClose: () => void;
  onDone: (ids: string[]) => void;
  exclude?: string[];
  suggested?: string[];
  title?: string;
  max?: number;
}) {
  const { state } = useStore();
  const [sel, setSel] = useState<string[]>([]);
  const [sit, setSit] = useState<Situation | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (visible) {
      setSel([]);
      setSit(null);
      setQ('');
    }
  }, [visible]);

  const recent = useMemo(() => {
    const ids: string[] = [];
    for (const s of [...state.sessions].sort((a, b) => b.date.localeCompare(a.date))) for (const a of s.attempts) if (!ids.includes(a.techId)) ids.push(a.techId);
    return ids;
  }, [state.sessions]);
  const mine = TECHNIQUES.filter((t) => state.progress[t.id]?.inGame).map((t) => t.id);
  const sugg = [...new Set([...suggested, ...mine, ...recent])].filter((id) => TECH_BY_ID[id] && !exclude.includes(id)).slice(0, 12);

  const toggle = (id: string) =>
    setSel((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : max && cur.length >= max ? [...cur.slice(1), id] : [...cur, id]));

  const list = q.trim()
    ? searchTechniques(TECHNIQUES, { query: q }).filter((t) => !exclude.includes(t.id)).slice(0, 30)
    : sit
      ? TECHNIQUES.filter((t) => t.situation === sit && !exclude.includes(t.id))
      : [];

  const footer = (
    <Button label={sel.length ? `Adicionar ${sel.length} técnica${sel.length > 1 ? 's' : ''}` : 'Toque nas técnicas para marcar'} disabled={!sel.length} icon="checkmark" onPress={() => onDone(sel)} />
  );

  return (
    <Sheet visible={visible} onClose={onClose} title={sit && !q ? SITUATIONS[sit] : title} footer={footer}>
      <SearchBar value={q} onChange={setQ} placeholder="Buscar pelo nome (opcional)" />
      {sit && !q ? (
        <Pressable onPress={() => setSit(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="chevron-back" size={18} color={colors.shu} />
          <Text style={[type.bodyBold, { color: colors.shu }]}>Todas as posições</Text>
        </Pressable>
      ) : null}

      {!q && !sit ? (
        <>
          {sugg.length ? (
            <>
              <Text style={type.label}>Sugestões para você</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {sugg.map((id) => (
                  <Chip key={id} label={TECH_BY_ID[id].name} active={sel.includes(id)} onPress={() => toggle(id)} icon={suggested.includes(id) ? 'locate' : undefined} />
                ))}
              </View>
            </>
          ) : null}
          <Text style={type.label}>Escolha pela posição</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md }}>
            {SIT_ORDER.map((s, i) => (
              <CategoryTile
                key={s}
                sit={s}
                index={i}
                count={TECHNIQUES.filter((t) => t.situation === s).length}
                selected={sel.filter((id) => TECH_BY_ID[id]?.situation === s).length}
                onPress={() => setSit(s)}
              />
            ))}
          </View>
        </>
      ) : (
        <View key={`${sit}-${q}`}>
          {list.map((t, i) => {
            const on = sel.includes(t.id);
            return (
              <Animated.View key={t.id} entering={FadeInRight.delay(Math.min(i, 10) * 30).duration(250)}>
                <Pressable onPress={() => toggle(t.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <View style={[styles.check, on && styles.checkOn]}>{on ? <Ionicons name="checkmark" size={16} color={colors.onShu} /> : null}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyBold}>{t.name}</Text>
                    <Text style={type.small}>{q ? `${SITUATIONS[t.situation]} · ` : ''}{KINDS[t.kind]}</Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
          {!list.length ? <Text style={type.small}>Nada encontrado.</Text> : null}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  day: { width: 54, paddingVertical: 10, alignItems: 'center', borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', gap: 2 },
  dayOn: { backgroundColor: colors.shu, borderColor: colors.shu },
  addTech: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 18, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.shuDeep, backgroundColor: colors.shuSoft },
  check: { width: 26, height: 26, borderRadius: 6, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.shu, borderColor: colors.shu },
});

