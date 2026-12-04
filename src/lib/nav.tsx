import { createContext, useContext } from 'react';
import type { Situation } from '../data/techniques';

export type Route =
  | { name: 'tech'; id: string }
  | { name: 'category'; sit: Situation }
  | { name: 'path'; id: string }
  | { name: 'ideas' }
  | { name: 'rules' }
  | { name: 'ladder' }
  | { name: 'belt' }
  | { name: 'library' }
  | { name: 'history' }
  | { name: 'compose'; sessionId?: string; date?: string; minutes?: number }
  | { name: 'live' }
  | { name: 'timer' }
  | { name: 'exercicios'; group?: 'alongamento' | 'resistencia' };

export interface Nav {
  push: (r: Route) => void;
  pop: () => void;
  goTab: (t: 'treino' | 'tecnicas' | 'agenda' | 'meu') => void;
}

export const NavCtx = createContext<Nav>({ push: () => {}, pop: () => {}, goTab: () => {} });
export const useNav = () => useContext(NavCtx);
