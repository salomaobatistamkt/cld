import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Empty, Field, IconButton, Screen, SectionLabel, Sheet, Stepper, Toggle } from '../components/ui';
import { TECH_BY_ID } from '../data/techniques';
import { MONTHS, WEEKDAYS, WEEKDAYS_SHORT, addDays, formatLong, formatMinutes, fromKey, monthGrid, startOfWeek, toKey, weekKey } from '../lib/dates';
import { useNav } from '../lib/nav';
import { syncReminders } from '../lib/notify';
import { isValidTime, nextSlot, slotsOnWeekday } from '../lib/stats';
import { newId, useStore } from '../lib/store';
import { SESSION_TYPES, Slot } from '../lib/types';
import { colors, radius, space, type } from '../theme';
import { TechPicker } from './Compor';
import { confirm } from './MeuJogo';

const EMPTY_SLOT: Slot = { id: '', weekday: 1, time: '19:00', label: 'Aula', durationMin: 90, reminder: true, reminderMin: 60 };

export function Agenda() {
  const nav = useNav();
  const { state, update, ready } = useStore();
  const today = new Date();
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState(toKey(today));
  const [editing, setEditing] = useState<Slot | null>(null);
  const [picker, setPicker] = useState(false);
  const shift = (d: number) => setYm(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));

  // lembretes: reagenda sempre que os horários mudam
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
    update((s) => ({
      ...s,
      schedule: slot.id ? s.schedule.map((x) => (x.id === slot.id ? slot : x)) : [...s.schedule, { ...slot, id: newId() }],
    }));
    setEditing(null);
  };

  return (
    <Screen title="Agenda">
      {/* Próximo treino */}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="alarm-outline" size={26} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Text style={type.label}>Próximo treino</Text>
          {nxt ? (
            <>
              <Text style={type.h3}>
                {nxt.slot.label} · {WEEKDAYS[nxt.date.getDay()]} {nxt.slot.time}
              </Text>
              <Text style={type.small}>{nxt.slot.reminder ? `Lembrete ${nxt.slot.reminderMin} min antes` : 'Sem lembrete'}</Text>
            </>
          ) : (
            <Text style={type.small}>Cadastre seus horários fixos abaixo.</Text>
          )}
        </View>
      </Card>

      {/* Foco da semana */}
      <SectionLabel right={<Button label={focus.length ? 'Trocar' : 'Escolher'} variant="ghost" icon="locate-outline" onPress={() => setPicker(true)} style={{ paddingVertical: 6 }} />}>
        Foco da semana
      </SectionLabel>
      {focus.length ? (
        <Card style={{ gap: space.md }}>
          {focus.map((id) => {
            const t = TECH_BY_ID[id];
            const a = weekAttempts(id);
            return (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable onPress={() => nav.push({ name: 'tech', id })} style={{ flex: 1 }}>
                  <Text style={[type.body, { fontWeight: '600' }]}>{t?.name ?? id}</Text>
                  <Text style={type.small}>{a.tried ? `${a.hit}/${a.tried} acertos nesta semana` : 'Ainda não tentou nesta semana'}</Text>
                </Pressable>
                <Ionicons name="close" size={18} color={colors.textFaint} onPress={() => setFocus(focus.filter((x) => x !== id))} />
              </View>
            );
          })}
          <Text style={type.small}>Dica: tente o foco em todos os rolas e registre no Compor.</Text>
        </Card>
      ) : (
        <Text style={type.small}>Escolha até 3 técnicas para tentar em todos os treinos desta semana.</Text>
      )}

      {/* Calendário */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.sm }}>
        <IconButton icon="chevron-back" label="Mês anterior" onPress={() => shift(-1)} />
        <Text style={[type.h2, { flex: 1, textAlign: 'center' }]}>
          {MONTHS[ym.m]} {ym.y}
        </Text>
        <IconButton icon="chevron-forward" label="Próximo mês" onPress={() => shift(1)} />
      </View>
      <Card style={{ paddingHorizontal: space.sm, gap: 4 }}>
        <View style={{ flexDirection: 'row' }}>
          {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
            <Text key={wd} style={[type.small, { flex: 1, textAlign: 'center', fontSize: 11 }]}>
              {WEEKDAYS_SHORT[wd]}
            </Text>
          ))}
        </View>
        {grid.map((row, i) => (
          <View key={i} style={{ flexDirection: 'row' }}>
            {row.map((d, j) => {
              if (!d) return <View key={j} style={{ flex: 1, height: 44 }} />;
              const key = toKey(d);
              const trained = trainedDays.has(key);
              const planned = scheduledWeekdays.has(d.getDay()) && key >= todayKey;
              const sel = key === selected;
              return (
                <Pressable key={j} onPress={() => setSelected(key)} style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: trained ? colors.accent : sel ? colors.surface2 : 'transparent',
                      borderWidth: key === todayKey ? 1.5 : sel && !trained ? 1 : 0,
                      borderColor: key === todayKey ? colors.text : colors.border,
                    }}
                  >
                    <Text style={{ color: trained ? colors.accentText : colors.text, fontWeight: trained || sel ? '700' : '400', fontSize: 14 }}>{d.getDate()}</Text>
                  </View>
                  {planned && !trained ? <View style={{ position: 'absolute', bottom: 2, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent }} /> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: space.lg, justifyContent: 'center', paddingTop: 6 }}>
          <Legend color={colors.accent} label="Treinou" filled />
          <Legend color={colors.accent} label="Horário fixo" />
        </View>
      </Card>

      {/* Dia selecionado */}
      <Card style={{ gap: space.sm }}>
        <Text style={type.h3}>{formatLong(selected)}</Text>
        {daySessions.map((s) => (
          <Pressable key={s.id} onPress={() => nav.push({ name: 'compose', sessionId: s.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
            <Text style={[type.body, { flex: 1 }]}>{s.title || SESSION_TYPES[s.type]}</Text>
            <Text style={type.small}>{formatMinutes(s.durationMin)}</Text>
          </Pressable>
        ))}
        {daySlots.map((s) => (
          <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="time-outline" size={18} color={colors.textDim} />
            <Text style={[type.body, { flex: 1 }]}>
              {s.time} · {s.label}
            </Text>
            <Text style={type.small}>{formatMinutes(s.durationMin)}</Text>
          </View>
        ))}
        {!daySessions.length && !daySlots.length ? <Text style={type.small}>Nada neste dia.</Text> : null}
        {selected <= todayKey ? (
          <Button
            label="Registrar treino neste dia"
            icon="add"
            variant="secondary"
            onPress={() => nav.push({ name: 'compose', date: selected, minutes: daySlots[0]?.durationMin })}
          />
        ) : null}
      </Card>

      {/* Horários fixos */}
      <SectionLabel right={<Button label="Novo" icon="add" variant="ghost" onPress={() => setEditing({ ...EMPTY_SLOT })} style={{ paddingVertical: 6 }} />}>
        Horários fixos
      </SectionLabel>
      {state.schedule.length ? (
        [...state.schedule]
          .sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7) || a.time.localeCompare(b.time))
          .map((s) => (
            <Card key={s.id} onPress={() => setEditing({ ...s })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 52, alignItems: 'center', backgroundColor: colors.surface2, borderRadius: radius.sm, paddingVertical: 6 }}>
                <Text style={[type.small, { fontWeight: '700' }]}>{WEEKDAYS_SHORT[s.weekday]}</Text>
                <Text style={[type.h3, { fontSize: 15 }]}>{s.time}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={type.h3}>{s.label}</Text>
                <Text style={type.small}>
                  {formatMinutes(s.durationMin)}
                  {s.reminder ? ` · lembrete ${s.reminderMin} min antes` : ''}
                </Text>
              </View>
              <Ionicons name={s.reminder ? 'notifications' : 'notifications-off-outline'} size={18} color={s.reminder ? colors.accent : colors.textFaint} />
            </Card>
          ))
      ) : (
        <Empty icon="time-outline" title="Sem horários fixos" text="Adicione os dias e horários das suas aulas para receber lembretes." />
      )}
      {Platform.OS === 'web' ? <Text style={type.small}>Lembretes funcionam no celular (Android e iPhone).</Text> : null}

      <Sheet visible={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar horário' : 'Novo horário'}>
        {editing ? (
          <>
            <Text style={type.label}>Dia da semana</Text>
            <ChipRow>
              {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
                <Chip key={wd} label={WEEKDAYS_SHORT[wd]} active={editing.weekday === wd} onPress={() => setEditing({ ...editing, weekday: wd })} />
              ))}
            </ChipRow>
            <Field label="Horário (HH:MM)" value={editing.time} onChangeText={(v) => setEditing({ ...editing, time: v })} keyboardType="numbers-and-punctuation" placeholder="19:00" />
            {!isValidTime(editing.time) ? <Text style={[type.small, { color: colors.danger }]}>Use o formato 19:30</Text> : null}
            <Field label="Nome" value={editing.label} onChangeText={(v) => setEditing({ ...editing, label: v })} placeholder="Aula, open mat, drill…" />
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

      <TechPicker
        visible={picker}
        title="Foco da semana"
        onClose={() => setPicker(false)}
        exclude={focus}
        onPick={(id) => {
          setFocus([...focus, id].slice(-3));
          if (focus.length >= 2) setPicker(false);
        }}
      />
    </Screen>
  );
}

function Legend({ color, label, filled }: { color: string; label: string; filled?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: filled ? 10 : 5, height: filled ? 10 : 5, borderRadius: 5, backgroundColor: color }} />
      <Text style={[type.small, { fontSize: 11 }]}>{label}</Text>
    </View>
  );
}
