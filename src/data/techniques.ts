import type { Belt } from '../theme';

export type Situation = 'EP' | 'GF' | 'GA' | 'MG' | 'PA' | 'CQ' | 'JB' | 'MO' | 'CO' | 'PN' | 'DE';
export type Kind =
  | 'fundamento'
  | 'queda'
  | 'controle'
  | 'raspagem'
  | 'passagem'
  | 'finalizacao'
  | 'transicao'
  | 'fuga'
  | 'defesa';

export interface Technique {
  id: string;
  name: string;
  nameEn: string;
  synonyms: string[];
  belt: Belt;
  situation: Situation;
  kind: Kind;
  leadsTo: string[];
  /** posição na escada (ordem sugerida de estudo) */
  order: number;
}

export const SITUATIONS: Record<Situation, string> = {
  EP: 'Em pé',
  GF: 'Guarda fechada',
  GA: 'Guarda aberta',
  MG: 'Meia-guarda',
  PA: 'Passagem',
  CQ: 'Cem quilos',
  JB: 'Joelho na barriga',
  MO: 'Montada',
  CO: 'Costas',
  PN: 'Pernas',
  DE: 'Fugas e defesas',
};

/** Ícone e descrição curta de cada posição, para os blocos de categoria. */
export const SITUATION_META: Record<Situation, { icon: string; hint: string }> = {
  EP: { icon: 'body', hint: 'Quedas e pegadas' },
  GF: { icon: 'lock-closed', hint: 'Por baixo, pernas fechadas' },
  GA: { icon: 'git-branch', hint: 'Ganchos, pés e pegadas' },
  MG: { icon: 'contrast', hint: 'Uma perna presa' },
  PA: { icon: 'arrow-redo', hint: 'Passar a guarda' },
  CQ: { icon: 'swap-horizontal', hint: 'Por cima, de lado' },
  JB: { icon: 'trending-down', hint: 'Joelho sobre o tronco' },
  MO: { icon: 'triangle', hint: 'Sentado sobre o tronco' },
  CO: { icon: 'person', hint: 'Ganchos e pegadas' },
  PN: { icon: 'footsteps', hint: 'Chaves de pé e joelho' },
  DE: { icon: 'shield', hint: 'Sair das piores posições' },
};

export const KIND_ICON: Record<Kind, string> = {
  fundamento: 'school',
  queda: 'arrow-down-circle',
  controle: 'lock-closed',
  raspagem: 'sync',
  passagem: 'arrow-redo',
  finalizacao: 'flash',
  transicao: 'shuffle',
  fuga: 'exit',
  defesa: 'shield-checkmark',
};

export const KINDS: Record<Kind, string> = {
  fundamento: 'Fundamento',
  queda: 'Queda',
  controle: 'Controle',
  raspagem: 'Raspagem',
  passagem: 'Passagem',
  finalizacao: 'Finalização',
  transicao: 'Transição',
  fuga: 'Fuga',
  defesa: 'Defesa',
};

/**
 * id | nome | inglês | sinônimos (;) | faixa | situação | tipo | leva a (,)
 * A ordem das linhas dentro de cada faixa forma "A Escada".
 */
const RAW = `
postura-base|Postura e base|Stance and base|base;postura|B|EP|fundamento|pegada-gola-manga,sprawl
ukemi|Rolamento (ukemi)|Breakfall|ukemi;amortecimento;queda segura|B|EP|fundamento|technical-standup
camarao|Fuga de quadril (camarão)|Hip escape|shrimp;camarão;ebi|B|DE|fundamento|recompor-guarda,fuga-montada-cotovelo
technical-standup|Levantada técnica|Technical stand-up|levantar com base|B|DE|fundamento|single-leg,double-leg
pegada-gola-manga|Pegada gola e manga|Collar and sleeve grip|gola e manga;kumikata|B|EP|controle|osoto-gari,puxar-guarda,o-goshi
puxar-guarda|Puxar para a guarda|Guard pull|puxada;sentar na guarda|B|EP|transicao|guarda-fechada,de-la-riva,guarda-sentada
double-leg|Baiana|Double leg takedown|double;queda das duas pernas;morote-gari|B|EP|queda|cem-quilos,passagem-joelho
single-leg|Single leg|Single leg takedown|uma perna;kata-ashi-dori|B|EP|queda|cem-quilos,passagem-toreando
o-goshi|O-goshi|Major hip throw|quadril;queda de quadril|B|EP|queda|kesa-gatame
osoto-gari|Osoto-gari|Major outer reap|osoto;tesoura por fora|B|EP|queda|cem-quilos,joelho-barriga
sprawl|Sprawl|Sprawl|defesa de queda;esparramar|B|EP|defesa|guilhotina,tartaruga-ataque
guarda-fechada|Guarda fechada|Closed guard|guarda;full guard|B|GF|controle|quebra-postura,armlock-guarda,triangulo,kimura-guarda,raspagem-tesoura,raspagem-hip-bump
quebra-postura|Quebrar a postura|Posture break|puxar a cabeça|B|GF|controle|triangulo,armlock-guarda,cruz-gola
armlock-guarda|Armlock da guarda|Armbar from guard|chave de braço;juji-gatame|B|GF|finalizacao|triangulo,omoplata
triangulo|Triângulo|Triangle choke|sankaku-jime;triangle|B|GF|finalizacao|armlock-guarda,omoplata
kimura-guarda|Kimura da guarda|Kimura from guard|ude-garami;chave kimura|B|GF|finalizacao|raspagem-hip-bump,guilhotina
raspagem-hip-bump|Raspagem de quadril|Hip bump sweep|sit-up sweep;raspagem sentando|B|GF|raspagem|montada,kimura-guarda,guilhotina
raspagem-tesoura|Raspagem tesoura|Scissor sweep|tesoura|B|GF|raspagem|montada
raspagem-pendulo|Raspagem pêndulo|Flower sweep|pendulo;flower sweep|B|GF|raspagem|montada,armlock-montada
cruz-gola|Estrangulamento cruzado|Cross collar choke|cruz;juji-jime;gola cruzada|B|GF|finalizacao|armlock-guarda
guilhotina|Guilhotina|Guillotine choke|guillotine;mae-hadaka-jime|B|GF|finalizacao|raspagem-hip-bump
recompor-guarda|Recompor a guarda|Guard retention|retenção de guarda;repor guarda|B|GA|defesa|guarda-fechada,de-la-riva,guarda-sentada
guarda-sentada|Guarda sentada|Seated guard|sit-up guard;guarda de sentado|B|GA|controle|raspagem-borboleta,single-leg,tripe
meia-guarda|Meia-guarda|Half guard|half;meia|B|MG|controle|underhook-meia,raspagem-velho,meia-profunda,z-guard
postura-guarda|Postura dentro da guarda|Posture inside guard|postura;base na guarda|B|PA|fundamento|abrir-guarda-em-pe,abrir-guarda-joelhos
abrir-guarda-em-pe|Abrir a guarda em pé|Standing guard break|abertura em pé|B|PA|passagem|passagem-toreando,passagem-joelho,x-pass
abrir-guarda-joelhos|Abrir a guarda de joelhos|Kneeling guard break|abertura de joelhos|B|PA|passagem|passagem-por-baixo,meia-guarda-por-cima
passagem-toreando|Toreando|Toreando pass|bullfighter;toureiro|B|PA|passagem|cem-quilos,joelho-barriga
passagem-por-baixo|Passagem por baixo|Double under pass|emborcada;stack pass;por baixo das pernas|B|PA|passagem|cem-quilos
meia-guarda-por-cima|Meia-guarda por cima|Top half guard|por cima da meia|B|PA|controle|passagem-meia,kimura-meia
passagem-meia|Passagem da meia-guarda|Half guard pass|crossface;tirar o joelho|B|PA|passagem|cem-quilos,montada
defesa-triangulo|Defesa de triângulo|Triangle defense|postura no triângulo|B|DE|defesa|passagem-por-baixo
defesa-armlock|Defesa de armlock|Armbar defense|empilhar;stack|B|DE|defesa|passagem-por-baixo
defesa-guilhotina|Defesa de guilhotina|Guillotine defense|defesa da guilhotina|B|DE|defesa|cem-quilos
cem-quilos|Cem quilos|Side control|lateral;yoko-shiho-gatame;side mount|B|CQ|controle|montada,joelho-barriga,americana,kimura-cem,norte-sul,armlock-cem
kesa-gatame|Kesa-gatame|Scarf hold|kesa;cachecol|B|CQ|controle|armlock-kesa,montada
americana|Americana|Americana|keylock;ude-garami;chave americana|B|CQ|finalizacao|kimura-cem
kimura-cem|Kimura dos cem quilos|Kimura from side control|kimura|B|CQ|finalizacao|armlock-cem
montada|Montada|Mount|tate-shiho-gatame;montar|B|MO|controle|americana-montada,armlock-montada,cruz-montada,montada-alta,pegada-costas
armlock-montada|Armlock da montada|Armbar from mount|juji-gatame;chave de braço|B|MO|finalizacao|triangulo-montada
americana-montada|Americana da montada|Americana from mount|keylock|B|MO|finalizacao|armlock-montada
cruz-montada|Estrangulamento cruzado da montada|Cross choke from mount|cruz;gola cruzada|B|MO|finalizacao|armlock-montada
pegada-costas|Pegada das costas|Back control|ganchos;costas;back mount|B|CO|controle|mata-leao,gola-costas,arco-e-flecha,armlock-costas
seat-belt|Pegada cinto de segurança|Seat belt grip|cinto;over-under nas costas|B|CO|controle|mata-leao,pegada-costas
mata-leao|Mata-leão|Rear naked choke|hadaka-jime;RNC;rear naked|B|CO|finalizacao|
gola-costas|Estrangulamento da gola pelas costas|Collar choke from back|okuri-eri-jime;gola pelas costas|B|CO|finalizacao|arco-e-flecha
fuga-montada-upa|Fuga da montada (upa)|Bridge and roll escape|upa;ponte;trap and roll|B|DE|fuga|guarda-fechada
fuga-montada-cotovelo|Fuga da montada (cotovelo-joelho)|Elbow-knee escape|cotovelo joelho;shrimp da montada|B|DE|fuga|meia-guarda,guarda-fechada
fuga-cem-quilos|Fuga dos cem quilos|Side control escape|reposição de guarda;sair da lateral|B|DE|fuga|recompor-guarda,meia-guarda,fuga-para-joelhos
fuga-costas|Fuga das costas|Back escape|sair das costas|B|DE|fuga|meia-guarda,guarda-fechada
defesa-mata-leao|Defesa de mata-leão|Rear naked choke defense|defesa do mata-leão|B|DE|defesa|fuga-costas
ouchi-gari|Ouchi-gari|Major inner reap|ouchi;rasteira por dentro|A|EP|queda|passagem-toreando
kouchi-gari|Kouchi-gari|Minor inner reap|kouchi;rasteira pequena|A|EP|queda|cem-quilos
seoi-nage|Seoi-nage|Shoulder throw|ippon seoi;queda de ombro|A|EP|queda|pegada-costas,cem-quilos
ankle-pick|Ankle pick|Ankle pick|pegada no tornozelo;kibisu-gaeshi|A|EP|queda|passagem-toreando
arm-drag|Arm drag|Arm drag|arrastão de braço|A|EP|transicao|pegada-costas,single-leg
snap-down|Snap down|Snap down|puxada de cabeça|A|EP|transicao|guilhotina,tartaruga-ataque
omoplata|Omoplata|Omoplata|ombroplata;ude-gatame com pernas|A|GF|finalizacao|raspagem-omoplata,triangulo
raspagem-omoplata|Raspagem da omoplata|Omoplata sweep|virada da omoplata|A|GF|raspagem|cem-quilos
pegada-costas-guarda|Pegar as costas da guarda|Back take from closed guard|arm drag da guarda|A|GF|transicao|pegada-costas
guarda-borboleta|Guarda borboleta|Butterfly guard|butterfly;ganchos|A|GA|controle|raspagem-borboleta,x-guard,arm-drag
raspagem-borboleta|Raspagem de borboleta|Butterfly sweep|gancho;elevação|A|GA|raspagem|montada,cem-quilos
de-la-riva|De la Riva|De la Riva guard|DLR;gancho de la riva|A|GA|controle|raspagem-dlr,berimbolo,x-guard,tripe
raspagem-dlr|Raspagem de De la Riva|De la Riva sweep|raspagem DLR|A|GA|raspagem|cem-quilos
tripe|Raspagem tripé|Tripod sweep|tripod;tripé|A|GA|raspagem|cem-quilos,reto-pe
sickle|Raspagem foice|Sickle sweep|foice|A|GA|raspagem|cem-quilos
spider-guard|Guarda aranha|Spider guard|spider;aranha|A|GA|controle|triangulo,raspagem-aranha,omoplata,lasso
raspagem-aranha|Raspagem da aranha|Spider guard sweep|raspagem aranha|A|GA|raspagem|montada,cem-quilos
underhook-meia|Underhook na meia-guarda|Half guard underhook|dog fight;braço por baixo|A|MG|transicao|pegada-costas,raspagem-velho
raspagem-velho|Raspagem do velho|Old school sweep|old school;raspagem clássica da meia|A|MG|raspagem|cem-quilos
kimura-meia|Kimura da meia-guarda|Kimura from half guard|kimura por baixo|A|MG|finalizacao|raspagem-velho
z-guard|Meia-guarda Z|Z-guard|knee shield;escudo de joelho|A|MG|controle|underhook-meia,triangulo
passagem-joelho|Passagem de joelho|Knee cut pass|knee slice;joelho cortando|A|PA|passagem|cem-quilos,montada
over-under|Over-under|Over-under pass|um por cima um por baixo|A|PA|passagem|cem-quilos,norte-sul
x-pass|X-pass|X-pass|passagem em X|A|PA|passagem|joelho-barriga,cem-quilos
armlock-kesa|Armlock do kesa|Armbar from scarf hold|chave do kesa|A|CQ|finalizacao|
armlock-cem|Armlock dos cem quilos|Armbar from side control|chave de braço lateral|A|CQ|finalizacao|
norte-sul|Norte-sul|North-south|kami-shiho-gatame|A|CQ|controle|estrangulamento-norte-sul,kimura-cem
kata-gatame|Kata-gatame|Arm triangle choke|triângulo de mão;arm triangle|A|CQ|finalizacao|
chave-punho|Chave de punho|Wrist lock|mão de vaca;chave de pulso|A|CQ|finalizacao|
joelho-barriga|Joelho na barriga|Knee on belly|knee on belly;knee ride;uki-gatame|A|JB|controle|montada,armlock-joelho,baseball-choke
armlock-joelho|Armlock do joelho na barriga|Armbar from knee on belly|chave do joelho na barriga|A|JB|finalizacao|
montada-alta|Montada alta|High mount|montada no peito|A|MO|controle|armlock-montada,cruz-montada
triangulo-montada|Triângulo de mão da montada|Arm triangle from mount|kata-gatame da montada|A|MO|finalizacao|
ezequiel|Ezequiel|Ezekiel choke|sode-guruma-jime;ezekiel|A|MO|finalizacao|
body-triangle|Triângulo no corpo|Body triangle|figura quatro no corpo|A|CO|controle|mata-leao,arco-e-flecha
arco-e-flecha|Arco e flecha|Bow and arrow choke|bow and arrow|A|CO|finalizacao|
armlock-costas|Armlock das costas|Armbar from back|chave pelas costas|A|CO|finalizacao|
tartaruga-ataque|Ataque à tartaruga|Turtle attack|quatro apoios;turtle|A|CO|transicao|pegada-costas,clock-choke
clock-choke|Estrangulamento relógio|Clock choke|relógio|A|CO|finalizacao|
fuga-para-joelhos|Fuga para os joelhos|Escape to knees|virar de quatro;sair para a tartaruga|A|DE|fuga|single-leg,double-leg
fuga-kesa|Fuga do kesa-gatame|Scarf hold escape|sair do kesa|A|DE|fuga|pegada-costas,recompor-guarda
fuga-joelho-barriga|Fuga do joelho na barriga|Knee on belly escape|sair do joelho na barriga|A|DE|fuga|recompor-guarda
fuga-norte-sul|Fuga do norte-sul|North-south escape|sair do norte-sul|A|DE|fuga|recompor-guarda
raspagem-gancho-meia|Raspagem de gancho da meia|Half butterfly sweep|meia borboleta;gancho na meia|A|MG|raspagem|cem-quilos
estrangulamento-ombro|Estrangulamento de ombro|Shoulder choke|katagatame de cima|A|CQ|finalizacao|
collar-drag|Arrastão pela gola|Collar drag|arrastar pela gola|A|GA|transicao|pegada-costas
monoplata|Monoplata|Monoplata|omoplata sem pernas|R|GF|finalizacao|
tarikoplata|Tarikoplata|Tarikoplata|kimura invertida da omoplata|M|GF|finalizacao|
reto-pe|Chave de pé reta|Straight ankle lock|botinha;ankle lock;ashi-hishigi|A|PN|finalizacao|
tomoe-nage|Tomoe-nage|Circle throw|sacrifício;tomoe|R|EP|queda|montada
sumi-gaeshi|Sumi-gaeshi|Corner reversal|sumi;sacrifício de canto|R|EP|queda|montada
guarda-alta|Guarda alta|High guard|rubber guard;guarda de borracha|R|GF|controle|triangulo,omoplata
loop-choke|Loop choke|Loop choke|estrangulamento loop|R|GA|finalizacao|
lasso|Guarda laço|Lasso guard|lasso;laço|R|GA|controle|raspagem-aranha,omoplata,triangulo
x-guard|Guarda X|X-guard|guarda x|R|GA|controle|raspagem-x,single-leg-x
raspagem-x|Raspagem da guarda X|X-guard sweep|raspagem x|R|GA|raspagem|cem-quilos,reto-pe
single-leg-x|Single leg X|Single leg X|ashi-garami;SLX;perna única x|R|GA|controle|raspagem-x,reto-pe
berimbolo|Berimbolo|Berimbolo|bolo|R|GA|transicao|pegada-costas
reverse-dlr|De la Riva invertida|Reverse De la Riva|RDLR;de la riva reversa|R|GA|controle|berimbolo,k-guard
guarda-invertida|Guarda invertida|Inverted guard|inversão;invertida|R|GA|defesa|triangulo,berimbolo
meia-profunda|Meia-guarda profunda|Deep half guard|deep half|R|MG|controle|raspagem-waiter
raspagem-waiter|Raspagem do garçom|Waiter sweep|waiter;garçom|R|MG|raspagem|cem-quilos
lockdown|Lockdown|Lockdown|trava de pernas|R|MG|controle|raspagem-velho,underhook-meia
smash-pass|Smash pass|Smash pass|esmagando;passagem de pressão|R|PA|passagem|cem-quilos
leg-drag|Leg drag|Leg drag|arrastar a perna|R|PA|passagem|pegada-costas,cem-quilos
long-step|Long step|Long step|passo longo|R|PA|passagem|cem-quilos
body-lock|Body lock pass|Body lock pass|cadeado;trava de corpo|R|PA|passagem|montada,meia-guarda-por-cima
d-arce|D'Arce|D'Arce choke|darce;brabo|R|PA|finalizacao|
anaconda|Anaconda|Anaconda choke|anaconda|R|PA|finalizacao|
estrangulamento-norte-sul|Estrangulamento norte-sul|North-south choke|norte-sul choke|R|CQ|finalizacao|
paper-cutter|Paper cutter|Paper cutter choke|corte de papel|R|CQ|finalizacao|
baseball-choke|Estrangulamento beisebol|Baseball bat choke|baseball;taco de beisebol|R|JB|finalizacao|
s-mount|Montada em S|S-mount|montada S|R|MO|controle|armlock-montada
crucifixo|Crucifixo|Crucifix|crucifix|R|CO|controle|mata-leao,armlock-costas
granby|Rolamento Granby|Granby roll|granby|R|DE|fuga|recompor-guarda
ashi-garami|Ashi-garami|Ashi garami|trava de perna|R|PN|controle|reto-pe
cinquenta-cinquenta|50/50|50/50 guard|cinquenta;fifty fifty|R|PN|controle|reto-pe,raspagem-x
uchi-mata|Uchi-mata|Inner thigh throw|uchi mata|M|EP|queda|cem-quilos
gogoplata|Gogoplata|Gogoplata|goga|M|GF|finalizacao|
worm-guard|Worm guard|Worm guard|lapela;lapel guard|M|GA|controle|raspagem-dlr,berimbolo
squid-guard|Squid guard|Squid guard|lapela invertida|M|GA|controle|raspagem-dlr
k-guard|K-guard|K-guard|guarda k|M|GA|controle|single-leg-x,berimbolo
coyote|Meia-guarda coyote|Coyote half guard|coyote|M|MG|controle|single-leg-x,underhook-meia
folding-pass|Folding pass|Folding pass|dobrando;passagem dobrada|M|PA|passagem|cem-quilos
peruvian-necktie|Gravata peruana|Peruvian necktie|peruvian necktie;gravata|M|PA|finalizacao|
hiza-gatame|Hiza-gatame|Hiza-gatame|chave de braço com joelho|M|CQ|finalizacao|
bicep-slicer|Esmaga-bíceps|Biceps slicer|bíceps;slicer|M|CQ|finalizacao|
kneebar|Chave de joelho|Kneebar|joelho;hiza-juji-gatame|M|PN|finalizacao|
toe-hold|Toe hold|Toe hold|chave de dedão;chave de pé torcida|M|PN|finalizacao|
calf-slicer|Esmaga-panturrilha|Calf slicer|panturrilha|M|PN|finalizacao|
heel-hook|Heel hook|Heel hook|chave de calcanhar;gancho de calcanhar|P|PN|finalizacao|
saddle|Saddle (411)|Saddle|honey hole;411;inside sankaku|P|PN|controle|heel-hook,kneebar
`;

const BELT_ORDER: Belt[] = ['B', 'A', 'R', 'M', 'P'];

export function parseTechniques(raw: string): Technique[] {
  const rows = raw
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const list = rows.map((line, i) => {
    const [id, name, nameEn, syn, belt, situation, kind, leads] = line.split('|');
    return {
      id,
      name,
      nameEn,
      synonyms: syn ? syn.split(';').map((s) => s.trim()).filter(Boolean) : [],
      belt: belt as Belt,
      situation: situation as Situation,
      kind: kind as Kind,
      leadsTo: leads ? leads.split(',').map((s) => s.trim()).filter(Boolean) : [],
      order: i,
    };
  });
  // Escada: por faixa, mantendo a ordem do arquivo dentro de cada faixa
  return list
    .sort((a, b) => BELT_ORDER.indexOf(a.belt) - BELT_ORDER.indexOf(b.belt) || a.order - b.order)
    .map((t, i) => ({ ...t, order: i }));
}

export const TECHNIQUES: Technique[] = parseTechniques(RAW);
export const TECH_BY_ID: Record<string, Technique> = Object.fromEntries(
  TECHNIQUES.map((t) => [t.id, t]),
);

/** Técnicas que levam até esta ("Chega de"). */
export function arrivesFrom(id: string): Technique[] {
  return TECHNIQUES.filter((t) => t.leadsTo.includes(id));
}

export function leadsTo(id: string): Technique[] {
  const t = TECH_BY_ID[id];
  return t ? t.leadsTo.map((x) => TECH_BY_ID[x]).filter(Boolean) : [];
}

export function youtubeSearchUrl(t: Technique): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${t.nameEn} bjj tutorial`)}`;
}
