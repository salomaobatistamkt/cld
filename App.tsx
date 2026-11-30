import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Tab, TabBar } from './src/components/TabBar';
import { NavCtx, Route } from './src/lib/nav';
import { StoreProvider, useStore } from './src/lib/store';
import { Agenda } from './src/screens/Agenda';
import { Aprender } from './src/screens/Aprender';
import { ComporScreen } from './src/screens/Compor';
import { IdeasScreen, PathScreen, RulesScreen, TechniqueScreen } from './src/screens/Learn';
import { BeltScreen, LibraryScreen, MeuJogo } from './src/screens/MeuJogo';
import { LiveScreen, TimerScreen } from './src/screens/Sessao';
import { Treinar } from './src/screens/Treinar';
import { colors } from './src/theme';

function RouteView({ r }: { r: Route }) {
  switch (r.name) {
    case 'tech':
      return <TechniqueScreen id={r.id} />;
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
    case 'compose':
      return <ComporScreen sessionId={r.sessionId} date={r.date} minutes={r.minutes} />;
    case 'live':
      return <LiveScreen />;
    case 'timer':
      return <TimerScreen />;
    default:
      return null;
  }
}

function Root() {
  const { ready } = useStore();
  const [tab, setTab] = useState<Tab>('aprender');
  const [stacks, setStacks] = useState<Record<Tab, Route[]>>({ aprender: [], jogo: [], treinar: [], agenda: [] });
  const stack = stacks[tab];

  const push = useCallback((r: Route) => setStacks((s) => ({ ...s, [tab]: [...s[tab], r] })), [tab]);
  const pop = useCallback(() => setStacks((s) => ({ ...s, [tab]: s[tab].slice(0, -1) })), [tab]);
  const nav = useMemo(() => ({ push, pop }), [push, pop]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) {
        pop();
        return true;
      }
      if (tab !== 'aprender') {
        setTab('aprender');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, pop, tab]);

  const onTab = (t: Tab) => {
    // tocar na aba atual volta ao topo
    if (t === tab) setStacks((s) => ({ ...s, [t]: [] }));
    setTab(t);
  };

  if (!ready)
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );

  const top = stack[stack.length - 1];
  return (
    <NavCtx.Provider value={nav}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {top ? (
          <RouteView key={stack.length} r={top} />
        ) : tab === 'aprender' ? (
          <Aprender />
        ) : tab === 'jogo' ? (
          <MeuJogo />
        ) : tab === 'treinar' ? (
          <Treinar />
        ) : (
          <Agenda />
        )}
        <TabBar tab={tab} onChange={onTab} />
      </View>
    </NavCtx.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
