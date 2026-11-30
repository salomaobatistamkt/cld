/**
 * Animações 3D das técnicas (figuras de tinta). Cada técnica tem o modo
 * "aplicar" e o modo "defender", cada um com quadros-chave.
 * Convenções (graus): figura olha para +Z, cabeça para +Y.
 *  - hip/ombro X negativo = levar a perna/braço para frente; joelho/cotovelo: joelho +, cotovelo -
 *  - ombro Z: esquerdo + abre para o lado, direito - abre
 *  - spine/chest X + = inclinar para frente
 *  - rot do quadril (ordem YXZ): deitado de costas = [-90, 0, 0] (cabeça para -Z)
 */
export type V3 = [number, number, number];
export interface Pose {
  pos?: V3;
  rot?: V3;
  spine?: V3;
  chest?: V3;
  neck?: V3;
  head?: V3;
  shL?: V3;
  elL?: V3;
  shR?: V3;
  elR?: V3;
  hipL?: V3;
  knL?: V3;
  hipR?: V3;
  knR?: V3;
  ftL?: V3;
  ftR?: V3;
}
export interface Frame {
  label: string;
  a: Pose;
  b: Pose;
  hold?: number;
  move?: number;
}
export interface Anim {
  frames: Frame[];
  az?: number;
  el?: number;
  dist?: number;
  target?: V3;
}
export interface TechAnim {
  /** quem aplica: a = preto, b = vermelho */
  aplicar: Anim;
  defender: Anim;
  defesaTitulo: string;
}

export const STAND: Pose = { pos: [0, 0.95, 0], shL: [0, 0, 8], shR: [0, 0, -8], elL: [-10, 0, 0], elR: [-10, 0, 0] };

// ---------- poses-base ----------
/** Ajoelhado na guarda, olhando para -Z (na direção da cabeça de quem está por baixo). */
const KNEEL: Pose = { pos: [0, 0.54, 0.62], rot: [0, 180, 0], hipL: [-8, 0, 10], hipR: [-8, 0, -10], knL: [95, 0, 0], knR: [95, 0, 0], ftL: [-60, 0, 0], ftR: [-60, 0, 0], spine: [8, 0, 0] };
/** De costas no chão, pernas na direção +Z. */
const BACK: Pose = { pos: [0, 0.14, 0.25], rot: [-90, 0, 0] };

export const ANIMS: Record<string, TechAnim> = {
  'armlock-guarda': {
    defesaTitulo: 'Empilhar e puxar o braço',
    aplicar: {
      az: 70,
      el: 20,
      target: [0, 0.35, 0.3],
      frames: [
        {
          label: 'Guarda fechada: segure o braço dele',
          a: { ...BACK, hipL: [-55, 0, 32], hipR: [-55, 0, -32], knL: [105, 0, 0], knR: [105, 0, 0], shL: [-60, 0, 20], elL: [-60, 0, 0], shR: [-75, 0, -5], elR: [-40, 0, 0] },
          b: { ...KNEEL, shL: [-55, 0, 12], elL: [-25, 0, 0], shR: [-60, 0, -12], elR: [-20, 0, 0] },
        },
      ],
    },
    defender: { frames: [] },
  },
};
