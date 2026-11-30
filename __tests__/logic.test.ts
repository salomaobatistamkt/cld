import { describe, expect, test } from '@jest/globals';
import { IDEA_GROUPS, PATHS, RULES } from '../src/data/content';
import { TECHNIQUES, TECH_BY_ID, arrivesFrom, leadsTo } from '../src/data/techniques';
import { addDays, formatClock, formatMinutes, fromKey, monthGrid, startOfWeek, toKey } from '../src/lib/dates';
import { normalize, searchTechniques } from '../src/lib/search';
import {
  attemptTotals,
  isValidTime,
  nextSlot,
  normalizeAttempt,
  progressLevel,
  reminderTime,
  sessionsInMonth,
  totalMinutes,
  weekStreak,
  weeklyMinutes,
} from '../src/lib/stats';
import { PREP_SEC, timerAt, totalDuration } from '../src/lib/timer';
import type { Session, Slot } from '../src/lib/types';

const ses = (date: string, durationMin = 60, attempts: Session['attempts'] = []): Session => ({
  id: date + Math.random(),
  type: 'aula',
  title: '',
  date,
  durationMin,
  effort: 3,
  notes: '',
  attempts,
});

describe('catálogo de técnicas', () => {
  test('tem mais de 140 técnicas com ids únicos', () => {
    expect(TECHNIQUES.length).toBeGreaterThanOrEqual(140);
    expect(new Set(TECHNIQUES.map((t) => t.id)).size).toBe(TECHNIQUES.length);
  });
  test('toda ligação "leva a" aponta para uma técnica existente', () => {
    for (const t of TECHNIQUES) for (const l of t.leadsTo) expect(TECH_BY_ID[l]).toBeDefined();
  });
  test('a escada vem ordenada por faixa', () => {
    const order = 'BARMP';
    for (let i = 1; i < TECHNIQUES.length; i++)
      expect(order.indexOf(TECHNIQUES[i].belt)).toBeGreaterThanOrEqual(order.indexOf(TECHNIQUES[i - 1].belt));
  });
  test('teia: chega de é o inverso de leva a', () => {
    expect(leadsTo('guarda-fechada').map((t) => t.id)).toContain('triangulo');
    expect(arrivesFrom('triangulo').map((t) => t.id)).toContain('guarda-fechada');
  });
  test('caminhos só usam técnicas existentes', () => {
    for (const p of PATHS) for (const s of p.steps) expect(TECH_BY_ID[s]).toBeDefined();
    expect(PATHS).toHaveLength(5);
  });
  test('conteúdo: 32 ideias em 5 grupos e 20 regras', () => {
    expect(IDEA_GROUPS).toHaveLength(5);
    expect(IDEA_GROUPS.reduce((a, g) => a + g.ideas.length, 0)).toBe(32);
    expect(RULES).toHaveLength(20);
  });
});

describe('busca', () => {
  test('ignora acentos e maiúsculas', () => {
    expect(normalize('Triângulo')).toBe('triangulo');
  });
  test('encontra por nome, inglês e japonês', () => {
    expect(searchTechniques(TECHNIQUES, { query: 'triangulo' })[0].id).toBe('triangulo');
    expect(searchTechniques(TECHNIQUES, { query: 'rear naked' })[0].id).toBe('mata-leao');
    expect(searchTechniques(TECHNIQUES, { query: 'juji-gatame' }).map((t) => t.id)).toContain('armlock-guarda');
  });
  test('filtra por faixa e situação', () => {
    const r = searchTechniques(TECHNIQUES, { belts: ['B'], situations: ['CO'] });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((t) => t.belt === 'B' && t.situation === 'CO')).toBe(true);
  });
  test('sem resultado para texto aleatório', () => {
    expect(searchTechniques(TECHNIQUES, { query: 'xyzwq' })).toHaveLength(0);
  });
});

describe('datas', () => {
  test('toKey/fromKey ida e volta', () => {
    expect(toKey(fromKey('2026-02-28'))).toBe('2026-02-28');
    expect(toKey(addDays(fromKey('2026-02-28'), 1))).toBe('2026-03-01');
  });
  test('semana começa na segunda', () => {
    expect(toKey(startOfWeek(fromKey('2026-11-30')))).toBe('2026-11-30'); // segunda
    expect(toKey(startOfWeek(fromKey('2026-12-06')))).toBe('2026-11-30'); // domingo
  });
  test('grade do mês cobre todos os dias', () => {
    const days = monthGrid(2026, 1).flat().filter(Boolean);
    expect(days).toHaveLength(28);
  });
  test('formatação', () => {
    expect(formatMinutes(90)).toBe('1h 30min');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatClock(65)).toBe('01:05');
  });
});

describe('estatísticas de treino', () => {
  const today = fromKey('2026-11-30');
  test('sessões e minutos do mês', () => {
    const s = [ses('2026-11-02', 90), ses('2026-11-20', 60), ses('2026-10-31', 60)];
    const m = sessionsInMonth(s, 2026, 10);
    expect(m).toHaveLength(2);
    expect(totalMinutes(m)).toBe(150);
  });
  test('sequência de semanas', () => {
    const s = [ses('2026-11-24'), ses('2026-11-17'), ses('2026-11-03')];
    // semana atual (30/11) ainda sem treino não quebra a sequência
    expect(weekStreak(s, today)).toBe(2);
    expect(weekStreak([...s, ses('2026-11-30')], today)).toBe(3);
    expect(weekStreak([], today)).toBe(0);
  });
  test('gráfico de 12 semanas', () => {
    const w = weeklyMinutes([ses('2026-11-30', 90), ses('2026-11-24', 30)], today);
    expect(w).toHaveLength(12);
    expect(w[11].minutes).toBe(90);
    expect(w[10].minutes).toBe(30);
  });
  test('tentativas e acertos', () => {
    const s = [ses('2026-11-01', 60, [{ techId: 'triangulo', tried: 3, hit: 1 }]), ses('2026-11-02', 60, [{ techId: 'triangulo', tried: 2, hit: 2 }])];
    expect(attemptTotals(s).triangulo).toEqual({ tried: 5, hit: 3 });
    expect(normalizeAttempt({ techId: 'x', tried: 2, hit: 5 }).hit).toBe(2);
  });
  test('nível de progresso', () => {
    expect(progressLevel(undefined)).toBe(0);
    expect(progressLevel({ studied: true, tried: true })).toBe(2);
  });
});

describe('agenda', () => {
  const slot = (weekday: number, time: string, reminderMin = 60): Slot => ({ id: time + weekday, weekday, time, label: 'Aula', durationMin: 90, reminder: true, reminderMin });
  test('próximo treino', () => {
    const now = new Date(2026, 10, 30, 20, 0); // segunda 20h
    const n = nextSlot([slot(1, '19:00'), slot(3, '19:00')], now);
    expect(n?.slot.weekday).toBe(3);
    expect(toKey(n!.date)).toBe('2026-12-02');
    const n2 = nextSlot([slot(1, '21:00')], now);
    expect(toKey(n2!.date)).toBe('2026-11-30');
    expect(nextSlot([], now)).toBeNull();
  });
  test('lembrete volta para o dia anterior quando precisa', () => {
    expect(reminderTime(slot(1, '07:00', 60))).toEqual({ weekday: 1, hour: 6, minute: 0 });
    expect(reminderTime(slot(1, '00:30', 60))).toEqual({ weekday: 0, hour: 23, minute: 30 });
    expect(reminderTime(slot(0, '00:10', 30))).toEqual({ weekday: 6, hour: 23, minute: 40 });
  });
  test('validação de horário', () => {
    expect(isValidTime('19:30')).toBe(true);
    expect(isValidTime('7:05')).toBe(true);
    expect(isValidTime('25:00')).toBe(false);
    expect(isValidTime('19h')).toBe(false);
  });
});

describe('timer de rounds', () => {
  const cfg = { roundSec: 300, restSec: 60, rounds: 3 };
  test('fases em sequência', () => {
    expect(timerAt(cfg, 0).phase).toBe('preparar');
    expect(timerAt(cfg, PREP_SEC).phase).toBe('luta');
    expect(timerAt(cfg, PREP_SEC + 299)).toMatchObject({ phase: 'luta', round: 1, remaining: 1 });
    expect(timerAt(cfg, PREP_SEC + 300)).toMatchObject({ phase: 'descanso', round: 1 });
    expect(timerAt(cfg, PREP_SEC + 360)).toMatchObject({ phase: 'luta', round: 2 });
    expect(timerAt(cfg, totalDuration(cfg)).phase).toBe('fim');
  });
  test('sem descanso depois do último round', () => {
    expect(totalDuration(cfg)).toBe(PREP_SEC + 900 + 120);
    expect(timerAt(cfg, PREP_SEC + 300 * 3 + 120 - 1)).toMatchObject({ phase: 'luta', round: 3 });
  });
  test('descanso zero pula direto para o próximo round', () => {
    expect(timerAt({ ...cfg, restSec: 0 }, PREP_SEC + 300)).toMatchObject({ phase: 'luta', round: 2 });
  });
});
