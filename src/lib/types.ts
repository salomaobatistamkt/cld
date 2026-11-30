import type { Belt } from '../theme';

export interface TechProgress {
  studied?: boolean;
  drilled?: boolean;
  tried?: boolean;
  inGame?: boolean;
  notes?: string;
}

export type SessionType = 'aula' | 'openmat' | 'drill' | 'competicao' | 'particular' | 'outro';

export const SESSION_TYPES: Record<SessionType, string> = {
  aula: 'Aula',
  openmat: 'Open mat',
  drill: 'Drill',
  competicao: 'Competição',
  particular: 'Particular',
  outro: 'Outro',
};

export interface Attempt {
  techId: string;
  tried: number;
  hit: number;
}

export interface Session {
  id: string;
  type: SessionType;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  durationMin: number;
  /** 1 a 5 */
  effort: number;
  notes: string;
  attempts: Attempt[];
}

export interface Slot {
  id: string;
  /** 0 = domingo */
  weekday: number;
  /** HH:MM */
  time: string;
  label: string;
  durationMin: number;
  reminder: boolean;
  reminderMin: number;
}

export interface Video {
  id: string;
  title: string;
  url: string;
}
export interface Folder {
  id: string;
  name: string;
  videos: Video[];
}

export interface TimerSettings {
  roundSec: number;
  restSec: number;
  rounds: number;
}

export interface AppState {
  profile: { belt: Belt; degrees: number };
  progress: Record<string, TechProgress>;
  sessions: Session[];
  schedule: Slot[];
  /** semana (segunda YYYY-MM-DD) → ids de técnicas */
  focus: Record<string, string[]>;
  folders: Folder[];
  timer: TimerSettings;
}

export const INITIAL_STATE: AppState = {
  profile: { belt: 'B', degrees: 0 },
  progress: {},
  sessions: [],
  schedule: [],
  focus: {},
  folders: [{ id: 'favoritos', name: 'Favoritos', videos: [] }],
  timer: { roundSec: 300, restSec: 60, rounds: 5 },
};
