/**
 * Tema inspirado na estética japonesa: tinta sumi (preto quente),
 * vermelho shu dos portões torii e carimbos hanko, papel washi e dourado kin.
 */
export const colors = {
  bg: '#0B0A08',
  bgDeep: '#070605',
  surface: '#15130F',
  surface2: '#1E1B16',
  surface3: '#27231C',
  border: '#2C2720',
  borderStrong: '#3B342A',
  text: '#EFE7D6',
  textDim: '#B0A590',
  textFaint: '#71685A',
  shu: '#D2452F',
  shuDeep: '#8E2A1C',
  shuSoft: 'rgba(210,69,47,0.14)',
  kin: '#C9A45C',
  kinSoft: 'rgba(201,164,92,0.14)',
  ai: '#4A5C86',
  matcha: '#8BA870',
  danger: '#E0533F',
  warning: '#D9A441',
  success: '#8BA870',
  info: '#6F87B8',
  onShu: '#FFF4E6',
  // compatibilidade
  accent: '#D2452F',
  accentText: '#FFF4E6',
};

export const fonts = {
  // Uma família só em todo o app (Zen Kaku Gothic New), títulos em negrito
  display: 'ZenKakuGothicNew_700Bold',
  displayHeavy: 'ZenKakuGothicNew_700Bold',
  displayRegular: 'ZenKakuGothicNew_500Medium',
  body: 'ZenKakuGothicNew_400Regular',
  bodyMedium: 'ZenKakuGothicNew_500Medium',
  bodyBold: 'ZenKakuGothicNew_700Bold',
};

export type Belt = 'B' | 'A' | 'R' | 'M' | 'P';

export const beltColors: Record<Belt, { bg: string; fg: string; label: string }> = {
  B: { bg: '#ECE6DA', fg: '#111', label: 'Branca' },
  A: { bg: '#2C5DB8', fg: '#fff', label: 'Azul' },
  R: { bg: '#6B3AA8', fg: '#fff', label: 'Roxa' },
  M: { bg: '#6E4524', fg: '#fff', label: 'Marrom' },
  P: { bg: '#121110', fg: '#fff', label: 'Preta' },
};

/** Curva de animação padrão: saída suave, sem quique. */
export const motion = { fast: 180, base: 320, slow: 520 };

export const BELTS: Belt[] = ['B', 'A', 'R', 'M', 'P'];

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 6, md: 12, lg: 18, pill: 999 };

export const type = {
  hero: { fontFamily: fonts.displayHeavy, fontSize: 32, color: colors.text, letterSpacing: -0.4, lineHeight: 40 },
  h1: { fontFamily: fonts.display, fontSize: 27, color: colors.text, letterSpacing: -0.3, lineHeight: 34 },
  h2: { fontFamily: fonts.display, fontSize: 20, color: colors.text, letterSpacing: -0.2, lineHeight: 26 },
  h3: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.text, lineHeight: 22 },
  bodyBold: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.textDim, lineHeight: 18 },
  label: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textFaint, letterSpacing: 2, textTransform: 'uppercase' as const },
  number: { fontFamily: fonts.displayHeavy, color: colors.text, fontVariant: ['tabular-nums' as const] },
};
