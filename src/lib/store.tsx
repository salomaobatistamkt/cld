import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, INITIAL_STATE, TechProgress } from './types';

const KEY = 'tatame:v1';

interface Store {
  state: AppState;
  ready: boolean;
  update: (fn: (s: AppState) => AppState) => void;
  setProgress: (id: string, patch: Partial<TechProgress>) => void;
}

const Ctx = createContext<Store | null>(null);

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...INITIAL_STATE, ...(JSON.parse(raw) as Partial<AppState>) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 250);
  }, [state, ready]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState(fn), []);
  const setProgress = useCallback(
    (id: string, patch: Partial<TechProgress>) =>
      setState((s) => ({ ...s, progress: { ...s.progress, [id]: { ...s.progress[id], ...patch } } })),
    [],
  );

  return <Ctx.Provider value={{ state, ready, update, setProgress }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fora do StoreProvider');
  return s;
}
