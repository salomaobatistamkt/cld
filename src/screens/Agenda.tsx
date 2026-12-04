import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Hanko } from '../components/deco';
import { Glass } from '../components/glass';
import { Appear, Button, Card, Chip, ChipRow, Empty, Field, IconButton, PressableScale, Screen, SectionLabel, Sheet, Stepper, Toggle, EASE } from '../components/ui';
import { TECH_BY_ID } from '../data/techniques';
import { MONTHS, WEEKDAYS, WEEKDAYS_SHORT, addDays, formatLong, formatMinutes, fromKey, monthGrid, startOfWeek, toKey, weekKey } from '../lib/dates';
import { useNav } from '../lib/nav';
import { syncReminders } from '../lib/notify';
import { isValidTime, nextSlot, slotsOnWeekday } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { SESSION_TYPES, Slot } from '../lib/types';
import { colors, fonts, radius, space, type } from '../theme';
import { TechPicker } from './Compor';
import { confirm } from './MeuTreino';

const EMPTY_SLOT: Slot = { id: '', weekday: 1, time: '19:00', label: 'Aula', durationMin: 90, reminder: true, reminderMin: 60 };
const QUICK_TIMES = ['06:30', '07:00', '12:00', '18:30', '19:00', '20:00'];

export function Agenda() {
  const nav = useNav();
  const { state, update, ready } = useStore();
  const today = new Date();
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState(toKey(today));
  const [editing, setEditing] = useState<Slot | null>(null);
  const [picker, setPicker] = useState(false);
  const shift = (d: number) => setYm(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));

  const scheduleSig = JSON.stringify(state.schedule);
  const firstSync = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (firstSync.current && !state.schedule.some((s) => s.reminder)) {
      firstSync.current = false;
      return;
    }
    firstSync.current = false;
    syncReminders(state.schedule).catch(() => {});
  }, [scheduleSig, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const grid = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const trainedDays = useMemo(() => new Set(state.sessions.map((s) => s.date)), [state.sessions]);
  const scheduledWeekdays = new Set(state.schedule.map((s) => s.weekday));
  const todayKey = toKey(today);
  const daySessions = state.sessions.filter((s) => s.date === selected);
  const daySlots = slotsOnWeekday(state.schedule, fromKey(selected).getDay());
  const nxt = nextSlot(state.schedule, today);

  const wk = weekKey(today);
  const focus = state.focus[wk] ?? [];
  const weekStart = toKey(startOfWeek(today));
  const weekEnd = toKey(addDays(startOfWeek(today), 7));
  const weekAttempts = (id: string) =>
    state.sessions
      .filter((s) => s.date >= weekStart && s.date < weekEnd)
      .flatMap((s) => s.attempts)
      .filter((a) => a.techId === id)
      .reduce((acc, a) => ({ tried: acc.tried + a.tried, hit: acc.hit + a.hit }), { tried: 0, hit: 0 });
  const setFocus = (ids: string[]) => update((s) => ({ ...s, focus: { ...s.focus, [wk]: ids } }));

  const saveSlot = () => {
    if (!editing || !isValidTime(editing.time)) return;
    const [h, m] = editing.time.trim().split(':');
    const slot = { ...editing, time: `${h.padStart(2, '0')}:${m}` };
    update((s) => ({ ...s, schedule: slot.id ? s.schedule.map((x) => (x.id === slot.id ? slot : x)) : [...s.schedule, { ...slot, id: newId() }] }));
    setEditing(null);
  };

  return (
    <Screen title="Agenda" info="Escolha o foco da semana, cadastre seus horários fixos (com lembrete) e veja no calendário os dias em que treinou.">
      {/* Foco da semana */}
      <SectionLabel info="Até 3 técnicas para tentar em todos os treinos desta semana. Ao registrar um treino, marque quantas vezes tentou e encaixou." right={focus.length ? <Text onPress={() => setPicker(true)} style={[type.small, { color: colors.shu, fontFamily: fonts.bodyBold }]}>Trocar</Text> : undefined}>
        Foco da semana
      </SectionLabel>
      {focus.length ? (
        <Card tone="shu" style={{ gap: space.md }}>
          {focus.map((id, i) => {
            const a = weekAttempts(id);
            return (
              <Appear key={id} index={i}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Hanko text={String(i + 1)} size={30} rotate={-3} />
                  <Pressable onPress={() => nav.push({ name: 'tech', id })} style={{ flex: 1 }}>
                    <Text style={type.bodyBold}>{TECH_BY_ID[id]?.name ?? id}</Text>
                    <Text style={type.small}>{a.tried ? `${a.hit}/${a.tried} encaixes nesta semana` : 'Ainda não tentou nesta semana'}</Text>
                  </Pressable>
                  <Ionicons name="close" size={18} color={colors.textFaint} onPress={() => setFocus(focus.filter((x) => x !== id))} />
                </View>
              </Appear>
            );
          })}
        </Card>
      ) : (
        <PressableScale onPress={() => setPicker(true)}>
          <Glass tint="shu" r={radius.md} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.lg }}>
            <Ionicons name="locate" size={22} color={colors.shu} />
            <Text style={[type.bodyBold, { flex: 1 }]}>Escolher técnicas</Text>
            <Ionicons name="add" size={20} color={colors.text} />
          </Glass>
        </PressableScale>
      )}

      {/* Calendário */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.lg }}>
        <IconButton icon="chevron-back" label="Mês anterior" onPress={() => shift(-1)} />
        <Animated.Text key={`${ym.y}-${ym.m}`} entering={FadeIn.duration(250)} style={[type.h2, { flex: 1, textAlign: 'center' }]}>
          {MONTHS[ym.m]} <Text style={{ color: colors.textDim }}>{ym.y}</Text>
        </Animated.Text>
        <IconButton icon="chevron-forward" label="Próximo mês" onPress={() => shift(1)} />
      </View>
      <Card style={{ paddingHorizontal: space.sm, gap: 2 }}>
        <View style={{ flexDirection: 'row', marginBottom: 4 }}>
          {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
            <Text key={wd} style={[type.label, { flex: 1, textAlign: 'center', fontSize: 9.5, letterSpacing: 1 }]}>
              {WEEKDAYS_SHORT[wd]}
            </Text>
          ))}
        </View>
        <Animated.View key={`${ym.y}-${ym.m}`} entering={FadeIn.duration(300)}>
          {grid.map((row, i) => (
            <View key={i} style={{ flexDirection: 'row' }}>
              {row.map((d, j) => {
                if (!d) return <View key={j} style={{ flex: 1, height: 46 }} />;
                const key = toKey(d);
                const trained = trainedDays.has(key);
                const planned = scheduledWeekdays.has(d.getDay()) && key >= todayKey;
                const sel = key === selected;
                return (
                  <Pressable key={j} onPress={() => setSelected(key)} style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' }}>
                    {trained ? (
                      <Animated.View entering={ZoomIn.delay(j * 25).duration(380).easing(EASE)}>
                        <Hanko text={String(d.getDate())} size={34} rotate={((d.getDate() % 3) - 1) * 3} />
                      </Animated.View>
                    ) : (
                      <View style={{ width: 34, height: 34, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? colors.surface3 : 'transparent', borderWidth: key === todayKey ? 1.5 : 0, borderColor: colors.shu }}>
                        <Text style={{ color: key < todayKey ? colors.textFaint : colors.text, fontFamily: sel ? fonts.bodyBold : fonts.body, fontSize: 14 }}>{d.getDate()}</Text>
                      </View>
                    )}
                    {planned && !trained ? <View style={{ position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.kin }} /> : null}
                    {sel && trained ? <View style={{ position: 'absolute', bottom: 0, width: 16, height: 2, backgroundColor: colors.text }} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Animated.View>
        <View style={{ flexDirection: 'row', gap: space.lg, justifyContent: 'center', paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.shu }} />
            <Text style={[type.small, { fontSize: 11 }]}>Treinou</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.kin }} />
            <Text style={[type.small, { fontSize: 11 }]}>Dia de aula</Text>
          </View>
        </View>
      </Card>

      {/* Dia selecionado */}
      <Animated.View key={selected} entering={FadeIn.duration(250)}>
        <Card style={{ gap: space.sm }}>
          <Text style={type.h3}>{formatLong(selected)}</Text>
          {daySessions.map((s) => (
            <Pressable key={s.id} onPress={() => nav.push({ name: 'compose', sessionId: s.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="checkmark-circle" size={18} color={colors.shu} />
              <Text style={[type.body, { flex: 1 }]}>{s.title || SESSION_TYPES[s.type]}</Text>
              <Text style={type.small}>{formatMinutes(s.durationMin)}</Text>
            </Pressable>
          ))}
          {daySlots.map((s) => (
            <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="time-outline" size={18} color={colors.kin} />
              <Text style={[type.body, { flex: 1 }]}>
                {s.time} · {s.label}
              </Text>
              <Text style={type.small}>{formatMinutes(s.durationMin)}</Text>
            </View>
          ))}
          {!daySessions.length && !daySlots.length ? <Text style={type.small}>Nada neste dia.</Text> : null}
          {selected <= todayKey ? (
            <Button label="Registrar treino neste dia" icon="add" variant="secondary" onPress={() => nav.push({ name: 'compose', date: selected, minutes: daySlots[0]?.durationMin })} />
          ) : null}
        </Card>
      </Animated.View>

      {/* Horários fixos */}
      <SectionLabel right={<Text onPress={() => setEditing({ ...EMPTY_SLOT })} style={[type.small, { color: colors.shu, fontFamily: fonts.bodyBold }]}>+ Novo</Text>}>
        Horários fixos
      </SectionLabel>
      {state.schedule.length ? (
        [...state.schedule]
          .sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7) || a.time.localeCompare(b.time))
          .map((s, i) => (
            <Appear key={s.id} index={i}>
              <Card onPress={() => setEditing({ ...s })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 58, alignItems: 'center', borderRightWidth: 1, borderRightColor: colors.border, paddingRight: 12 }}>
                  <Text style={[type.label, { color: colors.shu, letterSpacing: 1 }]}>{WEEKDAYS_SHORT[s.weekday]}</Text>
                  <Text style={[type.number, { fontSize: 19 }]}>{s.time}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={type.bodyBold}>{s.label}</Text>
                  <Text style={type.small}>
                    {formatMinutes(s.durationMin)}
                    {s.reminder ? ` · lembrete ${formatMinutes(s.reminderMin)} antes` : ''}
                  </Text>
                </View>
                <Ionicons name={s.reminder ? 'notifications' : 'notifications-off-outline'} size={18} color={s.reminder ? colors.kin : colors.textFaint} />
              </Card>
            </Appear>
          ))
      ) : (
        <Empty icon="time-outline" title="Sem horários fixos" text="Cadastre os dias e horários das suas aulas para receber lembretes." action={<Button label="Adicionar horário" icon="add" variant="ghost" onPress={() => setEditing({ ...EMPTY_SLOT })} style={{ marginTop: space.sm }} />} />
      )}

      <Sheet visible={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar horário' : 'Novo horário'}>
        {editing ? (
          <>
            <Text style={type.label}>Dia da semana</Text>
            <ChipRow>
              {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
                <Chip key={wd} label={WEEKDAYS_SHORT[wd]} active={editing.weekday === wd} onPress={() => setEditing({ ...editing, weekday: wd })} />
              ))}
            </ChipRow>
            <Text style={type.label}>Horário</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {QUICK_TIMES.map((t) => (
                <Chip key={t} label={t} active={editing.time === t} onPress={() => setEditing({ ...editing, time: t })} />
              ))}
            </View>
            <Field label="Ou digite (HH:MM)" value={editing.time} onChangeText={(v) => setEditing({ ...editing, time: v })} keyboardType="numbers-and-punctuation" placeholder="19:00" />
            {!isValidTime(editing.time) ? <Text style={[type.small, { color: colors.danger }]}>Use o formato 19:30</Text> : null}
            <Text style={type.label}>Tipo</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {['Aula', 'Open mat', 'Drill', 'Particular', 'Competição'].map((l) => (
                <Chip key={l} label={l} active={editing.label === l} onPress={() => setEditing({ ...editing, label: l })} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[type.body, { flex: 1 }]}>Duração</Text>
              <Stepper value={editing.durationMin} min={15} max={300} step={15} format={formatMinutes} onChange={(v) => setEditing({ ...editing, durationMin: v })} />
            </View>
            <Toggle value={editing.reminder} onChange={(v) => setEditing({ ...editing, reminder: v })} label="Lembrete" hint="Notificação toda semana antes do treino" />
            {editing.reminder ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[type.body, { flex: 1 }]}>Avisar antes</Text>
                <Stepper value={editing.reminderMin} min={5} max={240} step={5} format={formatMinutes} onChange={(v) => setEditing({ ...editing, reminderMin: v })} />
              </View>
            ) : null}
            <Button label="Salvar" icon="checkmark" onPress={saveSlot} disabled={!isValidTime(editing.time)} />
            {editing.id ? (
              <Button
                label="Apagar horário"
                variant="ghost"
                icon="trash-outline"
                onPress={() =>
                  confirm('Apagar horário?', 'O lembrete também será cancelado.', () => {
                    update((s) => ({ ...s, schedule: s.schedule.filter((x) => x.id !== editing.id) }));
                    setEditing(null);
                  })
                }
              />
            ) : null}
          </>
        ) : null}
      </Sheet>

      <TechPicker visible={picker} title="Foco da semana" max={3} onClose={() => setPicker(false)} exclude={[]} onDone={(ids) => {
        setFocus(ids.slice(0, 3));
        setPicker(false);
      }} />
    </Screen>
  );
}
