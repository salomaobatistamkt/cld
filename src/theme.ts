export const colors = {
  bg: '#0E0F12',
  surface: '#17191E',
  surface2: '#21242B',
  border: '#2C3038',
  text: '#F2F3F5',
  textDim: '#9AA0AB',
  textFaint: '#6B717C',
  accent: '#E8B43A',
  accentText: '#1A1400',
  danger: '#E5484D',
  warning: '#F5A524',
  success: '#30A46C',
  info: '#3E8EF7',
};

export const beltColors: Record<Belt, { bg: string; fg: string; label: string }> = {
  B: { bg: '#F4F4F4', fg: '#111', label: 'Branca' },
  A: { bg: '#2F6FE0', fg: '#fff', label: 'Azul' },
  R: { bg: '#7B3FC4', fg: '#fff', label: 'Roxa' },
  M: { bg: '#7A4A26', fg: '#fff', label: 'Marrom' },
  P: { bg: '#111111', fg: '#fff', label: 'Preta' },
};

export const BELTS: Belt[] = ['B', 'A', 'R', 'M', 'P'];

export type Belt = 'B' | 'A' | 'R' | 'M' | 'P';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };

export const type = {
  h1: { fontSize: 28, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  small: { fontSize: 13, color: colors.textDim },
  label: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.textFaint,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
  },
};
