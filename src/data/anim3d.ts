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
export interface IKTarget {
  t: V3;
  pole?: V3;
}
export interface Pose {
  ik?: Partial<Record<'handL' | 'handR' | 'footL' | 'footR', IKTarget>>;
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

// Cada técnica: arquivos JSON em src/data/anim3d/<id>.aplicar.json e <id>.defender.json
import armlockAplicar from './anim3d/armlock-guarda.aplicar.json';
import armlockDefender from './anim3d/armlock-guarda.defender.json';

export const ANIMS: Record<string, TechAnim> = {
  'armlock-guarda': {
    defesaTitulo: 'Empilhar e tirar o braço',
    aplicar: armlockAplicar as Anim,
    defender: armlockDefender as Anim,
  },
};
