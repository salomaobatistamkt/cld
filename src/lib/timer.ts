import type { TimerSettings } from './types';

export type Phase = 'preparar' | 'luta' | 'descanso' | 'fim';

export const PREP_SEC = 10;

export interface TimerState {
  phase: Phase;
  round: number;
  remaining: number;
  /** segundos até o fim da fase atual, contando do início */
  phaseLength: number;
}

/** Calcula em que fase o timer está depois de `elapsed` segundos. */
export function timerAt(s: TimerSettings, elapsed: number): TimerState {
  let t = elapsed;
  if (t < PREP_SEC) return { phase: 'preparar', round: 1, remaining: PREP_SEC - t, phaseLength: PREP_SEC };
  t -= PREP_SEC;
  for (let r = 1; r <= s.rounds; r++) {
    if (t < s.roundSec) return { phase: 'luta', round: r, remaining: s.roundSec - t, phaseLength: s.roundSec };
    t -= s.roundSec;
    if (r === s.rounds) break;
    if (s.restSec > 0) {
      if (t < s.restSec) return { phase: 'descanso', round: r, remaining: s.restSec - t, phaseLength: s.restSec };
      t -= s.restSec;
    }
  }
  return { phase: 'fim', round: s.rounds, remaining: 0, phaseLength: 0 };
}

export function totalDuration(s: TimerSettings): number {
  return PREP_SEC + s.rounds * s.roundSec + Math.max(0, s.rounds - 1) * s.restSec;
}
