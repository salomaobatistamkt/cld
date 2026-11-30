import type { Belt } from '../theme';

export interface Idea {
  id: string;
  title: string;
  text: string;
}
export interface IdeaGroup {
  id: string;
  title: string;
  ideas: Idea[];
}

export const IDEA_GROUPS: IdeaGroup[] = [
  {
    id: 'base',
    title: 'Princípios de base',
    ideas: [
      { id: 'pos-antes', title: 'Posição antes da finalização', text: 'Estabilize o controle antes de atacar. Finalização sem posição costuma virar raspagem do adversário.' },
      { id: 'postura', title: 'Postura primeiro', text: 'Dentro da guarda, coluna reta e quadril para frente. Quem perde a postura passa a defender.' },
      { id: 'cotovelos', title: 'Cotovelos colados', text: 'Cotovelos perto das costelas protegem contra armlocks e ajudam a fugir com o quadril.' },
      { id: 'quadril', title: 'O quadril manda', text: 'Quase toda fuga e raspagem começa com movimento de quadril, não de braço.' },
      { id: 'respirar', title: 'Respire', text: 'Expire no esforço e não prenda o ar. Rola melhor quem cansa menos.' },
      { id: 'base-larga', title: 'Base larga, peso baixo', text: 'Por cima, joelhos abertos e peso no adversário. Base estreita é convite para raspagem.' },
      { id: 'pegada', title: 'Ganhe a briga de pegadas', text: 'Quem controla as pegadas decide o ritmo. Quebre a pegada dele antes de fazer a sua.' },
    ],
  },
  {
    id: 'guarda',
    title: 'Jogo de guarda',
    ideas: [
      { id: 'angulo', title: 'Saia do centro', text: 'Atacar de frente é difícil. Gire o quadril e crie ângulo antes de raspar ou finalizar.' },
      { id: 'duas-ameacas', title: 'Duas ameaças ao mesmo tempo', text: 'Combine raspagem e finalização: ao defender uma, ele abre a outra (ex.: hip bump → kimura → guilhotina).' },
      { id: 'pes-quadril', title: 'Pés no quadril, joelhos no peito', text: 'Distância é a sua defesa. Use pés e joelhos como molas para manter o passador longe.' },
      { id: 'retencao', title: 'Retenção é treino', text: 'Reserve rounds só para não deixar passar. Guarda boa é guarda que não passa.' },
      { id: 'desequilibrio', title: 'Desequilibre antes de raspar', text: 'Raspagem funciona quando o peso dele está no lugar errado. Puxe, empurre, depois raspe.' },
      { id: 'cadeia-guarda', title: 'Monte cadeias', text: 'Escolha 3 técnicas da mesma posição que se conectam e treine as transições entre elas.' },
    ],
  },
  {
    id: 'passagem',
    title: 'Passagem e pressão',
    ideas: [
      { id: 'controle-pernas', title: 'Controle as pernas, não o tronco', text: 'Para passar, neutralize quadril e pernas. Quem segura o tronco fica preso na guarda.' },
      { id: 'pressao', title: 'Pressão constante', text: 'Peso no adversário o tempo todo. Cada espaço que você dá vira reposição de guarda.' },
      { id: 'mudar-lado', title: 'Mude de lado', text: 'Ameace um lado e passe pelo outro. A reação dele abre o caminho.' },
      { id: 'estabilize', title: 'Estabilize 3 segundos', text: 'Depois de passar, fixe a posição antes de avançar. Em competição, só pontua com controle.' },
      { id: 'cabeca', title: 'Controle a cabeça', text: 'Onde a cabeça vai, o corpo segue. Crossface e controle de cabeça impedem a fuga.' },
      { id: 'ritmo', title: 'Varie o ritmo', text: 'Alterne pressão lenta com explosões rápidas. Ritmo previsível é fácil de defender.' },
    ],
  },
  {
    id: 'defesa',
    title: 'Defesa e sobrevivência',
    ideas: [
      { id: 'mao-pescoco', title: 'Proteja o pescoço primeiro', text: 'Nas costas, mãos defendem o pescoço antes de qualquer coisa. Depois, fuja para o lado do gancho de baixo.' },
      { id: 'enquadre', title: 'Enquadre e crie espaço', text: 'Antebraços como estruturas (frames), depois quadril. Nunca empurre com os braços esticados.' },
      { id: 'cedo', title: 'Defenda cedo', text: 'A defesa mais fácil é a do primeiro passo. Quando a finalização está encaixada, já é tarde.' },
      { id: 'bata', title: 'Bata cedo, treine amanhã', text: 'Bater não é perder: é garantir mais um treino. Articulação não tem volta.' },
      { id: 'pior-posicao', title: 'Comece da pior posição', text: 'Treine rounds começando por baixo da montada ou nas costas. Fica confortável onde mais importa.' },
      { id: 'calma', title: 'Calma por baixo', text: 'Desespero gasta energia e abre espaço. Respire, enquadre e espere a janela.' },
    ],
  },
  {
    id: 'treino',
    title: 'Como treinar',
    ideas: [
      { id: 'uma-por-vez', title: 'Uma técnica por semana', text: 'Escolha um foco semanal e tente em todos os rolas, mesmo que dê errado.' },
      { id: 'drill', title: 'Drill com intenção', text: 'Repetição lenta e correta vale mais que repetição rápida e errada. Acelere só depois.' },
      { id: 'anote', title: 'Anote depois do treino', text: 'Escreva o que funcionou e o que deu errado. Memória do tatame some em dois dias.' },
      { id: 'positional', title: 'Treino posicional', text: 'Rounds começando em uma posição específica aceleram o aprendizado daquela parte do jogo.' },
      { id: 'parceiros', title: 'Varie os parceiros', text: 'Rolar com mais leves treina velocidade; com mais pesados, defesa e técnica.' },
      { id: 'descanso', title: 'Descanso também é treino', text: 'Sono e recuperação fazem a técnica fixar. Dor articular é sinal para pausar.' },
      { id: 'perguntas', title: 'Pergunte ao professor', text: 'Leve dúvidas específicas: "o que faço quando ele faz X?" rende mais que "como melhoro?".' },
    ],
  },
];

export type RuleStatus = 'proibido' | 'cinza' | 'permitido';

export interface Rule {
  id: string;
  title: string;
  /** status por faixa (adulto, kimono) */
  byBelt: Record<Belt, RuleStatus>;
  note: string;
}

const all = (s: RuleStatus): Record<Belt, RuleStatus> => ({ B: s, A: s, R: s, M: s, P: s });

/**
 * Resumo das regras IBJJF para adulto com kimono. As regras mudam:
 * confira sempre o livro de regras atual da federação antes de competir.
 */
export const RULES: Rule[] = [
  { id: 'reto-pe', title: 'Chave de pé reta', byBelt: all('permitido'), note: 'Permitida para todas as faixas adultas. Torcer para fora vira infração.' },
  { id: 'chave-punho', title: 'Chave de punho', byBelt: { B: 'proibido', A: 'permitido', R: 'permitido', M: 'permitido', P: 'permitido' }, note: 'Proibida na faixa branca.' },
  { id: 'kneebar', title: 'Chave de joelho (kneebar)', byBelt: { B: 'proibido', A: 'proibido', R: 'proibido', M: 'permitido', P: 'permitido' }, note: 'Liberada a partir da marrom.' },
  { id: 'toe-hold', title: 'Toe hold', byBelt: { B: 'proibido', A: 'proibido', R: 'proibido', M: 'permitido', P: 'permitido' }, note: 'Liberada a partir da marrom.' },
  { id: 'calf-slicer', title: 'Esmaga-panturrilha', byBelt: { B: 'proibido', A: 'proibido', R: 'proibido', M: 'permitido', P: 'permitido' }, note: 'Liberada a partir da marrom.' },
  { id: 'bicep-slicer', title: 'Esmaga-bíceps', byBelt: { B: 'proibido', A: 'proibido', R: 'proibido', M: 'permitido', P: 'permitido' }, note: 'Liberada a partir da marrom.' },
  { id: 'heel-hook', title: 'Heel hook', byBelt: all('proibido'), note: 'Proibido no kimono para todas as faixas. No sem kimono, liberado para marrom e preta adultas.' },
  { id: 'reaping', title: 'Reaping (cruzar a perna no joelho)', byBelt: { B: 'proibido', A: 'proibido', R: 'proibido', M: 'cinza', P: 'cinza' }, note: 'Desde 2021 liberado para marrom e preta em algumas divisões. Confira a divisão e o regulamento do evento.' },
  { id: 'bate-estaca', title: 'Bate-estaca (slam)', byBelt: all('proibido'), note: 'Proibido para todos. Desclassificação.' },
  { id: 'tesoura-voadora', title: 'Tesoura voadora (kani-basami)', byBelt: all('proibido'), note: 'Proibida para todas as faixas.' },
  { id: 'coluna', title: 'Chave de coluna sem estrangulamento', byBelt: all('proibido'), note: 'Torção de coluna (ex.: twister) é proibida.' },
  { id: 'cervical', title: 'Chave cervical / neck crank', byBelt: all('proibido'), note: 'Pressionar o pescoço sem ser estrangulamento é proibido. Algumas posições (ex.: can opener) ficam no limite.' },
  { id: 'gola-dedos', title: 'Dedos dentro da manga ou calça', byBelt: all('proibido'), note: 'Pegada com dedos por dentro da manga ou da barra da calça é falta.' },
  { id: 'omoplata-giro', title: 'Omoplata', byBelt: all('permitido'), note: 'Permitida para todos. Atenção à torção do ombro com o adversário preso.' },
  { id: 'triangulo-puxando', title: 'Puxar a cabeça no triângulo', byBelt: all('cinza'), note: 'A permissão varia conforme a faixa e a categoria de idade. Confira no livro de regras antes de usar em competição.' },
  { id: 'guarda-voadora', title: 'Guarda voadora com risco ao joelho', byBelt: all('cinza'), note: 'Pular na guarda é permitido, mas quedas que forçam o joelho do adversário podem ser punidas.' },
  { id: 'estrangulamento-lapela', title: 'Estrangulamento com a lapela', byBelt: all('permitido'), note: 'Permitido para todas as faixas adultas.' },
  { id: 'puxar-guarda', title: 'Puxar para a guarda', byBelt: all('permitido'), note: 'Permitido, desde que com pegada. Pular de forma perigosa (ex.: guarda voadora com risco ao joelho) pode ser punido.' },
  { id: 'fuga-area', title: 'Sair da área para fugir', byBelt: all('proibido'), note: 'Fugir da área de luta para evitar finalização ou queda gera pontos para o adversário.' },
  { id: 'amarrar', title: 'Amarrar a luta (stalling)', byBelt: all('cinza'), note: 'Falta de combatividade é punida com advertência. O árbitro decide o que é "amarrar".' },
];

export interface Path {
  id: string;
  title: string;
  subtitle: string;
  steps: string[];
}

export const PATHS: Path[] = [
  {
    id: 'primeiros-dias',
    title: 'Primeiras semanas',
    subtitle: 'O mínimo para sobreviver e se divertir',
    steps: ['postura-base', 'ukemi', 'camarao', 'technical-standup', 'guarda-fechada', 'fuga-montada-upa', 'fuga-montada-cotovelo', 'fuga-cem-quilos', 'cem-quilos', 'montada'],
  },
  {
    id: 'guardeiro',
    title: 'Guarda fechada perigosa',
    subtitle: 'Ataques encadeados por baixo',
    steps: ['guarda-fechada', 'quebra-postura', 'cruz-gola', 'armlock-guarda', 'triangulo', 'omoplata', 'raspagem-hip-bump', 'kimura-guarda', 'guilhotina'],
  },
  {
    id: 'pressao',
    title: 'Passador de pressão',
    subtitle: 'Do abrir a guarda até a montada',
    steps: ['postura-guarda', 'abrir-guarda-joelhos', 'passagem-por-baixo', 'meia-guarda-por-cima', 'passagem-meia', 'passagem-joelho', 'body-lock', 'smash-pass', 'cem-quilos', 'montada'],
  },
  {
    id: 'costas',
    title: 'Caçador de costas',
    subtitle: 'Chegar nas costas e finalizar',
    steps: ['arm-drag', 'pegada-costas-guarda', 'tartaruga-ataque', 'seat-belt', 'pegada-costas', 'body-triangle', 'mata-leao', 'gola-costas', 'arco-e-flecha'],
  },
  {
    id: 'sobrevivencia',
    title: 'Sobrevivência',
    subtitle: 'Sair das piores posições',
    steps: ['camarao', 'fuga-montada-upa', 'fuga-montada-cotovelo', 'fuga-cem-quilos', 'fuga-kesa', 'fuga-joelho-barriga', 'fuga-norte-sul', 'defesa-mata-leao', 'fuga-costas', 'defesa-armlock', 'defesa-triangulo'],
  },
];
