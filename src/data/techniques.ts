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
bridge-ponte|Ponte (bridge)|Bridge|ponte;upa básica|B|DE|fundamento|fuga-montada-upa,fuga-cem-quilos
sit-out|Sit-out|Sit out|sentar de lado|B|DE|fundamento|technical-standup
forward-roll|Rolamento para frente|Forward roll|cambalhota|B|EP|fundamento|ukemi
back-roll|Rolamento para trás|Back roll|rolamento de costas|B|EP|fundamento|ukemi
movimento-quadril|Movimento de quadril|Hip movement|mexer o quadril|B|DE|fundamento|camarao
frames|Enquadre (frames)|Framing|estrutura de braços|B|DE|fundamento|camarao
quebra-pegada|Quebrar pegadas|Grip breaks|quebra de pegada|B|EP|controle|pegada-gola-manga
clinch|Disputa de pegada (clinch)|Clinch|underhook;overhook;pummel|B|EP|controle|double-leg,osoto-gari
collar-tie|Collar tie|Collar tie|pegada de nuca|B|EP|controle|snap-down
russian-tie|Russian tie|Russian tie|2 on 1|B|EP|controle|arm-drag
de-ashi-barai|De-ashi-barai|Foot sweep|rasteira lateral|B|EP|queda|cem-quilos
fechar-guarda|Fechar a guarda|Closing the guard|travar as pernas|B|GF|controle|guarda-fechada
guilhotina-braco-dentro|Guilhotina com braço dentro|Arm-in guillotine|arm in guillotine|B|GF|finalizacao|
raspagem-elevacao|Raspagem de elevação|Elevator sweep|elevador|B|GF|raspagem|montada
crossface|Crossface|Crossface|antebraço no rosto|B|CQ|controle|cem-quilos
manter-cem-quilos|Manter os cem quilos|Side control maintenance|pressão lateral|B|CQ|fundamento|cem-quilos
cem-para-montada|Do cem quilos para a montada|Side control to mount|subir para montada|B|CQ|transicao|montada
ganchos|Ganchos dos pés|Hooks|colocar ganchos|B|CO|fundamento|pegada-costas
defesa-kimura|Defesa de kimura|Kimura defense|travar o braço|B|DE|defesa|
defesa-americana|Defesa de americana|Americana defense|defesa de chave de braço torcido|B|DE|defesa|
defesa-cruz-gola|Defesa de estrangulamento cruzado|Cross choke defense|defesa da gola cruzada|B|DE|defesa|
defesa-montada|Defender a montada|Mount survival|sobrevivência na montada|B|DE|defesa|fuga-montada-upa
defesa-cem-quilos|Defender os cem quilos|Side control survival|sobrevivência no cem quilos|B|DE|defesa|fuga-cem-quilos
defesa-passagem|Defender a passagem|Pass defense|impedir a passagem|B|DE|defesa|recompor-guarda
harai-goshi|Harai-goshi|Sweeping hip throw|quadril varrido|A|EP|queda|cem-quilos
tai-otoshi|Tai-otoshi|Body drop|queda de corpo|A|EP|queda|cem-quilos
hane-goshi|Hane-goshi|Spring hip throw|quadril de mola|A|EP|queda|cem-quilos
kosoto-gari|Kosoto-gari|Minor outer reap|rasteira pequena por fora|A|EP|queda|cem-quilos
kosoto-gake|Kosoto-gake|Minor outer hook|gancho por fora|A|EP|queda|cem-quilos
drop-seoi-nage|Drop seoi-nage|Drop shoulder throw|seoi ajoelhado|A|EP|queda|pegada-costas
high-crotch|High crotch|High crotch|entrada alta|A|EP|queda|cem-quilos
knee-tap|Knee tap|Knee tap|toque no joelho|A|EP|queda|cem-quilos
fireman-carry|Fireman carry|Fireman's carry|carregada de bombeiro|A|EP|queda|cem-quilos
duck-under|Duck under|Duck under|passar por baixo do braço|A|EP|transicao|pegada-costas
front-headlock|Front headlock|Front headlock|controle de cabeça pela frente|A|EP|controle|guilhotina,anaconda
body-lock-queda|Queda de body lock|Body lock takedown|cadeado em pé|A|EP|queda|cem-quilos
shin-to-shin|Guarda shin-to-shin|Shin to shin|canela com canela|A|GA|controle|tripe
raspagem-flor|Raspagem de flor da meia|Half guard flower sweep|flor da meia|A|MG|raspagem|montada
raspagem-lapela-meia|Raspagem da meia com lapela|Lapel half guard sweep|meia com lapela|A|MG|raspagem|cem-quilos
raspagem-balao|Raspagem balão|Balloon sweep|balão|A|GA|raspagem|montada
guarda-pe-no-biceps|Guarda com pés no bíceps|Feet on biceps guard|pés no bíceps|A|GA|controle|triangulo,omoplata
omoplata-guarda-aberta|Omoplata da guarda aberta|Open guard omoplata|omoplata aberta|A|GA|finalizacao|raspagem-omoplata
triangulo-aranha|Triângulo da aranha|Spider triangle|triângulo da guarda aranha|A|GA|finalizacao|omoplata
triangulo-invertido|Triângulo invertido|Reverse triangle|triângulo de costas|A|GF|finalizacao|
kimura-trap|Kimura trap|Kimura trap system|sistema de kimura|A|GF|controle|pegada-costas,raspagem-hip-bump
chave-braco-invertida|Armlock invertido|Reverse armbar|armlock de baixo|A|GF|finalizacao|
cruz-gola-lapela|Cruzado com lapela|Lapel cross choke|lapela cruzada|A|GF|finalizacao|
bow-and-arrow-guarda|Arco e flecha da guarda|Bow and arrow from guard|arco e flecha de baixo|A|GF|finalizacao|
raspagem-guarda-fechada-flor|Flor da guarda fechada|Flower sweep closed guard|pêndulo da guarda|A|GF|raspagem|armlock-montada
laco-montada|Laço da montada|Mount lasso|laço pela montada|A|MO|controle|armlock-montada
mount-tecnica|Montada técnica|Technical mount|montada técnica|A|MO|transicao|pegada-costas
passagem-folha-seca|Passagem folha seca|Leaf pass|folha seca|A|PA|passagem|cem-quilos
passagem-rasgando|Passagem rasgando|Tear pass|rasgando|A|PA|passagem|cem-quilos
passagem-pilha|Passagem pilha (stack)|Stack pass|empilhando|A|PA|passagem|cem-quilos
passagem-hug|Passagem abraço (hug)|Hug pass|abraço|A|PA|passagem|cem-quilos
passagem-pe-no-quadril|Passagem controlando o pé|Foot pin pass|prender o pé|A|PA|passagem|cem-quilos,meia-guarda-por-cima
estrangulamento-cabeca-braco|Cabeça e braço (head and arm)|Head and arm choke|estrangulamento cabeça e braço|A|CQ|finalizacao|
cem-quilos-reverso|Cem quilos reverso|Reverse side control|kesa invertido|A|CQ|controle|norte-sul
hip-switch|Troca de quadril (hip switch)|Hip switch|virar o quadril|A|CQ|transicao|montada
americana-kesa|Americana do kesa|Kesa americana|americana no kesa|A|CQ|finalizacao|
baseball-choke-cem|Beisebol dos cem quilos|Baseball choke from side|beisebol lateral|A|CQ|finalizacao|
crucifixo-costas|Crucifixo das costas|Back crucifix|crucifixo costas|A|CO|controle|crucifixo
costas-rolando|Pegar as costas rolando|Rolling back take|rolando para as costas|A|CO|transicao|pegada-costas
mata-leao-gi|Mata-leão com kimono|Gi rear naked|mata-leão de gola|A|CO|finalizacao|
fuga-ponte-gancho|Fuga do gancho (ponte)|Bridge hook escape|ponte nas costas|A|DE|fuga|meia-guarda
fuga-montada-alta|Fuga da montada alta|High mount escape|montada alta saída|A|DE|fuga|guarda-fechada
fuga-montada-agarrada|Fuga da montada agarrada|Grappler mount escape|montada agarrada|A|DE|fuga|meia-guarda
defesa-omoplata|Defesa de omoplata|Omoplata defense|escapar da omoplata|A|DE|defesa|
defesa-chave-pe|Defesa de chave de pé|Ankle lock defense|sair da botinha|A|DE|defesa|
defesa-chave-joelho|Defesa de chave de joelho|Kneebar defense|proteger o joelho|A|DE|defesa|
defesa-passagem-aberta|Defesa da passagem na guarda aberta|Open guard retention|manter a guarda aberta|A|DE|defesa|guarda-sentada
defesa-triangulo-mao|Defesa de triângulo (braço dentro)|Triangle arm-in defense|tirar o braço do triângulo|A|DE|defesa|
defesa-ezequiel|Defesa de ezequiel|Ezekiel defense|proteger a gola|A|DE|defesa|
defesa-arco-flecha|Defesa de arco e flecha|Bow and arrow defense|proteger a gola nas costas|A|DE|defesa|
defesa-body-triangle|Defesa do triângulo no corpo|Body triangle defense|escapar do corpo|A|DE|defesa|fuga-costas
chave-tornozelo-reta|Chave de tornozelo reta|Straight footlock|ankle lock reta|A|PN|finalizacao|
raspagem-tornozelo|Raspagem para chave de pé|Sweep to footlock|raspar e finalizar|A|PN|transicao|reto-pe
ura-nage|Ura-nage|Rear throw|queda por trás|R|EP|queda|montada
kata-guruma|Kata-guruma|Shoulder wheel|carregada de ombro|R|EP|queda|cem-quilos
tomoe-nage-gola|Tomoe-nage com gola|Collar tomoe|tomoe de gola|R|EP|queda|montada
sasae-tsurikomi-ashi|Sasae-tsurikomi-ashi|Propping drawing ankle throw|bloqueio do pé|R|EP|queda|cem-quilos
yoko-guruma|Yoko-guruma|Side wheel|roda lateral|R|EP|queda|cem-quilos
tai-otoshi-gola|Tai-otoshi com gola|Gi tai otoshi|queda de corpo com gola|R|EP|queda|cem-quilos
tani-otoshi|Tani-otoshi|Valley drop|queda de vale|R|EP|queda|montada
guarda-borboleta-gancho|Gancho da borboleta|Butterfly hook|gancho de borboleta|R|GA|controle|raspagem-borboleta
guarda-x-sentada|X-guard sentada|Seated X-guard|X sentada|R|GA|controle|raspagem-x
guarda-tartaruga|Guarda tartaruga|Turtle guard|tartaruga por baixo|R|GA|controle|tartaruga-ataque
guarda-de-la-riva-invertida|De la Riva invertida (gancho)|Reverse DLR hook|de la riva reversa com gancho|R|GA|controle|berimbolo
omoplata-de-pe|Omoplata em pé|Standing omoplata|omoplata de pé|R|GA|finalizacao|
triangulo-lapela|Triângulo com lapela|Lapel triangle|triângulo de lapela|R|GA|finalizacao|
armlock-pe|Armlock de pé|Standing armbar|armlock em pé|R|EP|finalizacao|
berimbolo-invertido|Berimbolo invertido|Inverted berimbolo|bolo invertido|R|GA|transicao|pegada-costas
raspagem-meia-lapela|Raspagem meia lapela|Lapel half sweep|lapela na meia|R|MG|raspagem|cem-quilos
meia-guarda-presa|Meia-guarda presa|Locked half guard|travada|R|MG|controle|lockdown
estrangulamento-meia|Estrangulamento da meia|Half guard choke|d'arce da meia|R|MG|finalizacao|
chave-joelho-meia|Chave de joelho da meia|Half guard kneebar|kneebar da meia|R|MG|finalizacao|
passagem-over-under-pressao|Over under com pressão|Over under pressure|pressão no over under|R|PA|passagem|cem-quilos
passagem-pe-em-pe|Passagem em pé|Standing pass|passagem em pé|R|PA|passagem|cem-quilos
passagem-mergulho|Passagem mergulho|Dive pass|mergulho|R|PA|passagem|cem-quilos
passagem-aranha|Passagem da aranha|Spider pass|passando a aranha|R|PA|passagem|cem-quilos
passagem-lasso|Passagem do lasso|Lasso pass|passando o laço|R|PA|passagem|cem-quilos
passagem-dlr|Passagem da De la Riva|DLR pass|passando de la riva|R|PA|passagem|cem-quilos
passagem-borboleta|Passagem da borboleta|Butterfly pass|passando a borboleta|R|PA|passagem|cem-quilos
passagem-x|Passagem da guarda X|X guard pass|passando a X|R|PA|passagem|cem-quilos
estrangulamento-joelho-cabeca|Joelho no pescoço|Knee in neck choke|joelho no pescoço|R|JB|finalizacao|
transicao-jb-montada|Joelho na barriga para montada|KOB to mount|subir para montada|R|JB|transicao|montada
transicao-jb-costas|Joelho na barriga para costas|KOB back take|pegar as costas|R|JB|transicao|pegada-costas
montada-s|Montada em S para armlock|S mount armbar|S mount armlock|R|MO|finalizacao|
cruz-ezequiel-montada|Ezequiel da montada alta|High mount ezekiel|ezequiel alta|R|MO|finalizacao|
transicao-montada-costas|Da montada para as costas|Mount to back|montada para costas|R|MO|transicao|pegada-costas
transicao-montada-armlock|Montada para armlock|Mount to armbar|armlock da montada alta|R|MO|transicao|armlock-montada
costas-gola-lapela|Estrangulamento de lapela nas costas|Lapel back choke|lapela nas costas|R|CO|finalizacao|
costas-triangulo-bracos|Triângulo de braços nas costas|Back triangle|triângulo nas costas|R|CO|finalizacao|
costas-chave-pe|Chave de pé das costas|Back footlock|chave de pé nas costas|R|CO|finalizacao|
costas-ganchos-tensao|Controle dos ganchos|Hook control|manter ganchos|R|CO|fundamento|pegada-costas
fuga-costas-bloqueio|Fuga com bloqueio de gancho|Hook peel escape|descolar o gancho|R|DE|fuga|meia-guarda
fuga-body-triangle|Fuga do triângulo no corpo|Body triangle escape|sair do triângulo no corpo|R|DE|fuga|guarda-fechada
fuga-armlock-braco|Fuga do armlock (puxar)|Armbar escape|sair do armlock|R|DE|fuga|guarda-fechada
fuga-triangulo|Fuga do triângulo|Triangle escape|sair do triângulo|R|DE|fuga|guarda-fechada
fuga-omoplata|Fuga da omoplata|Omoplata escape|sair da omoplata|R|DE|fuga|guarda-fechada
fuga-kimura|Fuga do kimura|Kimura escape|sair da kimura|R|DE|fuga|guarda-fechada
fuga-guilhotina|Fuga da guilhotina|Guillotine escape|sair da guilhotina|R|DE|fuga|cem-quilos
fuga-estrangulamento-cruzado|Fuga do estrangulamento cruzado|Cross choke escape|sair do cruzado|R|DE|fuga|guarda-fechada
fuga-montada-s|Fuga da montada em S|S mount escape|sair da montada S|R|DE|fuga|guarda-fechada
fuga-pe-chave|Fuga da chave de pé|Footlock escape|sair da botinha|R|DE|fuga|guarda-fechada
leg-drag-pe|Leg drag em pé|Standing leg drag|leg drag de pé|M|PA|passagem|cem-quilos
passagem-ashi|Passagem do ashi garami|Ashi pass|passando o ashi|M|PA|passagem|cem-quilos
passagem-cinquenta|Passagem do 50/50|50/50 pass|passando 50/50|M|PA|passagem|cem-quilos
passagem-lapela-worm|Passagem da worm|Worm pass|passando a worm|M|PA|passagem|cem-quilos
passagem-x-pass-avancada|X-pass avançada|Advanced X pass|X avançada|M|PA|passagem|joelho-barriga
passagem-toreando-baixa|Toreando baixo|Low toreando|toreando agachado|M|PA|passagem|cem-quilos
passagem-pe-perna|Passagem prendendo a perna|Leg pin pass|prender a perna|M|PA|passagem|cem-quilos
estrangulamento-lapela-pe|Estrangulamento de lapela em pé|Standing lapel choke|lapela em pé|M|EP|finalizacao|
raspagem-worm|Raspagem worm|Worm sweep|worm guard sweep|M|GA|raspagem|cem-quilos
raspagem-squid|Raspagem squid|Squid sweep|squid guard sweep|M|GA|raspagem|cem-quilos
raspagem-k-guard|Raspagem K-guard|K guard sweep|K guard raspagem|M|GA|raspagem|cem-quilos
raspagem-ashi|Raspagem ashi|Ashi sweep|raspar no ashi|M|PN|raspagem|reto-pe
guarda-sleeve-lapela|Guarda de lapela na manga|Lapel sleeve guard|lapela e manga|M|GA|controle|worm-guard
guarda-bear-trap|Bear trap|Bear trap|armadilha de urso|M|GA|controle|worm-guard
guarda-honey-hole|Honey hole|Honey hole|411|M|PN|controle|saddle
chave-joelho-ashi|Chave de joelho do ashi|Ashi kneebar|kneebar ashi|M|PN|finalizacao|
chave-pe-ashi|Chave de pé do ashi|Ashi ankle lock|botinha do ashi|M|PN|finalizacao|
chave-pe-cruzada|Chave de pé cruzada|Cross ankle lock|botinha cruzada|M|PN|finalizacao|
chave-pe-cinquenta|Chave de pé do 50/50|50/50 footlock|botinha 50/50|M|PN|finalizacao|
chave-joelho-pe|Chave de pé com joelho|Footlock to kneebar|botinha para joelho|M|PN|transicao|kneebar
estrangulamento-bulldog|Bulldog choke|Bulldog choke|bulldog|M|CO|finalizacao|
estrangulamento-ninja|Ninja choke|Ninja choke|ninja|M|GF|finalizacao|
armlock-rolando|Armlock rolando|Rolling armbar|armlock rolando|M|CQ|finalizacao|
armlock-de-pe|Armlock voando|Flying armbar|armlock voador|M|EP|finalizacao|
triangulo-de-pe|Triângulo em pé|Standing triangle|triângulo de pé|M|EP|finalizacao|
fuga-ashi-garami|Fuga do ashi garami|Ashi escape|sair do ashi|M|DE|fuga|guarda-fechada
fuga-saddle|Fuga do saddle|Saddle escape|sair do honey hole|M|DE|fuga|guarda-fechada
fuga-chave-calcanhar|Fuga da chave de calcanhar|Heel hook escape|sair do heel hook|M|DE|fuga|guarda-fechada
fuga-mata-leao-gancho|Fuga do mata-leão|RNC escape|sair do mata-leão|M|DE|fuga|guarda-fechada
fuga-cinquenta|Fuga do 50/50|50/50 escape|sair do 50/50|M|DE|fuga|guarda-fechada
fuga-kneebar|Fuga da chave de joelho|Kneebar escape|sair do kneebar|M|DE|fuga|guarda-fechada
fuga-ezequiel|Fuga do ezequiel|Ezekiel escape|sair do ezequiel|M|DE|fuga|guarda-fechada
chave-calcanhar-externa|Heel hook externo|Outside heel hook|heel hook por fora|P|PN|finalizacao|
chave-calcanhar-interna|Heel hook interno|Inside heel hook|heel hook por dentro|P|PN|finalizacao|
chave-calcanhar-cruzada|Heel hook cruzado|Cross heel hook|heel hook cruzado|P|PN|finalizacao|
chave-calcanhar-rolando|Heel hook rolando|Rolling heel hook|heel hook rolando|P|PN|transicao|heel-hook
entrada-saddle|Entrada no saddle|Saddle entry|entrar no saddle|P|PN|transicao|saddle
entrada-50-saddle|Entrada do 50/50 no saddle|50/50 to saddle|50/50 para saddle|P|PN|transicao|saddle
armlock-saddle|Armlock do saddle|Saddle armbar|armlock saddle|P|PN|finalizacao|
raspagem-darce|D'arce para raspagem|D'arce sweep|raspar com d'arce|P|MG|raspagem|d-arce
passagem-seguindo-leg-drag|Leg drag contínuo|Continuous leg drag|leg drag seguido|P|PA|passagem|
passagem-bullfighter-alta|Toureiro alto|High bullfighter|toreando alto|P|PA|passagem|
passagem-combinada|Combinação de passagens|Pass chain|encadear passagens|P|PA|transicao|
raspagem-encadeada|Combinação de raspagens|Sweep chain|encadear raspagens|P|GA|transicao|
finalizacao-encadeada|Encadeamento de finalizações|Submission chain|encadear finalizações|P|GF|transicao|triangulo,omoplata,armlock-guarda
sistema-montada|Sistema da montada|Mount system|sistema da montada|P|MO|controle|armlock-montada,cruz-montada
sistema-cem-quilos|Sistema dos cem quilos|Side control system|sistema de cem quilos|P|CQ|controle|kimura-cem,americana,norte-sul
sistema-meia-guarda|Sistema da meia guarda|Half guard system|sistema da meia|P|MG|controle|underhook-meia
sistema-guarda-aberta|Sistema da guarda aberta|Open guard system|sistema aberta|P|GA|controle|de-la-riva
sistema-leg-lock|Sistema de leg locks|Leg lock system|sistema de chaves|P|PN|controle|saddle,heel-hook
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
