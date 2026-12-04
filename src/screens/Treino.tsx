import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Enso, Hanko } from '../components/deco';
import { Glass, Info } from '../components/glass';
import { Logo } from '../components/Logo';
import { Appear, Card, Empty, PressableScale, Screen, SectionLabel, EASE } from '../components/ui';
import { EXERCISES } from '../data/exercicios';
import { TECH_BY_ID } from '../data/techniques';
import { WEEKDAYS, WEEKDAYS_SHORT, addDays, formatLong, formatMinutes, startOfWeek, toKey, weekKey } from '../lib/dates';
import { useNav } from '../lib/nav';
import { nextSlot, sessionsInMonth, totalMinutes, trainedDaysThisWeek, weekStreak, weeklyMinutes } from '../lib/stats';
import { useStore } from '../lib/store';
import { SESSION_TYPES, Session } from '../lib/types';
import { colors, fonts, radius, space, type } from '../theme';


export function Treino() {
  const nav = useNav();
  const { state } = useStore();
  const today = new Date();
  const todayKey = toKey(today);
  const monday = startOfWeek(today);
  const trained = trainedDaysThisWeek(state.sessions, today);
  const streak = weekStreak(state.sessions, today);
  const weeks = useMemo(() => weeklyMinutes(state.sessions, today, 12), [state.sessions]); // eslint-disable-line react-hooks/exhaustive-deps
  const month = sessionsInMonth(state.sessions, today.getFullYear(), today.getMonth());
  const nxt = nextSlot(state.schedule, today);
  const focus = state.focus[weekKey(today)] ?? [];
  const recent = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const trainedToday = trained.has(todayKey);
  const max = Math.max(60, ...weeks.map((w) => w.minutes));
  const weekGoal = Math.max(2, state.schedule.length || 3);

  const nextLabel = nxt
    ? toKey(nxt.date) === todayKey
      ? `Hoje às ${nxt.slot.time}`
      : `${WEEKDAYS[nxt.date.getDay()]} às ${nxt.slot.time}`
    : null;

  return (
    <Screen title="Oss! Bora treinar?">
      {/* Herói: iniciar o treino */}
      <Animated.View entering={FadeInDown.delay(80).duration(500)}>
        <Glass tint="shu" r={radius.lg} style={{ padding: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <PressableScale onPress={() => nav.push({ name: 'live' })} scaleTo={0.93} accessibilityLabel="Iniciar treino">
              <Enso size={118} progress={trainedToday ? 1 : 0.86} stroke={8}>
                <Logo size={80} shadow={false} />
              </Enso>
            </PressableScale>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[type.h2, { flexShrink: 1 }]}>{trainedToday ? 'Treino feito' : 'Começar treino'}</Text>
                <Info
                  title="Treino ao vivo"
                  text={'Toque no círculo para iniciar o cronômetro do treino. A tela fica acesa enquanto ele roda e, ao encerrar, o tempo já vai preenchido no registro.' + (nxt ? ` Próximo horário fixo: ${nxt.slot.label}, ${formatMinutes(nxt.slot.durationMin)}.` : '')}
                />
              </View>
              {nextLabel && !trainedToday ? <Text style={type.small}>{nextLabel}</Text> : null}
            </View>
          </View>
        </Glass>
      </Animated.View>

      {/* Ações rápidas */}
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <QuickAction icon="create" index={1} label="Registrar" onPress={() => nav.push({ name: 'compose' })} />
        <QuickAction icon="timer" index={2} label="Rounds" onPress={() => nav.push({ name: 'timer' })} />
        <QuickAction icon="book" index={3} label="Técnicas" onPress={() => nav.goTab('tecnicas')} />
      </View>

      {/* Semana */}
      <SectionLabel>Esta semana</SectionLabel>
      <Appear index={2}>
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {Array.from({ length: 7 }).map((_, i) => {
              const d = addDays(monday, i);
              const key = toKey(d);
              const on = trained.has(key);
              const isToday = key === todayKey;
              return (
                <View key={key} style={{ alignItems: 'center', gap: 6 }}>
                  <Text style={[type.small, { fontSize: 11 }, isToday && { color: colors.text, fontFamily: fonts.bodyBold }]}>{WEEKDAYS_SHORT[d.getDay()]}</Text>
                  {on ? (
                    <Animated.View entering={ZoomIn.delay(150 + i * 60).duration(380).easing(EASE)}>
                      <Hanko icon="checkmark" size={34} rotate={i % 2 ? 4 : -5} />
                    </Animated.View>
                  ) : (
                    <View style={{ width: 34, height: 34, borderRadius: 6, borderWidth: isToday ? 1.5 : 1, borderColor: isToday ? colors.shu : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={[type.small, { color: isToday ? colors.text : colors.textFaint }]}>{d.getDate()}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
          <Text style={type.small}>
            {trained.size} de {weekGoal} treinos na semana{trained.size >= weekGoal ? ' · meta cumprida 🔥' : ''}
          </Text>
        </Card>
      </Appear>

      {/* Sequência e tempo */}
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Appear index={3} style={{ flex: 1 }}>
          <Card style={{ alignItems: 'center', gap: 6, flex: 1 }}>
            <Enso size={92} progress={Math.min(1, streak / 12)} stroke={7} color={colors.kin}>
              <Text style={[type.number, { fontSize: 30 }]}>{streak}</Text>
            </Enso>
            <Text style={type.small}>semana{streak === 1 ? '' : 's'} seguida{streak === 1 ? '' : 's'}</Text>
          </Card>
        </Appear>
        <Appear index={4} style={{ flex: 1.3 }}>
          <Card style={{ gap: 8, flex: 1 }}>
            <Text style={type.label}>Tatame no mês</Text>
            <Text style={[type.number, { fontSize: 26 }]}>{formatMinutes(totalMinutes(month))}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 40, gap: 3 }}>
              {weeks.map((w, i) => (
                <View key={w.week} style={{ flex: 1, height: `${Math.max(8, (w.minutes / max) * 100)}%`, borderRadius: 2, backgroundColor: w.minutes ? (i === weeks.length - 1 ? colors.shu : colors.shuDeep) : colors.surface3 }} />
              ))}
            </View>
            <Text style={[type.small, { fontSize: 11 }]}>{month.length} treinos · 12 semanas</Text>
          </Card>
        </Appear>
      </View>

      {/* Preparo físico */}
      <SectionLabel info="Alongamentos para o jiu-jitsu e exercícios para ganhar resistência. Toque num exercício para ver o vídeo.">Preparo físico</SectionLabel>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {(['alongamento', 'resistencia'] as const).map((g, i) => (
          <Appear key={g} index={i} style={{ flex: 1 }}>
            <Card onPress={() => nav.push({ name: 'exercicios', group: g })} style={{ gap: 6 }}>
              <Ionicons name={(g === 'alongamento' ? 'body' : 'flame') as never} size={24} color={colors.shu} />
              <Text style={type.bodyBold}>{g === 'alongamento' ? 'Alongamento' : 'Resistência'}</Text>
              <Text style={[type.small, { fontSize: 11.5 }]}>{EXERCISES.filter((e) => e.group === g).length} exercícios</Text>
            </Card>
          </Appear>
        ))}
      </View>

      {/* Foco */}
      <SectionLabel info="Até 3 técnicas para tentar em todos os treinos da semana. Você escolhe na Agenda e registra as tentativas ao salvar o treino." right={focus.length ? <Text onPress={() => nav.goTab('agenda')} style={[type.small, { color: colors.shu, fontFamily: fonts.bodyBold }]}>Trocar</Text> : undefined}>
        Foco da semana
      </SectionLabel>
      {focus.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {focus.map((id, i) => (
            <Appear key={id} index={i}>
              <PressableScale onPress={() => nav.push({ name: 'tech', id })} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.shuSoft, borderWidth: 1, borderColor: colors.shuDeep }}>
                <Text style={[type.bodyBold, { color: colors.text }]}>{TECH_BY_ID[id]?.name ?? id}</Text>
              </PressableScale>
            </Appear>
          ))}
        </View>
      ) : (
        <PressableScale onPress={() => nav.goTab('agenda')}>
          <Glass r={radius.md} style={{ paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="locate" size={18} color={colors.shu} />
            <Text style={[type.bodyBold, { flex: 1 }]}>Definir foco da semana</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
          </Glass>
        </PressableScale>
      )}

      {/* Últimos treinos */}
      <SectionLabel right={state.sessions.length ? <Text onPress={() => nav.push({ name: 'history' })} style={[type.small, { color: colors.shu, fontFamily: fonts.bodyBold }]}>Ver todos</Text> : undefined}>
        Últimos treinos
      </SectionLabel>
      {recent.length ? (
        recent.map((s, i) => <SessionCard key={s.id} s={s} index={i} />)
      ) : (
        <Empty icon="flame-outline" title="Nenhum treino ainda" text="Toque em Iniciar quando chegar no tatame, ou registre um treino que já fez." />
      )}
    </Screen>
  );
}

function QuickAction({ icon, label, onPress, index }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void; index: number }) {
  return (
    <Appear index={index} style={{ flex: 1 }}>
      <Card onPress={onPress} style={{ alignItems: 'center', gap: 6, paddingVertical: space.md }}>
        <Ionicons name={icon} size={24} color={colors.shu} />
        <Text style={type.bodyBold}>{label}</Text>
      </Card>
    </Appear>
  );
}

export function SessionCard({ s, index }: { s: Session; index: number }) {
  const nav = useNav();
  return (
    <Appear index={index}>
      <Card onPress={() => nav.push({ name: 'compose', sessionId: s.id })} style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ alignItems: 'center', width: 44 }}>
          <Text style={[type.number, { fontSize: 24 }]}>{Number(s.date.slice(8))}</Text>
          <Text style={[type.small, { fontSize: 11 }]}>{['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(s.date.slice(5, 7)) - 1]}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[type.bodyBold, { flex: 1 }]} numberOfLines={1}>
              {s.title || SESSION_TYPES[s.type]}
            </Text>
            <Text style={type.small}>{formatMinutes(s.durationMin)}</Text>
          </View>
          <Text style={type.small} numberOfLines={1}>
            {SESSION_TYPES[s.type]}
            {s.attempts.length ? ` · ${s.attempts.map((a) => TECH_BY_ID[a.techId]?.name ?? a.techId).join(', ')}` : ''}
          </Text>
        </View>
        <Hanko text={String(s.effort)} size={30} filled={s.effort >= 4} color={s.effort >= 4 ? colors.shu : colors.textFaint} rotate={3} />
      </Card>
    </Appear>
  );
}

export function HistoryScreen() {
  const nav = useNav();
  const { state } = useStore();
  const sorted = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date));
  const groups = new Map<string, Session[]>();
  for (const s of sorted) groups.set(s.date.slice(0, 7), [...(groups.get(s.date.slice(0, 7)) ?? []), s]);
  const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  return (
    <Screen title="Histórico" info={`${state.sessions.length} treinos registrados.`} onBack={nav.pop}>
      {sorted.length ? (
        [...groups.entries()].map(([ym, list]) => (
          <View key={ym} style={{ gap: space.sm }}>
            <SectionLabel right={<Text style={type.small}>{formatMinutes(totalMinutes(list))}</Text>}>
              {`${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`}
            </SectionLabel>
            {list.map((s, i) => (
              <SessionCard key={s.id} s={s} index={i} />
            ))}
          </View>
        ))
      ) : (
        <Empty icon="time-outline" title="Sem treinos" text="Os treinos registrados aparecem aqui." />
      )}
    </Screen>
  );
}
