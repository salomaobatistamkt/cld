import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Empty, IconButton, Screen, SectionLabel } from '../components/ui';
import { TECH_BY_ID } from '../data/techniques';
import { MONTHS, WEEKDAYS_SHORT, addDays, formatLong, formatMinutes, startOfWeek, toKey } from '../lib/dates';
import { useNav } from '../lib/nav';
import { sessionsInMonth, totalMinutes, trainedDaysThisWeek, weekStreak, weeklyMinutes } from '../lib/stats';
import { useStore } from '../lib/store';
import { SESSION_TYPES } from '../lib/types';
import { colors, radius, space, type } from '../theme';

export function Treinar() {
  const nav = useNav();
  const { state } = useStore();
  const today = new Date();
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const shift = (d: number) => setYm(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));

  const month = useMemo(() => sessionsInMonth(state.sessions, ym.y, ym.m), [state.sessions, ym]);
  const weeks = useMemo(() => weeklyMinutes(state.sessions, today, 12), [state.sessions]); // eslint-disable-line react-hooks/exhaustive-deps
  const streak = weekStreak(state.sessions, today);
  const trained = trainedDaysThisWeek(state.sessions, today);
  const max = Math.max(60, ...weeks.map((w) => w.minutes));
  const monday = startOfWeek(today);
  const todayKey = toKey(today);

  return (
    <Screen title="Treinar">
      {/* Faixa da semana */}
      <Card style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.md }}>
        {Array.from({ length: 7 }).map((_, i) => {
          const d = addDays(monday, i);
          const key = toKey(d);
          const on = trained.has(key);
          const isToday = key === todayKey;
          return (
            <View key={key} style={{ alignItems: 'center', gap: 6 }}>
              <Text style={[type.small, isToday && { color: colors.text, fontWeight: '700' }]}>{WEEKDAYS_SHORT[d.getDay()]}</Text>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? colors.accent : colors.surface2,
                  borderWidth: isToday ? 2 : 0,
                  borderColor: colors.text,
                }}
              >
                {on ? <Ionicons name="checkmark" size={18} color={colors.accentText} /> : <Text style={type.small}>{d.getDate()}</Text>}
              </View>
            </View>
          );
        })}
      </Card>

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Action icon="create-outline" label="Compor" onPress={() => nav.push({ name: 'compose' })} />
        <Action icon="radio-button-on" label="Ao vivo" onPress={() => nav.push({ name: 'live' })} />
        <Action icon="timer-outline" label="Rounds" onPress={() => nav.push({ name: 'timer' })} />
      </View>

      {/* Sequência */}
      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Text style={type.label}>Sequência</Text>
            <Text style={[type.h1, { color: colors.accent }]}>
              {streak} <Text style={type.h3}>semana{streak === 1 ? '' : 's'}</Text>
            </Text>
          </View>
          <Text style={type.small}>últimas 12 semanas</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 70, gap: 4 }}>
          {weeks.map((w, i) => (
            <View key={w.week} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
              <View
                style={{
                  height: `${Math.max(4, (w.minutes / max) * 100)}%`,
                  borderRadius: 3,
                  backgroundColor: w.minutes ? (i === weeks.length - 1 ? colors.accent : '#9C7A2A') : colors.surface2,
                }}
              />
            </View>
          ))}
        </View>
      </Card>

      {/* Mês */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.sm }}>
        <IconButton icon="chevron-back" label="Mês anterior" onPress={() => shift(-1)} />
        <Text style={[type.h2, { flex: 1, textAlign: 'center' }]}>
          {MONTHS[ym.m]} {ym.y}
        </Text>
        <IconButton icon="chevron-forward" label="Próximo mês" onPress={() => shift(1)} />
      </View>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="hourglass-outline" size={24} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Text style={type.label}>Tempo de tatame</Text>
          <Text style={type.h2}>{formatMinutes(totalMinutes(month))}</Text>
        </View>
        <Text style={type.small}>
          {month.length} treino{month.length === 1 ? '' : 's'}
        </Text>
      </Card>

      <SectionLabel>Treinos do mês</SectionLabel>
      {month.length ? (
        month.map((s) => (
          <Card key={s.id} onPress={() => nav.push({ name: 'compose', sessionId: s.id })} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ backgroundColor: colors.surface2, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={[type.small, { fontSize: 11, fontWeight: '700' }]}>{SESSION_TYPES[s.type]}</Text>
              </View>
              <Text style={[type.small, { flex: 1 }]}>{formatLong(s.date)}</Text>
              <Text style={type.small}>{formatMinutes(s.durationMin)}</Text>
            </View>
            <Text style={type.h3}>{s.title || SESSION_TYPES[s.type]}</Text>
            <View style={{ flexDirection: 'row', gap: 2 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Ionicons key={n} name="flame" size={13} color={n <= s.effort ? colors.accent : colors.surface2} />
              ))}
            </View>
            {s.attempts.length ? (
              <Text style={type.small} numberOfLines={2}>
                {s.attempts.map((a) => `${TECH_BY_ID[a.techId]?.name ?? a.techId} ${a.hit}/${a.tried}`).join(' · ')}
              </Text>
            ) : null}
            {s.notes ? (
              <Text style={type.small} numberOfLines={2}>
                {s.notes}
              </Text>
            ) : null}
          </Card>
        ))
      ) : (
        <Empty icon="fitness-outline" title="Nenhum treino neste mês" text="Toque em Compor para registrar um treino ou use Ao vivo durante a aula." />
      )}
    </Screen>
  );
}

function Action({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: space.md }}>
      <Ionicons name={icon} size={24} color={colors.accent} />
      <Text style={[type.small, { color: colors.text, fontWeight: '700' }]}>{label}</Text>
    </Card>
  );
}
