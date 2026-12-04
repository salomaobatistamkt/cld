import { ZenKakuGothicNew_400Regular, ZenKakuGothicNew_500Medium, ZenKakuGothicNew_700Bold } from '@expo-google-fonts/zen-kaku-gothic-new';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInRight } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GlassRoot, TipHost } from './src/components/glass';
import { Logo } from './src/components/Logo';
import { LottieAnim } from './src/components/LottieAnim';
import { Tab, TabBar } from './src/components/TabBar';
import { NavCtx, Route } from './src/lib/nav';
import { StoreProvider, useStore } from './src/lib/store';
import { Agenda } from './src/screens/Agenda';
import { ComporScreen } from './src/screens/Compor';
import { ExerciciosScreen } from './src/screens/Exercicios';
import { IdeasScreen, PathScreen, RulesScreen, TechniqueScreen } from './src/screens/Learn';
import { BeltScreen, LibraryScreen, MeuTreino } from './src/screens/MeuTreino';
import { LiveScreen, TimerScreen } from './src/screens/Sessao';
import { CategoryScreen, LadderScreen, Tecnicas } from './src/screens/Tecnicas';
import { HistoryScreen, Treino } from './src/screens/Treino';
import { colors, fonts } from './src/theme';

function RouteView({ r }: { r: Route }) {
  switch (r.name) {
    case 'tech':
      return <TechniqueScreen id={r.id} />;
    case 'category':
      return <CategoryScreen sit={r.sit} />;
    case 'ladder':
      return <LadderScreen />;
    case 'path':
      return <PathScreen id={r.id} />;
    case 'ideas':
      return <IdeasScreen />;
    case 'rules':
      return <RulesScreen />;
    case 'belt':
      return <BeltScreen />;
    case 'library':
      return <LibraryScreen />;
    case 'history':
      return <HistoryScreen />;
    case 'compose':
      return <ComporScreen sessionId={r.sessionId} date={r.date} minutes={r.minutes} />;
    case 'live':
      return <LiveScreen />;
    case 'timer':
      return <TimerScreen />;
    case 'exercicios':
      return <ExerciciosScreen group={r.group} />;
    default:
      return null;
  }
}

function TabView({ tab }: { tab: Tab }) {
  switch (tab) {
    case 'treino':
      return <Treino />;
    case 'tecnicas':
      return <Tecnicas />;
    case 'agenda':
      return <Agenda />;
    case 'meu':
      return <MeuTreino />;
  }
}

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 22 }}>
      <View style={{ width: 210, height: 210, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute' }}>
          <LottieAnim name="enso" size={210} loop />
        </View>
        <Logo size={130} fast />
      </View>
      <Text style={{ fontFamily: fonts.display, fontSize: 26, color: colors.text }}>Mangekyou Jiu-Jitsu</Text>
    </View>
  );
}

function Root() {
  const { ready } = useStore();
  const [tab, setTab] = useState<Tab>('treino');
  const [stacks, setStacks] = useState<Record<Tab, Route[]>>({ treino: [], tecnicas: [], agenda: [], meu: [] });
  const stack = stacks[tab];

  const push = useCallback((r: Route) => setStacks((s) => ({ ...s, [tab]: [...s[tab], r] })), [tab]);
  const pop = useCallback(() => setStacks((s) => ({ ...s, [tab]: s[tab].slice(0, -1) })), [tab]);
  const goTab = useCallback((t: Tab) => setTab(t), []);
  const nav = useMemo(() => ({ push, pop, goTab }), [push, pop, goTab]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) {
        pop();
        return true;
      }
      if (tab !== 'treino') {
        setTab('treino');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, pop, tab]);

  const onTab = (t: Tab) => {
    if (t === tab) setStacks((s) => ({ ...s, [t]: [] }));
    setTab(t);
  };

  if (!ready) return <Splash />;

  const top = stack[stack.length - 1];
  return (
    <NavCtx.Provider value={nav}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <GlassRoot>
        {top ? (
          <Animated.View key={`${tab}-${stack.length}`} entering={FadeInRight.duration(360).easing(Easing.bezier(0.22, 1, 0.36, 1))} style={{ flex: 1 }}>
            <RouteView r={top} />
          </Animated.View>
        ) : (
          <Animated.View key={tab} entering={FadeIn.duration(300).easing(Easing.out(Easing.quad))} style={{ flex: 1 }}>
            <TabView tab={tab} />
          </Animated.View>
        )}
        </GlassRoot>
        <TabBar tab={tab} onChange={onTab} />
      </View>
    </NavCtx.Provider>
  );
}

export default function App() {
  const [loaded] = useFonts({
    ZenKakuGothicNew_400Regular,
    ZenKakuGothicNew_500Medium,
    ZenKakuGothicNew_700Bold,
  });
  if (!loaded)
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 6, borderColor: colors.shu }} />
      </View>
    );
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <TipHost>
          <Root />
        </TipHost>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

