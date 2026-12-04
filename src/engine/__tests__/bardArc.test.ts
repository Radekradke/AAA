import { describe, expect, it } from 'vitest';
import { createDraftCharacter } from '../characterBuilder';
import { deriveCharacter } from '../dndRules';
import { characterResources } from '../classResources';
import { BARD_COLLEGES, bardState, inspirationDie, mantleTempHp, psychicBladeDice, songOfRestDie, taleFormula, taleOf, taleOptions, TALES } from '../bard';
import { resolveExtras, weaponExtras } from '../damageExtras';
import type { DerivedAttack } from '../dndRules';
import { proficienciesOf } from '../proficiencies';
import { rollRule } from '../rollRules';
import { grantedSpells } from '../spellcasting';
import { applyRest } from '../rest';
import { specsAt } from '../classChoices';
import { availableSubclassesFor, subclassesFor } from '@/data/subclasses';
import { setEnabledPacks } from '@/data/contentPacks';
import { expertiseSlots } from '../levelUp';
import { attacksPerAction } from '../extraAttack';
import { initiativeRules } from '../initiative';
import type { Character } from '@/types/character';

function bard(level: number, subclassId: string | null = null, extra: Partial<Character> = {}): Character {
  const c = createDraftCharacter({ ownerId: 't', name: 'Lírio', classId: 'bard', raceId: 'human' });
  c.level = level;
  c.classLevels = [{ classId: 'bard', level }];
  c.subclassId = subclassId;
  c.baseAbilities = { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 16 };
  c.combat = { ...c.combat, resources: {}, marks: [], conditions: [] };
  return { ...c, ...extra };
}
const st = (c: Character) => {
  const d = deriveCharacter(c);
  return bardState(c, d.proficiency, d.abilities.cha.mod)!;
};
const insp = (c: Character) => characterResources(c).find((r) => r.id === 'inspiration')!;

const res = (c: Character, id: string) => characterResources(c).find((r) => r.id === id);
const rapier = (p: Partial<DerivedAttack> = {}): DerivedAttack => ({
  uid: 'a', name: 'Rapieira', note: '', attackBonus: 5, damageDice: 1, damageDie: 8, damageBonus: 2, damageType: 'perfurante', critMin: 20,
  hitBreakdown: { total: 5, parts: [] }, damageBreakdown: { total: 2, parts: [] }, range: 'melee', ability: 'dex', finesse: true, weapon: true, ...p,
});

describe('Bardo do 1 ao 20 (PHB 2014)', () => {
  it('Inspiração de Bardo: CAR usos, d6 → d8 → d10 → d12 (5º/10º/15º); Fonte de Inspiração no 5º', () => {
    expect([1, 5, 10, 15].map(inspirationDie)).toEqual([6, 8, 10, 12]);
    expect(insp(bard(1)).max).toBe(3);
    expect([insp(bard(4)).recharge, insp(bard(5)).recharge]).toEqual(['long', 'short']);
    expect(st(bard(5)).dc).toBe(8 + 3 + 3);
  });

  it('Pau pra Toda Obra (2º): meia proficiência em perícias sem treino e na iniciativa', () => {
    const d1 = deriveCharacter(bard(1));
    const d2 = deriveCharacter(bard(2));
    const key = d1.skills.find((s) => !s.proficient)!.key;
    const bonus = (d: typeof d1) => d.skills.find((s) => s.key === key)!.bonus;
    expect(bonus(d2) - bonus(d1)).toBe(1);
    expect(d2.initiative - d1.initiative).toBe(1);
    expect(st(bard(9)).jack).toBe(2);
  });

  it('Canção de Descanso d6 → d8 → d10 → d12 (2º/9º/13º/17º)', () => {
    expect([1, 2, 9, 13, 17].map(songOfRestDie)).toEqual([null, 6, 8, 10, 12]);
  });

  it('Aptidão: 2 perícias no 3º e mais 2 no 10º', () => {
    expect([2, 3, 10].map((l) => expertiseSlots(bard(l)))).toEqual([0, 2, 4]);
  });

  it('Contraencanto (6º) e Inspiração Superior (20º: volta 1 ao rolar iniciativa)', () => {
    expect([st(bard(5)).countercharm, st(bard(6)).countercharm]).toEqual([false, true]);
    const empty = bard(20, null, {});
    empty.combat.resources = { inspiration: 0 };
    expect(initiativeRules(empty).refills.map((r) => r.resId)).toContain('inspiration');
  });

  it('Conhecimento: Palavras Cortantes (3º) e Habilidade Incomparável (14º)', () => {
    expect(st(bard(3, 'lore')).cuttingWords).toBe(true);
    expect([st(bard(13, 'lore')).peerless, st(bard(14, 'lore')).peerless]).toEqual([false, true]);
    expect(st(bard(3, 'valor')).cuttingWords).toBe(false);
  });

  it('Bravura: Inspiração de Combate (3º), Ataque Extra (6º) e Magia de Batalha (14º)', () => {
    expect(st(bard(3, 'valor')).combatInspiration).toBe(true);
    expect([attacksPerAction(bard(5, 'valor')).count, attacksPerAction(bard(6, 'valor')).count]).toEqual([1, 2]);
    expect(attacksPerAction(bard(6, 'lore')).count).toBe(1);
    expect(st(bard(14, 'valor')).battleMagic).toBe(true);
  });
});

describe('Os 8 colégios do Bardo (5e 2014: PHB, XGE, TCE, VRGR)', () => {
  it('a lista de subclasses tem os 8 colégios, todos reconhecidos pelo motor', () => {
    expect(subclassesFor('bard').map((s) => s.id).sort()).toEqual([...BARD_COLLEGES].sort());
    for (const id of BARD_COLLEGES) expect(st(bard(3, id)).college).toBe(id);
    expect(st(bard(2, null)).college).toBeNull();
  });

  it('pacotes de conteúdo: só o Livro do Jogador por padrão; cada livro ligado libera os seus colégios; a ficha mantém o dela', () => {
    const ids = () => availableSubclassesFor('bard').map((s) => s.id);
    try {
      setEnabledPacks({});
      expect(ids()).toEqual(['lore', 'valor']);
      expect(availableSubclassesFor('bard', 'spirits').map((s) => s.id)).toEqual(['lore', 'valor', 'spirits']);
      setEnabledPacks({ xge: true });
      expect(ids()).toEqual(['lore', 'valor', 'glamour', 'swords', 'whispers']);
      setEnabledPacks({ tce: true, vrgr: true });
      expect(ids()).toEqual(['lore', 'valor', 'creation', 'eloquence', 'spirits']);
    } finally {
      setEnabledPacks({});
    }
  });

  it('Glamour: Manto de Inspiração (5/8/11/14 PV temp., CAR alvos), Atuação Fascinante, Majestade (6º) e Majestade Inquebrável (14º)', () => {
    expect([3, 5, 10, 15].map(mantleTempHp)).toEqual([5, 8, 11, 14]);
    expect(st(bard(3, 'glamour')).mantle).toEqual({ tempHp: 5, targets: 3 });
    expect(res(bard(3, 'glamour'), 'enthralling')).toMatchObject({ max: 1, recharge: 'short' });
    expect([res(bard(5, 'glamour'), 'majesty'), res(bard(6, 'glamour'), 'majesty')?.recharge]).toEqual([undefined, 'long']);
    expect([res(bard(13, 'glamour'), 'unbreakable'), res(bard(14, 'glamour'), 'unbreakable')?.recharge]).toEqual([undefined, 'short']);
    expect(st(bard(3, 'lore')).mantle).toBeNull();
  });

  it('Espadas: armadura média e cimitarra, estilo Duelo/Duas Armas, Ataque Extra (6º), Floreio de Lâmina e Floreio do Mestre (14º)', () => {
    const p = proficienciesOf(bard(3, 'swords'));
    expect(p.armor.has('média')).toBe(true);
    expect(p.weapons.has('w-scimitar')).toBe(true);
    expect(proficienciesOf(bard(3, 'lore')).armor.has('média')).toBe(false);
    expect(specsAt('bard', 3, 'swords').find((s) => s.key === 'fightingStyle')?.only).toEqual(['dueling', 'twf']);
    expect([attacksPerAction(bard(5, 'swords')).count, attacksPerAction(bard(6, 'swords')).count]).toEqual([1, 2]);
    expect(weaponExtras(bard(3, 'swords'), rapier()).flourish).toEqual({ die: 6, left: 3, master: false, used: false });
    expect(weaponExtras(bard(14, 'swords'), rapier()).flourish?.master).toBe(true);
    expect(weaponExtras(bard(3, 'lore'), rapier()).flourish).toBeNull();
    // o número do floreio soma ao dano e não é dado (não dobra no crítico)
    const c = bard(3, 'swords');
    const out = resolveExtras(c, rapier(), weaponExtras(c, rapier()), { flourish: { id: 'defensive', label: 'Floreio Defensivo', value: 4, free: false }, crit: true });
    expect([out.flat, out.dice.length]).toEqual([4, 0]);
    const used = bard(3, 'swords');
    used.combat.turn = { ...used.combat.turn, flourish: true };
    expect(resolveExtras(used, rapier(), weaponExtras(used, rapier()), { flourish: { id: 'mobile', label: 'Floreio Móvel', value: 4, free: false } }).flat).toBe(0);
  });

  it('Sussurros: Lâminas Psíquicas 2d6 → 3d6 → 5d6 → 8d6, gastam Inspiração, 1× por turno; usos por descanso', () => {
    expect([3, 5, 10, 15].map(psychicBladeDice)).toEqual([2, 3, 5, 8]);
    const c = bard(5, 'whispers');
    const av = weaponExtras(c, rapier());
    expect(av.psychicBlades).toEqual({ dice: 3, left: 3, used: false });
    expect(resolveExtras(c, rapier(), av, { psychicBlades: true }).dice).toEqual([{ count: 3, die: 6, type: 'psíquico', source: 'Lâminas Psíquicas' }]);
    const empty = bard(5, 'whispers');
    empty.combat.resources = { inspiration: 0 };
    expect(resolveExtras(empty, rapier(), weaponExtras(empty, rapier()), { psychicBlades: true }).dice).toEqual([]);
    expect(weaponExtras(c, rapier({ weapon: false })).psychicBlades).toBeNull();
    expect(res(bard(3, 'whispers'), 'wordsTerror')?.recharge).toBe('short');
    expect(res(bard(6, 'whispers'), 'mantleWhispers')?.recharge).toBe('short');
    expect(res(bard(14, 'whispers'), 'shadowLore')?.recharge).toBe('long');
  });

  it('Criação: Atuação da Criação (20 po × nível, tamanho e duração), Atuação Animadora (6º) e Crescendo Criativo (14º)', () => {
    expect(st(bard(3, 'creation')).creation).toMatchObject({ gp: 60, size: 'Médio', hours: 2, items: 1, left: 1 });
    expect(st(bard(6, 'creation')).creation).toMatchObject({ gp: 120, size: 'Grande', hours: 3 });
    expect(st(bard(14, 'creation')).creation).toMatchObject({ size: 'Enorme', items: 3 });
    expect(st(bard(6, 'creation')).animating).toMatchObject({ hp: 40, attack: 6, slam: '1d10 + 3 energia' });
    expect(st(bard(5, 'creation')).animating).toBeNull();
    expect(st(bard(3, 'creation')).mote).toBe(true);
  });

  it('Eloquência: Língua de Prata (d20 mínimo 10 em Persuasão/Enganação), Palavras Perturbadoras, Fala Universal e Inspiração Contagiante', () => {
    const c = bard(3, 'eloquence');
    expect(rollRule(c, 'check', 'cha', { skill: 'persuasion' }).d20Min).toEqual({ value: 10, source: 'Língua de Prata' });
    expect(rollRule(c, 'check', 'cha', { skill: 'deception', proficient: false }).d20Min?.value).toBe(10);
    expect(rollRule(c, 'check', 'cha', { skill: 'intimidation' }).d20Min).toBeUndefined();
    expect(rollRule(bard(3, 'lore'), 'check', 'cha', { skill: 'persuasion' }).d20Min).toBeUndefined();
    expect(st(c).unsettling).toBe(true);
    expect([st(bard(5, 'eloquence')).unfailing, st(bard(6, 'eloquence')).unfailing]).toEqual([false, true]);
    expect(st(bard(6, 'eloquence')).universalSpeech).toMatchObject({ targets: 3, left: 1, max: 1 });
    expect(res(bard(14, 'eloquence'), 'infectious')).toMatchObject({ max: 3, recharge: 'long' });
  });

  it('Espíritos: orientação concedida, Contos do Além (tabela d6 → d12), Conexão Mística (14º) e o conto some no descanso', () => {
    expect(grantedSpells(bard(3, 'spirits')).map((g) => g.id)).toContain('sp-orientacao');
    expect(grantedSpells(bard(3, 'lore')).map((g) => g.id)).not.toContain('sp-orientacao');
    expect(TALES.map((t) => t.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(taleOptions([4], false)).toEqual({ options: [4], any: false });
    expect(taleOptions([9, 2], true)).toEqual({ options: [2, 9], any: false });
    expect(taleOptions([5, 5], true).any).toBe(true);
    expect(taleOptions([5, 5], true).options).toHaveLength(12);
    const s3 = st(bard(3, 'spirits'));
    expect(taleFormula(taleOf(2)!, s3)).toEqual({ count: 2, die: 6, flat: 3 });
    expect(taleFormula(taleOf(6)!, s3)).toEqual({ count: 1, die: 6, flat: 3 });
    expect(taleFormula(taleOf(4)!, s3)).toBeNull();
    expect([st(bard(13, 'spirits')).mysticalConnection, st(bard(14, 'spirits')).mysticalConnection]).toEqual([false, true]);
    expect(res(bard(6, 'spirits'), 'spiritSession')?.recharge).toBe('long');
    const c = bard(3, 'spirits');
    c.combat.resources = { spiritTale: 7 };
    expect(st(c).tale).toBe(7);
    applyRest(c, 'short');
    expect(st(c).tale).toBeNull();
  });
});
