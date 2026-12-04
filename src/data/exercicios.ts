import type { VideoRef } from './videos';
import { EXERCISE_VIDEOS } from './exercicios-videos';

export type ExGroup = 'alongamento' | 'resistencia';

export interface Exercise {
  id: string;
  group: ExGroup;
  name: string;
  /** dose sugerida (séries, tempo) */
  dose: string;
  /** para que serve e como fazer — aparece no "?" */
  info: string;
  icon: string;
  video?: VideoRef;
}

export const EX_GROUPS: Record<ExGroup, { title: string; icon: string; info: string }> = {
  alongamento: {
    title: 'Alongamento e mobilidade',
    icon: 'body',
    info: 'Quadril, coluna, ombros, pescoço e mãos: as articulações que o jiu-jitsu mais exige. Faça depois do treino ou em dias de descanso, sem forçar até doer.',
  },
  resistencia: {
    title: 'Resistência',
    icon: 'flame',
    info: 'Condicionamento para aguentar os rounds: cardio intervalado, força de pegada e core. Faça 2 a 3 vezes por semana, em dias diferentes dos treinos mais puxados.',
  },
};

const RAW: Omit<Exercise, 'video'>[] = [
  // Alongamento e mobilidade
  { id: '90-90', group: 'alongamento', name: 'Quadril 90/90', dose: '2 × 45s cada lado', icon: 'git-merge', info: 'Rotação interna e externa do quadril. Ajuda a guarda, a retenção e a proteger o joelho.' },
  { id: 'borboleta', group: 'alongamento', name: 'Borboleta', dose: '2 × 45s', icon: 'flower', info: 'Sola dos pés juntas, joelhos para fora. Solta a virilha para guarda borboleta e aberta.' },
  { id: 'pombo', group: 'alongamento', name: 'Pombo', dose: '2 × 45s cada lado', icon: 'leaf', info: 'Glúteo e rotadores do quadril. Ajuda no triângulo e na guarda alta.' },
  { id: 'posterior', group: 'alongamento', name: 'Posterior de coxa', dose: '2 × 45s', icon: 'walk', info: 'Parte de trás da coxa. Mais alcance para armlock, omoplata e guarda aranha.' },
  { id: 'flexor-quadril', group: 'alongamento', name: 'Flexor do quadril', dose: '2 × 45s cada lado', icon: 'trending-up', info: 'Frente do quadril, que encurta com a guarda fechada e ficar sentado. Alivia a lombar.' },
  { id: 'sapo', group: 'alongamento', name: 'Sapo (adutores)', dose: '2 × 45s', icon: 'resize', info: 'Abertura dos adutores apoiado nos antebraços. Ajuda na base e na guarda.' },
  { id: 'toracica', group: 'alongamento', name: 'Rotação torácica', dose: '10 cada lado', icon: 'sync', info: 'Mobilidade do meio das costas. Facilita pontes, fugas de quadril e giros.' },
  { id: 'ombros', group: 'alongamento', name: 'Mobilidade de ombros', dose: '2 × 10', icon: 'barbell', info: 'Ombros soltos e fortes previnem lesões em kimura, americana e omoplata.' },
  { id: 'pescoco', group: 'alongamento', name: 'Pescoço', dose: '10 cada direção', icon: 'person', info: 'Movimentos lentos e controlados. O pescoço sofre na guarda e nos estrangulamentos.' },
  { id: 'punhos', group: 'alongamento', name: 'Punhos e dedos', dose: '1 min', icon: 'hand-left', info: 'Alivia os dedos e antebraços depois de muito tempo segurando o kimono.' },
  { id: 'gato-camelo', group: 'alongamento', name: 'Gato e camelo', dose: '10 repetições', icon: 'repeat', info: 'Mobilidade da coluna inteira. Bom aquecimento e alívio para a lombar.' },
  { id: 'rotina-pos-treino', group: 'alongamento', name: 'Rotina pós-treino', dose: '10 min', icon: 'timer', info: 'Sequência completa para fazer logo depois do treino, com o corpo quente.' },
  // Resistência
  { id: 'burpee', group: 'resistencia', name: 'Burpee', dose: '5 × 10', icon: 'flash', info: 'Explosão e cardio. Simula levantar e voltar para o chão várias vezes.' },
  { id: 'sprawl-drill', group: 'resistencia', name: 'Sprawl', dose: '5 × 30s', icon: 'arrow-down-circle', info: 'Defesa de queda repetida em ritmo forte. Condiciona quadril e pernas.' },
  { id: 'corda', group: 'resistencia', name: 'Pular corda', dose: '5 × 2 min', icon: 'infinite', info: 'Cardio e leveza nas pernas. Descanse 30s entre as séries.' },
  { id: 'tiros', group: 'resistencia', name: 'Tiros de corrida', dose: '8 × 30s forte', icon: 'speedometer', info: 'Intervalos curtos e fortes, como os momentos explosivos de uma luta.' },
  { id: 'kettlebell', group: 'resistencia', name: 'Kettlebell swing', dose: '4 × 15', icon: 'fitness', info: 'Quadril potente, posterior forte e cardio. Força de quadril para raspar e passar.' },
  { id: 'agachamento-salto', group: 'resistencia', name: 'Agachamento com salto', dose: '4 × 12', icon: 'arrow-up-circle', info: 'Potência de pernas para quedas e para levantar da guarda.' },
  { id: 'prancha', group: 'resistencia', name: 'Prancha', dose: '3 × 45s', icon: 'remove', info: 'Core firme protege a coluna e dá estabilidade por cima.' },
  { id: 'barra-kimono', group: 'resistencia', name: 'Barra com kimono', dose: '4 × máx.', icon: 'reorder-two', info: 'Pegada e costas. Pendure o kimono na barra e puxe segurando a gola.' },
  { id: 'solo-drills', group: 'resistencia', name: 'Drills solo', dose: '5 × 1 min', icon: 'body', info: 'Camarão, ponte, levantada técnica e sprawl em sequência: cardio com movimentos do jiu-jitsu.' },
  { id: 'bear-crawl', group: 'resistencia', name: 'Andar de urso', dose: '4 × 20 m', icon: 'paw', info: 'Ombros, core e coordenação. Ótimo para a base por cima.' },
  { id: 'circuito-bjj', group: 'resistencia', name: 'Circuito para jiu-jitsu', dose: '3 voltas', icon: 'refresh-circle', info: 'Circuito completo de condicionamento pensado para lutadores.' },
  { id: 'shadow-grappling', group: 'resistencia', name: 'Sombra (shadow grappling)', dose: '3 × 3 min', icon: 'contrast', info: 'Movimentar-se sozinho simulando a luta, em rounds. Cardio e técnica juntos.' },
];

export const EXERCISES: Exercise[] = RAW.map((e) => ({ ...e, video: EXERCISE_VIDEOS[e.id] }));
