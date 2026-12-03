import { subclassOf } from './characterClasses';
import type { Character } from '@/types/character';
import { characterResources } from './classResources';

/**
 * Bardo (5e 2014) na mesa: Inspiração de Bardo (dar, Palavras Cortantes,
 * Habilidade Incomparável), Canção de Descanso, Contraencanto e o que cada um
 * dos 8 colégios muda — PHB (Conhecimento, Bravura), Xanathar (Glamour,
 * Espadas, Sussurros), Tasha (Criação, Eloquência) e Van Richten (Espíritos).
 * A ficha usa isto no painel do Bardo (Combate) e no dano das armas.
 */
export type BardCollege = 'lore' | 'valor' | 'glamour' | 'swords' | 'whispers' | 'creation' | 'eloquence' | 'spirits';
export const BARD_COLLEGES: readonly BardCollege[] = ['lore', 'valor', 'glamour', 'swords', 'whispers', 'creation', 'eloquence', 'spirits'];

/** Usos de um recurso do colégio (o que sobra e o máximo). */
export interface Uses {
  left: number;
  max: number;
}

export interface BardState {
  level: number;
  /** CD das magias: 8 + prof + CAR. */
  dc: number;
  /** Bônus de ataque mágico: prof + CAR. */
  spellAttack: number;
  prof: number;
  chaMod: number;
  college: BardCollege | null;
  /** Dado da Inspiração (d6 → d8 no 5º, d10 no 10º, d12 no 15º). */
  die: number;
  left: number;
  max: number;
  /** Fonte de Inspiração (5º): volta no descanso curto. */
  shortRest: boolean;
  /** Canção de Descanso (2º): d6 → d8 (9º), d10 (13º), d12 (17º). */
  songDie: number | null;
  /** Contraencanto (6º). */
  countercharm: boolean;
  /** Pau pra Toda Obra (2º): metade da proficiência nos testes sem proficiência. */
  jack: number | null;
  /** Conhecimento: Palavras Cortantes (3º) e Habilidade Incomparável (14º). */
  cuttingWords: boolean;
  peerless: boolean;
  /** Bravura: Inspiração de Combate (3º) e Magia de Batalha (14º). */
  combatInspiration: boolean;
  battleMagic: boolean;
  /** Glamour: Manto de Inspiração (3º) — PV temporários e quantos alvos. */
  mantle: { tempHp: number; targets: number } | null;
  enthralling: Uses | null;
  majesty: Uses | null;
  unbreakable: Uses | null;
  /** Espadas: Floreio de Lâmina (3º) e Floreio do Mestre (14º: d6 sem gastar). */
  flourish: boolean;
  masterFlourish: boolean;
  /** Sussurros: Lâminas Psíquicas (3º) — d6 por nível. */
  psychicBlades: number | null;
  wordsTerror: Uses | null;
  mantleWhispers: Uses | null;
  shadowLore: Uses | null;
  /** Criação: Partícula de Potencial (3º), Atuação da Criação/Animadora, Crescendo (14º). */
  mote: boolean;
  creation: (Uses & { gp: number; size: string; hours: number; items: number }) | null;
  animating: (Uses & { hp: number; attack: number; slam: string }) | null;
  /** Eloquência: Língua de Prata, Palavras Perturbadoras (3º), Inspiração Infalível e Fala Universal (6º), Contagiante (14º). */
  silverTongue: boolean;
  unsettling: boolean;
  unfailing: boolean;
  universalSpeech: (Uses & { targets: number }) | null;
  infectious: Uses | null;
  /** Espíritos: Contos do Além (3º), Foco Espiritual +1d6 (6º), Sessão Espiritual (6º), Conexão Mística (14º). */
  tales: boolean;
  /** Conto guardado (número da tabela) — um por vez, some no descanso. */
  tale: number | null;
  spiritFocus: boolean;
  spiritSession: Uses | null;
  mysticalConnection: boolean;
  /** Inspiração Superior (20º): sem inspiração ao rolar iniciativa, recupera 1. */
  superior: boolean;
}

export const inspirationDie = (level: number) => (level >= 15 ? 12 : level >= 10 ? 10 : level >= 5 ? 8 : 6);
export const songOfRestDie = (level: number) => (level >= 17 ? 12 : level >= 13 ? 10 : level >= 9 ? 8 : level >= 2 ? 6 : null);
/** Lâminas Psíquicas: 2d6 (3º), 3d6 (5º), 5d6 (10º), 8d6 (15º). */
export const psychicBladeDice = (level: number) => (level >= 15 ? 8 : level >= 10 ? 5 : level >= 5 ? 3 : 2);
/** Manto de Inspiração: 5 PV temporários (3º), 8 (5º), 11 (10º), 14 (15º). */
export const mantleTempHp = (level: number) => (level >= 15 ? 14 : level >= 10 ? 11 : level >= 5 ? 8 : 5);

/** Nível de bardo (mesma conta de `levelIn`, sem importar damageExtras, que usa este arquivo). */
const bardLevel = (char: Character) => char.classLevels?.find((c) => c.classId === 'bard')?.level ?? (char.classId === 'bard' ? char.level : 0);

const asCollege = (id: string | null | undefined): BardCollege | null => (id && (BARD_COLLEGES as readonly string[]).includes(id) ? (id as BardCollege) : null);

export function bardState(char: Character, prof: number, chaMod: number): BardState | null {
  const level = bardLevel(char);
  if (!level) return null;
  const all = characterResources(char);
  const left = (id: string): Uses | null => {
    const r = all.find((x) => x.id === id);
    return r ? { left: Math.min(r.max, char.combat?.resources?.[id] ?? r.max), max: r.max } : null;
  };
  const insp = left('inspiration');
  const college = asCollege(subclassOf(char, 'bard'));
  const at = (c: BardCollege, lv: number) => college === c && level >= lv;
  const cha1 = Math.max(1, chaMod);
  const creation = at('creation', 3) ? left('creationPerf') : null;
  const animating = at('creation', 6) ? left('animatingPerf') : null;
  const universal = at('eloquence', 6) ? left('universalSpeech') : null;
  const tale = char.combat?.resources?.spiritTale;
  return {
    level,
    dc: 8 + prof + chaMod,
    spellAttack: prof + chaMod,
    prof,
    chaMod,
    college,
    die: inspirationDie(level),
    left: insp?.left ?? 0,
    max: insp?.max ?? 0,
    shortRest: level >= 5,
    songDie: songOfRestDie(level),
    countercharm: level >= 6,
    jack: level >= 2 ? Math.floor(prof / 2) : null,
    cuttingWords: at('lore', 3),
    peerless: at('lore', 14),
    combatInspiration: at('valor', 3),
    battleMagic: at('valor', 14),
    mantle: at('glamour', 3) ? { tempHp: mantleTempHp(level), targets: cha1 } : null,
    enthralling: at('glamour', 3) ? left('enthralling') : null,
    majesty: at('glamour', 6) ? left('majesty') : null,
    unbreakable: at('glamour', 14) ? left('unbreakable') : null,
    flourish: at('swords', 3),
    masterFlourish: at('swords', 14),
    psychicBlades: at('whispers', 3) ? psychicBladeDice(level) : null,
    wordsTerror: at('whispers', 3) ? left('wordsTerror') : null,
    mantleWhispers: at('whispers', 6) ? left('mantleWhispers') : null,
    shadowLore: at('whispers', 14) ? left('shadowLore') : null,
    mote: at('creation', 3),
    creation: creation
      ? { ...creation, gp: 20 * level, size: level >= 14 ? 'Enorme' : level >= 6 ? 'Grande' : 'Médio', hours: prof, items: level >= 14 ? Math.max(2, chaMod) : 1 }
      : null,
    animating: animating ? { ...animating, hp: 10 + 5 * level, attack: prof + chaMod, slam: `1d10 + ${prof} energia` } : null,
    silverTongue: at('eloquence', 3),
    unsettling: at('eloquence', 3),
    unfailing: at('eloquence', 6),
    universalSpeech: universal ? { ...universal, targets: cha1 } : null,
    infectious: at('eloquence', 14) ? left('infectious') : null,
    tales: at('spirits', 3),
    tale: at('spirits', 3) && tale ? tale : null,
    spiritFocus: at('spirits', 6),
    spiritSession: at('spirits', 6) ? left('spiritSession') : null,
    mysticalConnection: at('spirits', 14),
    superior: level >= 20,
  };
}

/* ------------------------------------------------------------------ */
/* Colégio das Espadas — Floreio de Lâmina                             */
/* ------------------------------------------------------------------ */

export type FlourishId = 'defensive' | 'slashing' | 'mobile';
export const BLADE_FLOURISHES: { id: FlourishId; label: string; desc: string; effect: (n: number) => string }[] = [
  { id: 'defensive', label: 'Floreio Defensivo', desc: 'o mesmo número entra na sua CA até o início do seu próximo turno', effect: (n) => `+${n} na sua CA até o início do seu próximo turno` },
  { id: 'slashing', label: 'Floreio Cortante', desc: 'cada outra criatura à sua escolha a 1,5 m de você sofre esse número de dano do tipo da arma', effect: (n) => `cada outra criatura à sua escolha a 1,5 m de você também sofre ${n} de dano do tipo da arma` },
  { id: 'mobile', label: 'Floreio Móvel', desc: 'empurra o alvo 5 pés + o número rolado; depois a sua reação te leva até 1,5 m dele sem ataques de oportunidade', effect: (n) => `empurra o alvo até ${5 + n} pés (~${((5 + n) * 0.3).toFixed(1).replace('.', ',')} m); depois você pode usar a reação para ir até ficar a 1,5 m dele sem provocar ataques de oportunidade` },
];

/* ------------------------------------------------------------------ */
/* Colégio dos Espíritos — Contos do Além                              */
/* ------------------------------------------------------------------ */

export interface TaleRoll {
  /** Quantas vezes rolar o dado de Inspiração. */
  times: number;
  /** Soma o modificador de CAR. */
  cha?: boolean;
  /** Soma o nível de bardo. */
  level?: boolean;
  /** O que o total faz. */
  kind: 'dano' | 'cura' | 'PV temporários';
  type?: string;
}

export interface Tale {
  n: number;
  label: string;
  /** Texto curto do efeito (o alvo é a criatura escolhida a 9 m, que pode ser você). */
  effect: string;
  save?: 'int' | 'sab' | 'for' | 'des';
  roll?: TaleRoll;
}

/** Tabela de Contos do Além (VRGR), resumida com palavras próprias. */
export const TALES: Tale[] = [
  { n: 1, label: 'Conto do Animal Esperto', effect: 'Por 10 minutos, quando o alvo fizer um teste de INT, SAB ou CAR, ele rola seu dado de Inspiração e soma ao teste.' },
  { n: 2, label: 'Conto do Duelista Famoso', effect: 'Você faz um ataque mágico corpo a corpo contra o alvo a 1,5 m; se acertar, dano de energia = 2 dados de Inspiração + CAR.', roll: { times: 2, cha: true, kind: 'dano', type: 'energia' } },
  { n: 3, label: 'Conto dos Amigos Queridos', effect: 'O alvo e outra criatura que ele veja a 1,5 m ganham PV temporários = 1 dado de Inspiração + CAR.', roll: { times: 1, cha: true, kind: 'PV temporários' } },
  { n: 4, label: 'Conto do Fugitivo', effect: 'O alvo usa a reação para se teletransportar até 9 m; até CAR criaturas que ele veja a 9 m podem fazer o mesmo.' },
  { n: 5, label: 'Conto do Vingador', effect: 'Por 1 minuto, quem acertar o alvo com ataque corpo a corpo sofre dano de energia = 1 dado de Inspiração (role quando acontecer).' },
  { n: 6, label: 'Conto do Viajante', effect: 'O alvo ganha PV temporários = 1 dado de Inspiração + nível de bardo; enquanto tiver esses PV, +3 m de deslocamento e +1 de CA.', roll: { times: 1, level: true, kind: 'PV temporários' } },
  { n: 7, label: 'Conto do Sedutor', effect: 'Salvaguarda de SAB ou o alvo sofre dano psíquico = 2 dados de Inspiração e fica incapacitado até o fim do próximo turno dele.', save: 'sab', roll: { times: 2, kind: 'dano', type: 'psíquico' } },
  { n: 8, label: 'Conto do Fantasma', effect: 'O alvo fica invisível até o fim do próximo turno dele ou até acertar alguém; quem ele acertar sofre dano necrótico = 1 dado de Inspiração e fica amedrontado dele até o fim do próximo turno (role quando acertar).' },
  { n: 9, label: 'Conto do Brutamontes', effect: 'Cada criatura que o alvo escolher a 9 m faz salvaguarda de FOR: falha = dano trovejante de 3 dados de Inspiração e cai; sucesso = metade e fica de pé.', save: 'for', roll: { times: 3, kind: 'dano', type: 'trovejante' } },
  { n: 10, label: 'Conto do Dragão', effect: 'O alvo cospe fogo num cone de 9 m: salvaguarda de DES, dano de fogo = 4 dados de Inspiração (metade se passar).', save: 'des', roll: { times: 4, kind: 'dano', type: 'fogo' } },
  { n: 11, label: 'Conto do Anjo', effect: 'O alvo recupera PV = 2 dados de Inspiração + CAR, e você encerra nele cego, surdo, paralisado, petrificado ou envenenado.', roll: { times: 2, cha: true, kind: 'cura' } },
  { n: 12, label: 'Conto do Dobra-Mentes', effect: 'Salvaguarda de INT ou o alvo sofre dano psíquico = 3 dados de Inspiração e fica atordoado até o fim do próximo turno dele.', save: 'int', roll: { times: 3, kind: 'dano', type: 'psíquico' } },
];

export const taleOf = (n: number | null | undefined) => TALES.find((t) => t.n === n);

/** Fórmula de dados de um conto para este bardo (ex.: "2d10 + 3"). */
export function taleFormula(tale: Tale, st: Pick<BardState, 'die' | 'chaMod' | 'level'>): { count: number; die: number; flat: number } | null {
  if (!tale.roll) return null;
  const flat = (tale.roll.cha ? st.chaMod : 0) + (tale.roll.level ? st.level : 0);
  return { count: tale.roll.times, die: st.die, flat };
}

/**
 * Contos que saíram nos dados de Inspiração. Conexão Mística (14º): rola duas
 * vezes e escolhe; se os dois derem igual, escolhe qualquer conto da tabela.
 */
export function taleOptions(rolls: number[], mystical: boolean): { options: number[]; any: boolean } {
  const [a, b] = rolls;
  if (!mystical || b === undefined) return { options: [a], any: false };
  if (a === b) return { options: TALES.map((t) => t.n), any: true };
  return { options: [a, b].sort((x, y) => x - y), any: false };
}
