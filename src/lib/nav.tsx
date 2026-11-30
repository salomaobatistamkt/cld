import { createContext, useContext } from 'react';

export type Route =
  | { name: 'tech'; id: string }
  | { name: 'path'; id: string }
  | { name: 'ideas' }
  | { name: 'rules' }
  | { name: 'belt' }
  | { name: 'library' }
  | { name: 'compose'; sessionId?: string; date?: string; minutes?: number }
  | { name: 'live' }
  | { name: 'timer' }
  | { name: 'focus'; week: string };

export interface Nav {
  push: (r: Route) => void;
  pop: () => void;
}

export const NavCtx = createContext<Nav>({ push: () => {}, pop: () => {} });
export const useNav = () => useContext(NavCtx);
