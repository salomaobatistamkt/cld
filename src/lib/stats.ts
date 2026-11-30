import { addDays, fromKey, startOfWeek, toKey } from './dates';
import type { Attempt, Session, Slot, TechProgress } from './types';

export function sessionsInMonth(sessions: Session[], year: number, month: number): Session[] {
  return sessions
    .filter((s) => {
      const d = fromKey(s.date);
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function totalMinutes(sessions: Session[]): number {
  return sessions.reduce((acc, s) => acc + s.durationMin, 0);
}

/** Minutos de treino em cada uma das últimas `n` semanas (mais antiga primeiro). */
export function weeklyMinutes(sessions: Session[], today: Date, n = 12): { week: string; minutes: number }[] {
  const thisWeek = startOfWeek(today);
  const out: { week: string; minutes: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = addDays(thisWeek, -7 * i);
    const end = addDays(start, 7);
    const sKey = toKey(start);
    const eKey = toKey(end);
    const minutes = totalMinutes(sessions.filter((s) => s.date >= sKey && s.date < eKey));
    out.push({ week: sKey, minutes });
  }
  return out;
}

/** Semanas seguidas (até a atual) com pelo menos um treino. A semana atual sem treino não quebra a sequência. */
export function weekStreak(sessions: Session[], today: Date): number {
  const weeks = new Set(sessions.map((s) => toKey(startOfWeek(fromKey(s.date)))));
  let cur = startOfWeek(today);
  let streak = 0;
  if (!weeks.has(toKey(cur))) cur = addDays(cur, -7);
  while (weeks.has(toKey(cur))) {
    streak++;
    cur = addDays(cur, -7);
  }
  return streak;
}

/** Dias (YYYY-MM-DD) da semana atual com treino. */
export function trainedDaysThisWeek(sessions: Session[], today: Date): Set<string> {
  const start = toKey(startOfWeek(today));
  const end = toKey(addDays(startOfWeek(today), 7));
  return new Set(sessions.filter((s) => s.date >= start && s.date < end).map((s) => s.date));
}

export function progressLevel(p?: TechProgress): number {
  if (!p) return 0;
  return (p.studied ? 1 : 0) + (p.drilled ? 1 : 0) + (p.tried ? 1 : 0);
}

/** Soma tentativas e acertos por técnica em todas as sessões. */
export function attemptTotals(sessions: Session[]): Record<string, { tried: number; hit: number }> {
  const out: Record<string, { tried: number; hit: number }> = {};
  for (const s of sessions) {
    for (const a of s.attempts) {
      const cur = (out[a.techId] ??= { tried: 0, hit: 0 });
      cur.tried += a.tried;
      cur.hit += a.hit;
    }
  }
  return out;
}

export function normalizeAttempt(a: Attempt): Attempt {
  const tried = Math.max(0, Math.floor(a.tried));
  const hit = Math.min(tried, Math.max(0, Math.floor(a.hit)));
  return { ...a, tried, hit };
}

/** Próximo treino fixo a partir de `now`. */
export function nextSlot(schedule: Slot[], now: Date): { slot: Slot; date: Date } | null {
  let best: { slot: Slot; date: Date } | null = null;
  for (const slot of schedule) {
    const [h, m] = slot.time.split(':').map(Number);
    for (let i = 0; i < 8; i++) {
      const d = addDays(now, i);
      if (d.getDay() !== slot.weekday) continue;
      d.setHours(h, m, 0, 0);
      if (d.getTime() <= now.getTime()) continue;
      if (!best || d < best.date) best = { slot, date: d };
      break;
    }
  }
  return best;
}

/** Horário (dia da semana, hora, minuto) do lembrete, voltando `reminderMin` antes do treino. */
export function reminderTime(slot: Slot): { weekday: number; hour: number; minute: number } {
  const [h, m] = slot.time.split(':').map(Number);
  let total = slot.weekday * 1440 + h * 60 + m - slot.reminderMin;
  total = ((total % 10080) + 10080) % 10080;
  return { weekday: Math.floor(total / 1440), hour: Math.floor((total % 1440) / 60), minute: total % 60 };
}

export function slotsOnWeekday(schedule: Slot[], weekday: number): Slot[] {
  return schedule.filter((s) => s.weekday === weekday).sort((a, b) => a.time.localeCompare(b.time));
}

export function isValidTime(t: string): boolean {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return false;
  return Number(m[1]) < 24 && Number(m[2]) < 60;
}
