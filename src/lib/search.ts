import type { Belt } from '../theme';
import type { Situation, Technique } from '../data/techniques';

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9/]+/g, ' ')
    .trim();
}

export interface Filters {
  query?: string;
  belts?: Belt[];
  situations?: Situation[];
}

/** Pontua a relevância: nome > sinônimo > inglês. 0 = não bate. */
export function score(t: Technique, query: string): number {
  const q = normalize(query);
  if (!q) return 1;
  const words = q.split(' ');
  const fields: [string, number][] = [
    [normalize(t.name), 3],
    ...t.synonyms.map((s) => [normalize(s), 2] as [string, number]),
    [normalize(t.nameEn), 2],
  ];
  let best = 0;
  for (const [f, w] of fields) {
    if (words.every((word) => f.includes(word))) {
      const bonus = f.startsWith(q) ? 1 : 0;
      best = Math.max(best, w + bonus);
    }
  }
  return best;
}

export function searchTechniques(list: Technique[], f: Filters): Technique[] {
  const q = f.query ?? '';
  return list
    .filter((t) => !f.belts?.length || f.belts.includes(t.belt))
    .filter((t) => !f.situations?.length || f.situations.includes(t.situation))
    .map((t) => ({ t, s: score(t, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.t.order - b.t.order)
    .map((x) => x.t);
}
