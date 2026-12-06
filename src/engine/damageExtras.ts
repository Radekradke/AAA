import { subclassOf } from '@/engine/characterClasses';
import type { Character } from '@/types/character';
import type { DerivedAttack } from './dndRules';
import { roll, appendDice } from './dice';
import type { RollResult } from './dice';
import { rollDamage } from './combat';
import { grantedSpells, syncSpellSlots, knownSpellIds } from './spellcasting';
import { bonusSpellIds } from './classChoices';
import { currentAbilities as effectiveAbilities } from './currentAbilities';
import { inspirationDie, psychicBladeDice } from './bard';
import { characterResources } from './classResources';
import { proficiencyBonus } from './modifiers';
import type { FlourishId } from './bard';

/**
 * Dano extra somado no acerto — PHB 2014:
 * · Ataque Furtivo (Ladino): ⌈nível/2⌉d6, 1× por turno, arma de acuidade ou à distância.
 * · Destruição Divina (Paladino 2º): gasta um espaço — 2d8 +1d8 por círculo acima
 *   do 1º (máx. 5d8), +1d8 contra morto-vivo/corruptor. Só corpo a corpo com arma.
 * · Destruição Divina Aprimorada (Paladino 11º): +1d8 radiante em todo acerto corpo a corpo com arma.
 * · Bruxaria: +1d6 necrótico em todo acerto (qualquer ataque, inclusive magia).
 * · Marca do Caçador: +1d6 em todo acerto com arma.
 * · Fúria (Bárbaro): +2/+3/+4 no dano corpo a corpo com FOR.
 * · Lâminas Psíquicas (Bardo dos Sussurros 3º): gasta 1 Inspiração, +2d6/3d6/5d6/8d6 psíquico, 1× por turno.
 * · Floreio de Lâmina (Bardo das Espadas 3º): gasta 1 Inspiração (ou d6 no 14º) e soma o número ao dano, 1× por turno.
 * · Fúria Divina (Fanático 3º): em Fúria, 1d6 + metade do nível no 1º acerto com arma de cada turno.
 * · Emboscada Temível (Perseguidor Sombrio 3º): +1d8 no ataque extra do 1º turno.
 * · Poder do Gigante (Cavaleiro Rúnico 3º): +1d6/1d8/1d10 1× por turno; Runa do Fogo: +2d6 de fogo ao invocar.
 * · Maldição da Lâmina (Lâmina Maldita 1º): + proficiência no dano contra o alvo.
 * · Golpe Hábil (Kensei 6º): 1 ki, + dado de artes marciais 1× por turno; Tiro do Kensei: +1d4 à distância.
 * · Canção da Vitória (Cantor da Lâmina 14º): + INT no dano corpo a corpo durante a Canção da Lâmina.
 * · Guerreiro Planar (Andarilho do Horizonte 3º): +1d8 de energia (2d8 no 11º) no próximo acerto do turno.
 * · Presa do Matador (Matador de Monstros 3º): +1d6 no 1º acerto de cada turno contra a presa.
 * No crítico, TODOS os dados dobram (os bônus fixos não).
 */
export type MarkId = 'hex' | 'huntersMark' | 'rage' | 'frenzy' | 'reckless' | 'assassinate' | 'dodge' | 'sacredWeapon' | 'vow' | 'camouflage' | 'draconicWard' | 'arcaneWard' | 'overchannel' | 'bladesong' | 'agileParry' | 'hexCurse' | 'conqueror' | 'giantsMight' | 'kenseiShot' | 'insightful' | 'deadEyeTarget' | 'planarWarrior' | 'slayersPrey';

export interface ExtraDice {
  count: number;
  die: number;
  type: string;
  source: string;
}

export function levelIn(char: Character, classId: string): number {
  return char.classLevels?.find((c) => c.classId === classId)?.level ?? (char.classId === classId ? char.level : 0);
}

/** Tipo de dano do Golpe Divino por domínio (8º: 1d8; 14º: 2d8), 1× por turno. */
const STRIKE_TYPE: Record<string, string> = {
  life: 'radiante',
  war: 'da arma',
  nature: 'frio, fogo ou elétrico',
  tempest: 'trovejante',
  trickery: 'veneno',
  forge: 'fogo',
};

export function divineStrike(char: Character): { dice: number; type: string } | null {
  const lv = levelIn(char, 'cleric');
  const sub = subclassOf(char, 'cleric');
  const type = sub ? STRIKE_TYPE[sub] : undefined;
  if (lv < 8 || !type) return null;
  return { dice: lv >= 14 ? 2 : 1, type };
}

export const sneakDice = (rogueLevel: number) => Math.ceil(rogueLevel / 2);
export const rageBonus = (barbLevel: number) => (barbLevel >= 16 ? 4 : barbLevel >= 9 ? 3 : 2);
/** Dados de Destruição Divina: 2d8 no 1º círculo, +1d8 por círculo, teto 5d8; +1d8 vs morto-vivo/corruptor. */
export const smiteDice = (slotLevel: number, undead = false) => Math.min(5, 1 + slotLevel) + (undead ? 1 : 0);

export function knowsSpell(char: Character, spellId: string): boolean {
  return (
    knownSpellIds(char).has(spellId) ||
    grantedSpells(char).some((g) => g.id === spellId) ||
    bonusSpellIds(char).has(spellId)
  );
}

export function hasMark(char: Character, mark: MarkId): boolean {
  return (char.combat.marks ?? []).includes(mark);
}

/** O que esta ficha PODE somar neste ataque (o jogador liga/desliga na hora). */
export interface ExtrasAvailable {
  sneak: { dice: number; used: boolean } | null;
  smite: { slots: { lv: number; left: number }[] } | null;
  improvedSmite: boolean;
  hex: boolean;
  huntersMark: boolean;
  rage: { bonus: number } | null;
  /** Bebedor de Vida (invocação, Pacto da Lâmina): +CAR necrótico com a arma de pacto. */
  lifedrinker: { bonus: number } | null;
  /** Golpe Divino (Clérigo 8º/14º): +1d8/2d8 num acerto com arma, 1× por turno. */
  divineStrike: { dice: number; type: string; used: boolean } | null;
  /** Matador de Colossos (Caçador 3º): +1d8 contra alvo já ferido, 1× por turno. */
  colossus: { used: boolean } | null;
  /** Matador de Inimigos (Patrulheiro 20º): + SAB contra inimigo favorito, 1× por turno. */
  foeSlayer: { bonus: number; used: boolean } | null;
  /** Lâminas Psíquicas (Sussurros 3º): gasta Inspiração, 1× por turno. */
  psychicBlades: { dice: number; left: number; used: boolean } | null;
  /** Floreio de Lâmina (Espadas 3º): dado de Inspiração (ou d6 grátis no 14º), 1× por turno. */
  flourish: { die: number; left: number; master: boolean; used: boolean } | null;
  /** Fúria Divina (Fanático 3º): em Fúria, 1d6 + metade do nível, 1× por turno. */
  divineFury: { flat: number; used: boolean } | null;
  /** Emboscada Temível (Perseguidor Sombrio 3º): +1d8 no ataque extra do 1º turno. */
  dreadAmbusher: { used: boolean } | null;
  /** Poder do Gigante (Cavaleiro Rúnico): dado extra 1× por turno enquanto ativo. */
  giantsMight: { die: number; used: boolean } | null;
  /** Runa do Fogo: usos para invocar no acerto (+2d6 de fogo e salvaguarda de FOR). */
  fireRune: { left: number; dc: number } | null;
  /** Maldição da Lâmina: + proficiência contra o alvo amaldiçoado. */
  hexCurse: { bonus: number } | null;
  /** Golpe Hábil (Kensei 6º): 1 ki, + dado de artes marciais, 1× por turno. */
  deftStrike: { die: number; ki: number; used: boolean } | null;
  /** Tiro do Kensei: +1d4 à distância com arma kensei neste turno. */
  kenseiShot: boolean;
  /** Canção da Vitória (Cantor da Lâmina 14º): + INT no dano corpo a corpo. */
  songOfVictory: { bonus: number } | null;
  /** Mirar (Dead Eye, homebrew): contra o Alvo Observado, a DES soma de novo no dano à distância. */
  deadEye: { bonus: number } | null;
  /** Guerreiro Planar (Andarilho do Horizonte): +1d8/2d8 de energia no próximo acerto, depois some. */
  planarWarrior: { dice: number } | null;
  /** Presa do Matador (Matador de Monstros): +1d6 no 1º acerto de cada turno contra a presa. */
  slayersPrey: { used: boolean } | null;
}

export function weaponExtras(char: Character, atk: DerivedAttack): ExtrasAvailable {
  const rogue = levelIn(char, 'rogue');
  const paladin = levelIn(char, 'paladin');
  const barb = levelIn(char, 'barbarian');
  const strike = divineStrike(char);
  const ranger = levelIn(char, 'ranger');
  const bard = levelIn(char, 'bard');
  const college = bard >= 3 ? subclassOf(char, 'bard') : null;
  const fighter = levelIn(char, 'fighter');
  const runeKnight = fighter >= 3 && subclassOf(char, 'fighter') === 'runeknight';
  const monk = levelIn(char, 'monk');
  const melee = (atk.range ?? 'melee') === 'melee';
  const slots = syncSpellSlots(char);
  const openSlots = Object.entries(slots)
    .map(([lv, s]) => ({ lv: Number(lv), left: s.max - s.used }))
    .filter((s) => s.left > 0)
    .sort((a, b) => a.lv - b.lv);
  return {
    sneak: rogue >= 1 && atk.weapon && (atk.finesse || atk.range === 'ranged')
      ? { dice: sneakDice(rogue) + (rogue >= 17 && subclassOf(char, 'rogue') === 'inquisitive' && hasMark(char, 'insightful') ? 3 : 0), used: !!char.combat.turn.sneak }
      : null,
    smite: paladin >= 2 && atk.weapon && melee ? { slots: openSlots } : null,
    improvedSmite: paladin >= 11 && !!atk.weapon && melee,
    hex: knowsSpell(char, 'phb-hex') || hasMark(char, 'hex'),
    huntersMark: !!atk.weapon && (knowsSpell(char, 'phb-hunters-mark') || hasMark(char, 'huntersMark')),
    rage: barb >= 1 && melee && atk.ability === 'str' ? { bonus: rageBonus(barb) } : null,
    colossus: atk.weapon && subclassOf(char, 'ranger') === 'hunter' && ranger >= 3 && char.choices?.['ranger.hunterPrey']?.[0] === 'colossus' ? { used: !!char.combat.turn.colossus } : null,
    foeSlayer: atk.weapon && ranger >= 20 ? { bonus: Math.max(0, Math.floor((effectiveAbilities(char).wis - 10) / 2)), used: !!char.combat.turn.foeSlayer } : null,
    divineStrike: atk.weapon && strike ? { ...strike, type: strike.type === 'da arma' ? atk.damageType : strike.type, used: !!char.combat.turn.divineStrike } : null,
    lifedrinker: !!atk.weapon && melee && (char.choices?.['warlock.invocation'] ?? []).includes('lifedrinker')
      ? { bonus: Math.max(1, Math.floor((effectiveAbilities(char).cha - 10) / 2)) }
      : null,
    psychicBlades: atk.weapon && bard >= 3 && college === 'whispers' ? { dice: psychicBladeDice(bard), left: inspirationLeft(char), used: !!char.combat.turn.psychicBlades } : null,
    flourish: atk.weapon && bard >= 3 && college === 'swords' ? { die: inspirationDie(bard), left: inspirationLeft(char), master: bard >= 14, used: !!char.combat.turn.flourish } : null,
    divineFury: atk.weapon && barb >= 3 && subclassOf(char, 'barbarian') === 'zealot' && hasMark(char, 'rage') ? { flat: Math.floor(barb / 2), used: !!char.combat.turn.divineFury } : null,
    dreadAmbusher: atk.weapon && ranger >= 3 && subclassOf(char, 'ranger') === 'gloomstalker' ? { used: !!char.combat.turn.dreadAmbusher } : null,
    giantsMight: runeKnight && hasMark(char, 'giantsMight') ? { die: fighter >= 18 ? 10 : fighter >= 10 ? 8 : 6, used: !!char.combat.turn.giantsMight } : null,
    fireRune: atk.weapon && runeKnight && (char.choices?.['fighter.runes'] ?? []).includes('fire') ? { left: resLeft(char, 'rune-fire'), dc: 8 + proficiencyBonus(char.level) + mod(effectiveAbilities(char).con) } : null,
    hexCurse: hasMark(char, 'hexCurse') && subclassOf(char, 'warlock') === 'hexblade' ? { bonus: proficiencyBonus(char.level) } : null,
    deftStrike: atk.kensei && monk >= 6 ? { die: monk >= 17 ? 10 : monk >= 11 ? 8 : monk >= 5 ? 6 : 4, ki: resLeft(char, 'ki'), used: !!char.combat.turn.deftStrike } : null,
    kenseiShot: !!atk.kensei && atk.range === 'ranged' && hasMark(char, 'kenseiShot'),
    deadEye: atk.weapon && !melee && rogue >= 3 && subclassOf(char, 'rogue') === 'deadeye' && hasMark(char, 'deadEyeTarget') ? { bonus: Math.max(0, mod(effectiveAbilities(char).dex)) } : null,
    planarWarrior: atk.weapon && ranger >= 3 && subclassOf(char, 'ranger') === 'horizonwalker' && hasMark(char, 'planarWarrior') ? { dice: ranger >= 11 ? 2 : 1 } : null,
    slayersPrey: atk.weapon && ranger >= 3 && subclassOf(char, 'ranger') === 'monsterslayer' && hasMark(char, 'slayersPrey') ? { used: !!char.combat.turn.slayersPrey } : null,
    songOfVictory: atk.weapon && melee && levelIn(char, 'wizard') >= 14 && subclassOf(char, 'wizard') === 'bladesinging' && hasMark(char, 'bladesong') ? { bonus: Math.max(1, mod(effectiveAbilities(char).int)) } : null,
  };
}

const mod = (score: number) => Math.floor((score - 10) / 2);

/** Usos que sobram de um recurso de classe (cheio quando a ficha ainda não registrou gasto). */
function resLeft(char: Character, id: string): number {
  const max = characterResources(char).find((r) => r.id === id)?.max ?? 0;
  return Math.min(max, char.combat.resources?.[id] ?? max);
}

/** Inspirações de Bardo que sobram (cheio quando a ficha ainda não registrou gasto). */
function inspirationLeft(char: Character): number {
  const max = characterResources(char).find((r) => r.id === 'inspiration')?.max ?? 0;
  return Math.min(max, char.combat.resources?.inspiration ?? max);
}

export interface ExtrasChoice {
  crit?: boolean;
  versatile?: boolean;
  sneak?: boolean;
  /** Círculo gasto na Destruição Divina (0/undefined = não usar). */
  smiteLevel?: number;
  smiteUndead?: boolean;
  /** Este ataque é com a arma de pacto (Bebedor de Vida soma). */
  lifedrinker?: boolean;
  /** Manobra do Mestre de Batalha que soma o dado de superioridade ao dano. */
  maneuver?: { id: string; label: string; die: number };
  /** Golpe poderoso (Mestre em Armas Grandes / Atirador de Elite): +10 no dano. */
  power?: boolean;
  /** Golpe Divino neste acerto (1× por turno). */
  divineStrike?: boolean;
  /** Matador de Colossos: o alvo já estava ferido. */
  colossus?: boolean;
  /** Matador de Inimigos: o alvo é um inimigo favorito. */
  foeSlayer?: boolean;
  /** Lâminas Psíquicas neste acerto (gasta 1 Inspiração). */
  psychicBlades?: boolean;
  /** Floreio de Lâmina: qual e o número já rolado (soma ao dano; não dobra no crítico). */
  flourish?: { id: FlourishId; label: string; value: number; free: boolean };
  divineFury?: boolean;
  dreadAmbusher?: boolean;
  giantsMight?: boolean;
  /** Invocar a Runa do Fogo neste acerto (gasta o uso). */
  fireRune?: boolean;
  /** Golpe Hábil neste acerto (gasta 1 ki). */
  deftStrike?: boolean;
  /** Presa do Matador: este acerto é contra a presa (1× por turno). */
  slayersPrey?: boolean;
}

/** Dados extras e bônus fixo que valem para este acerto. */
export function resolveExtras(char: Character, atk: DerivedAttack, avail: ExtrasAvailable, choice: ExtrasChoice): { dice: ExtraDice[]; flat: number; flatSource: string | null } {
  const dice: ExtraDice[] = [];
  if (avail.sneak && choice.sneak && !avail.sneak.used) dice.push({ count: avail.sneak.dice, die: 6, type: atk.damageType, source: 'Ataque Furtivo' });
  if (avail.smite && choice.smiteLevel) dice.push({ count: smiteDice(choice.smiteLevel, choice.smiteUndead), die: 8, type: 'radiante', source: 'Destruição Divina' });
  if (avail.improvedSmite) dice.push({ count: 1, die: 8, type: 'radiante', source: 'Destruição Divina Aprimorada' });
  if (avail.hex && hasMark(char, 'hex')) dice.push({ count: 1, die: 6, type: 'necrótico', source: 'Bruxaria' });
  if (avail.huntersMark && hasMark(char, 'huntersMark')) dice.push({ count: 1, die: 6, type: atk.damageType, source: 'Marca do Caçador' });
  if (avail.divineStrike && choice.divineStrike && !avail.divineStrike.used) dice.push({ count: avail.divineStrike.dice, die: 8, type: avail.divineStrike.type, source: 'Golpe Divino' });
  if (avail.colossus && choice.colossus && !avail.colossus.used) dice.push({ count: 1, die: 8, type: atk.damageType, source: 'Matador de Colossos' });
  if (choice.maneuver) dice.push({ count: 1, die: choice.maneuver.die, type: atk.damageType, source: choice.maneuver.label });
  if (avail.psychicBlades && choice.psychicBlades && !avail.psychicBlades.used && avail.psychicBlades.left > 0) dice.push({ count: avail.psychicBlades.dice, die: 6, type: 'psíquico', source: 'Lâminas Psíquicas' });
  if (avail.divineFury && choice.divineFury && !avail.divineFury.used) dice.push({ count: 1, die: 6, type: 'radiante ou necrótico', source: 'Fúria Divina' });
  if (avail.dreadAmbusher && choice.dreadAmbusher && !avail.dreadAmbusher.used) dice.push({ count: 1, die: 8, type: atk.damageType, source: 'Emboscada Temível' });
  if (avail.giantsMight && choice.giantsMight && !avail.giantsMight.used) dice.push({ count: 1, die: avail.giantsMight.die, type: atk.damageType, source: 'Poder do Gigante' });
  if (avail.fireRune && choice.fireRune && avail.fireRune.left > 0) dice.push({ count: 2, die: 6, type: 'fogo', source: 'Runa do Fogo' });
  if (avail.deftStrike && choice.deftStrike && !avail.deftStrike.used && avail.deftStrike.ki > 0) dice.push({ count: 1, die: avail.deftStrike.die, type: atk.damageType, source: 'Golpe Hábil' });
  if (avail.kenseiShot) dice.push({ count: 1, die: 4, type: atk.damageType, source: 'Tiro do Kensei' });
  if (avail.planarWarrior) dice.push({ count: avail.planarWarrior.dice, die: 8, type: 'energia', source: 'Guerreiro Planar' });
  if (avail.slayersPrey && choice.slayersPrey && !avail.slayersPrey.used) dice.push({ count: 1, die: 6, type: atk.damageType, source: 'Presa do Matador' });
  const rage = avail.rage && hasMark(char, 'rage') ? avail.rage.bonus : 0;
  const life = avail.lifedrinker && choice.lifedrinker ? avail.lifedrinker.bonus : 0;
  const power = atk.powerAttack && choice.power ? 10 : 0;
  const foe = avail.foeSlayer && choice.foeSlayer && !avail.foeSlayer.used ? avail.foeSlayer.bonus : 0;
  // o Floreio soma "o número rolado" (não é dado de dano: não dobra no crítico)
  const flourish = avail.flourish && choice.flourish && !avail.flourish.used ? choice.flourish.value : 0;
  const fury = avail.divineFury && choice.divineFury && !avail.divineFury.used ? avail.divineFury.flat : 0;
  const curse = avail.hexCurse?.bonus ?? 0;
  const victory = avail.songOfVictory?.bonus ?? 0;
  const deadEye = avail.deadEye?.bonus ?? 0;
  const flatSource = [rage ? 'Fúria' : '', life ? `Bebedor de Vida +${life} necrótico` : '', power ? `${atk.powerAttack} +10` : '', foe ? `Matador de Inimigos +${foe}` : '', flourish ? `${choice.flourish!.label} +${flourish}` : '', fury ? `Fúria Divina +${fury}` : '', curse ? `Maldição da Lâmina +${curse}` : '', victory ? `Canção da Vitória +${victory}` : '', deadEye ? `Mirar +${deadEye}` : ''].filter(Boolean).join(' · ') || null;
  return { dice, flat: rage + life + power + foe + flourish + fury + curse + victory + deadEye, flatSource };
}

/** Rola dados extras e junta numa rolagem só (crítico dobra os dados extras). */
export function withExtraDice(base: RollResult, extras: ExtraDice[], crit: boolean, flat = 0, label?: string): RollResult {
  let out: RollResult = { ...base, label: label ?? base.label };
  for (const x of extras) {
    const n = x.count * (crit ? 2 : 1);
    const r = roll(x.die, { count: n });
    out = appendDice(out, r, `${out.expr} + ${n}d${x.die} ${x.type}`);
  }
  if (flat) out = { ...out, total: out.total + flat, modifier: out.modifier + flat, expr: `${out.expr} +${flat}` };
  return out;
}

/** Dano de arma com tudo que foi ligado. */
export function rollWeaponDamage(char: Character, atk: DerivedAttack, avail: ExtrasAvailable, choice: ExtrasChoice): RollResult {
  const crit = !!choice.crit;
  const base = rollDamage(atk, { versatile: choice.versatile, crit });
  const { dice, flat, flatSource } = resolveExtras(char, atk, avail, choice);
  const tags = [crit ? 'crítico' : '', ...dice.map((d) => d.source), flatSource ?? ''].filter(Boolean);
  return withExtraDice(base, dice, crit, flat, `Dano · ${atk.name}${tags.length ? ' · ' + tags.join(' · ') : ''}`);
}
