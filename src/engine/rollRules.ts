import { subclassOf } from './characterClasses';
import type { Character } from '@/types/character';
import type { AbilityKey, SkillKey } from '@/types/dnd';
import { levelIn } from './damageExtras';
import { effectiveAbilities } from './levelUp';

/**
 * Regras de classe que mudam um teste ou salvaguarda d20 sozinhas (PHB 2014):
 * · Fúria (Bárbaro): vantagem em testes e salvaguardas de FOR enquanto dura.
 * · Sentido de Perigo (Bárbaro 2º): vantagem em salvaguardas de DES contra o
 *   que você vê — some se estiver cego, surdo ou incapacitado.
 * · Força Indomável (Bárbaro 18º): teste de FOR nunca abaixo do valor de FOR.
 * · Talento Confiável (Ladino 11º): em teste com proficiência, d20 de 9 ou menos conta como 10.
 * · Língua de Prata (Bardo da Eloquência 3º): o mesmo em Persuasão e Enganação, com ou sem proficiência.
 * · Esquivar (Defesa Paciente): vantagem em salvaguardas de DES até o seu próximo turno.
 * · Furtividade Suprema (Ladrão 9º): vantagem em Furtividade se andou no máximo metade do deslocamento.
 * · Poder do Gigante (Cavaleiro Rúnico): vantagem em FOR; Canção da Lâmina: vantagem em Acrobacia.
 */
export interface RollRule {
  advantage: boolean;
  /** Por que a ficha deu vantagem (vai no rótulo da rolagem). */
  sources: string[];
  /** Total mínimo do teste (Força Indomável). */
  floor?: { value: number; source: string };
  /** Menor valor que o d20 conta (Talento Confiável). */
  d20Min?: { value: number; source: string };
}

export interface RollContext {
  skill?: SkillKey;
  /** O teste soma a proficiência (perícia ou ferramenta treinada). */
  proficient?: boolean;
  /** Deslocamento do herói (Furtividade Suprema compara com o que já andou). */
  speed?: number;
}

const BLOCKS_DANGER = ['Cego', 'Surdo', 'Incapacitado', 'Atordoado', 'Paralisado', 'Inconsciente', 'Petrificado'];

export function rollRule(char: Character, kind: 'check' | 'save', ability: AbilityKey, ctx: RollContext = {}): RollRule {
  const sources: string[] = [];
  const raging = (char.combat?.marks ?? []).includes('rage');
  const barb = levelIn(char, 'barbarian');
  if (raging && ability === 'str') sources.push('Fúria');
  // Poder do Gigante (Cavaleiro Rúnico): vantagem em testes e salvaguardas de FOR
  if ((char.combat?.marks ?? []).includes('giantsMight') && ability === 'str') sources.push('Poder do Gigante');
  // Canção da Lâmina (Cantor da Lâmina): vantagem em Acrobacia
  if (kind === 'check' && ctx.skill === 'acrobatics' && (char.combat?.marks ?? []).includes('bladesong')) sources.push('Canção da Lâmina');
  if (kind === 'save' && ability === 'dex' && barb >= 2 && !(char.combat?.conditions ?? []).some((c) => BLOCKS_DANGER.includes(c))) {
    sources.push('Sentido de Perigo');
  }
  // Esquivar (Defesa Paciente do Monge ou a ação comum): vantagem em salvaguardas de DES até o próximo turno
  if (kind === 'save' && ability === 'dex' && (char.combat?.marks ?? []).includes('dodge') && !sources.includes('Sentido de Perigo')) sources.push('Esquivar');
  const rogue = levelIn(char, 'rogue');
  if (kind === 'check' && ctx.skill === 'stealth' && subclassOf(char, 'rogue') === 'thief' && rogue >= 9 && ctx.speed && (char.combat?.moveUsed ?? 0) <= ctx.speed / 2) {
    sources.push('Furtividade Suprema');
  }
  // Olhar Firme (Inquisitivo 9º): vantagem em Percepção e Investigação se andou no máximo metade
  if (kind === 'check' && (ctx.skill === 'perception' || ctx.skill === 'investigation') && subclassOf(char, 'rogue') === 'inquisitive' && rogue >= 9 && ctx.speed && (char.combat?.moveUsed ?? 0) <= ctx.speed / 2) {
    sources.push('Olhar Firme');
  }
  const floor = kind === 'check' && ability === 'str' && barb >= 18 ? { value: effectiveAbilities(char).str, source: 'Força Indomável' } : undefined;
  // Língua de Prata (Colégio da Eloquência 3º): Persuasão e Enganação nunca abaixo de 10 no d20
  const silver = kind === 'check' && (ctx.skill === 'persuasion' || ctx.skill === 'deception') && subclassOf(char, 'bard') === 'eloquence' && levelIn(char, 'bard') >= 3;
  // Ouvido para Mentiras (Inquisitivo 3º): Intuição para perceber mentira — d20 de 7 ou menos conta como 8
  const earDeceit = kind === 'check' && ctx.skill === 'insight' && subclassOf(char, 'rogue') === 'inquisitive' && rogue >= 3;
  const d20Min = kind === 'check' && ctx.proficient && rogue >= 11 ? { value: 10, source: 'Talento Confiável' } : silver ? { value: 10, source: 'Língua de Prata' } : earDeceit ? { value: 8, source: 'Ouvido para Mentiras' } : undefined;
  return { advantage: sources.length > 0, sources, floor, d20Min };
}
