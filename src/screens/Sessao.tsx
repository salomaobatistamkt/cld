import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Text, Vibration, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Enso, Seigaiha } from '../components/deco';
import { Logo } from '../components/Logo';
import { Button, Card, Screen, SectionLabel, Stepper, Toggle, EASE } from '../components/ui';
import { formatClock, toKey } from '../lib/dates';
import { useNav } from '../lib/nav';
import { cancel, notifyIn } from '../lib/notify';
import { useStore } from '../lib/store';
import { PREP_SEC, Phase, timerAt, totalDuration } from '../lib/timer';
import { colors, fonts, space, type } from '../theme';

function buzz(kind: 'start' | 'end' | 'tick') {
  if (Platform.OS === 'web') return;
  if (kind === 'tick') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    return;
  }
  Haptics.notificationAsync(kind === 'start' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
  Vibration.vibrate(kind === 'start' ? [0, 400] : [0, 300, 150, 300, 150, 600]);
}

function KeepAwake() {
  useKeepAwake();
  return null;
}

/** Cronômetro do treino: conta o tempo de tatame e abre o registro no fim. */
export function LiveScreen() {
  const nav = useNav();
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [acc, setAcc] = useState(0);
  const [now, setNow] = useState(Date.now());
  const running = startedAt !== null;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running]);

  const elapsed = acc + (running ? (now - startedAt) / 1000 : 0);
  // o ensō completa uma volta a cada hora
  const progress = (elapsed % 3600) / 3600 || (elapsed > 0 ? 1 : 0);

  const toggle = () => {
    if (running) {
      setAcc(elapsed);
      setStartedAt(null);
    } else {
      setNow(Date.now());
      setStartedAt(Date.now());
      buzz('start');
    }
  };

  const finish = () => {
    const minutes = Math.max(5, Math.round(elapsed / 60 / 5) * 5);
    nav.pop();
    nav.push({ name: 'compose', date: toKey(new Date()), minutes });
  };

  return (
    <Screen title="Treino ao vivo" subtitle="A tela fica acesa enquanto o cronômetro roda" onBack={nav.pop}>
      {running ? <KeepAwake /> : null}
      <Card style={{ alignItems: 'center', paddingVertical: space.xl, overflow: 'hidden' }}>
        <Seigaiha opacity={running ? 0.08 : 0.04} color={colors.shu} />
        <Enso size={260} progress={progress} stroke={12} duration={500}>
          <Logo size={78} spin={running} fast shadow={false} />
          <Text style={[type.label, { color: running ? colors.shu : colors.textDim, marginTop: 8 }]}>{running ? 'Treinando' : elapsed ? 'Pausado' : 'Pronto'}</Text>
          <Text style={[type.number, { fontSize: 54, marginTop: 4 }]}>{formatClock(elapsed)}</Text>
        </Enso>
      </Card>
      <Button label={running ? 'Pausar' : elapsed ? 'Continuar' : 'Começar'} icon={running ? 'pause' : 'play'} onPress={toggle} />
      <Button label="Encerrar e registrar" icon="checkmark" variant="secondary" disabled={elapsed < 1} onPress={finish} />
      <Button label="Timer de rounds" icon="timer-outline" variant="ghost" onPress={() => nav.push({ name: 'timer' })} />
    </Screen>
  );
}

const PHASE: Record<Phase, { label: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string }> = {
  preparar: { label: 'Prepare-se', icon: 'hand-left', color: colors.kin },
  luta: { label: 'Luta', icon: 'flash', color: colors.shu },
  descanso: { label: 'Descanso', icon: 'leaf', color: colors.matcha },
  fim: { label: 'Fim', icon: 'flag', color: colors.textDim },
};

export function TimerScreen() {
  const nav = useNav();
  const { state, update } = useStore();
  const cfg = state.timer;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [acc, setAcc] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [notifyOn, setNotifyOn] = useState(true);
  const running = startedAt !== null;
  const notifId = useRef<string | null>(null);
  const last = useRef<{ phase: Phase; round: number; sec: number } | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [running]);

  const elapsed = acc + (running ? (now - startedAt) / 1000 : 0);
  const st = timerAt(cfg, elapsed);

  useEffect(() => {
    if (!running) return;
    const sec = Math.ceil(st.remaining);
    const prev = last.current;
    if (prev && (prev.phase !== st.phase || prev.round !== st.round)) {
      buzz(st.phase === 'luta' ? 'start' : 'end');
      if (st.phase !== 'fim' && notifyOn) scheduleEnd(st.remaining, st.phase, st.round);
    } else if (prev && sec !== prev.sec && sec <= 3 && sec > 0) {
      buzz('tick');
    }
    last.current = { phase: st.phase, round: st.round, sec };
    if (st.phase === 'fim') {
      setAcc(totalDuration(cfg));
      setStartedAt(null);
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  const scheduleEnd = async (seconds: number, phase: Phase, round: number) => {
    await cancel(notifId.current);
    const msg =
      phase === 'luta' ? (round === cfg.rounds ? 'Último round terminou. Oss!' : `Fim do round ${round}. Respire.`) : phase === 'descanso' ? `Round ${round + 1} vai começar!` : 'Primeiro round começando!';
    notifId.current = await notifyIn(seconds, 'Tatame', msg);
  };

  const start = () => {
    if (st.phase === 'fim') {
      setAcc(0);
      last.current = null;
    }
    const base = st.phase === 'fim' ? 0 : elapsed;
    const s0 = timerAt(cfg, base);
    setNow(Date.now());
    setStartedAt(Date.now());
    if (notifyOn) scheduleEnd(s0.remaining, s0.phase, s0.round);
  };
  const pause = () => {
    setAcc(elapsed);
    setStartedAt(null);
    cancel(notifId.current);
  };
  const reset = () => {
    setAcc(0);
    setStartedAt(null);
    last.current = null;
    cancel(notifId.current);
  };
  useEffect(() => () => void cancel(notifId.current), []);

  const setCfg = (patch: Partial<typeof cfg>) => update((s) => ({ ...s, timer: { ...s.timer, ...patch } }));
  const idle = !running && elapsed === 0;
  const ph = PHASE[st.phase];
  const progress = idle ? 1 : st.phaseLength ? st.remaining / st.phaseLength : 0;

  return (
    <Screen title="Timer de rounds" onBack={nav.pop}>
      {running ? <KeepAwake /> : null}
      <Card style={{ alignItems: 'center', paddingVertical: space.xl, overflow: 'hidden', borderColor: running ? ph.color : colors.border }}>
        <Seigaiha opacity={running ? 0.08 : 0.03} color={ph.color} />
        <Enso size={270} progress={progress} color={idle ? colors.shu : ph.color} stroke={12} duration={250}>
          <Animated.View key={st.phase + idle} entering={ZoomIn.duration(320).easing(EASE)}>
            <Ionicons name={idle ? 'hand-left' : ph.icon} size={34} color={idle ? colors.shu : ph.color} />
          </Animated.View>
          <Text style={[type.label, { color: colors.textDim }]}>{idle ? 'Pronto' : ph.label}</Text>
          <Text style={[type.number, { fontSize: 56 }]}>{formatClock(idle ? cfg.roundSec : st.remaining)}</Text>
          <Text style={type.small}>
            Round {st.round} de {cfg.rounds}
          </Text>
        </Enso>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: space.md }}>
          {Array.from({ length: cfg.rounds }).map((_, i) => {
            const doneRound = st.phase === 'fim' || i + 1 < st.round || (i + 1 === st.round && st.phase === 'descanso');
            const cur = i + 1 === st.round && st.phase === 'luta';
            return <Animated.View key={i} entering={FadeIn.delay(i * 40)} style={{ width: cur ? 22 : 10, height: 10, borderRadius: 5, backgroundColor: doneRound ? colors.shu : cur ? ph.color : colors.surface3 }} />;
          })}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Button style={{ flex: 1 }} label={running ? 'Pausar' : st.phase === 'fim' ? 'De novo' : idle ? 'Hajime! Começar' : 'Continuar'} icon={running ? 'pause' : 'play'} onPress={running ? pause : start} />
        <Button label="Zerar" icon="refresh" variant="secondary" onPress={reset} disabled={idle} />
      </View>

      <SectionLabel>Configuração</SectionLabel>
      <Card style={{ gap: space.md, opacity: idle ? 1 : 0.5 }}>
        <Row label="Rounds">
          <Stepper value={cfg.rounds} min={1} max={20} onChange={(v) => idle && setCfg({ rounds: v })} />
        </Row>
        <Row label="Duração do round">
          <Stepper value={cfg.roundSec} min={30} max={1200} step={30} format={formatClock} onChange={(v) => idle && setCfg({ roundSec: v })} />
        </Row>
        <Row label="Descanso">
          <Stepper value={cfg.restSec} min={0} max={600} step={15} format={formatClock} onChange={(v) => idle && setCfg({ restSec: v })} />
        </Row>
      </Card>
      <Card>
        <Toggle value={notifyOn} onChange={setNotifyOn} label="Aviso com som" hint="Notificação no fim de cada fase, mesmo com o celular bloqueado" />
      </Card>
      <Text style={type.small}>
        {PREP_SEC}s para se preparar. Total: {formatClock(totalDuration(cfg))}. Vibra na troca de fase e nos 3 últimos segundos.
      </Text>
    </Screen>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text style={[type.body, { flex: 1 }]}>{label}</Text>
      {children}
    </View>
  );
}
