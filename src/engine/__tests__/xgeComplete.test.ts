import { describe, expect, it } from 'vitest';
import { createDraftCharacter } from '../characterBuilder';
import { deriveCharacter } from '../dndRules';
import { characterResources } from '../classResources';
import { weaponExtras, resolveExtras } from '../damageExtras';
import { grantedSpells, expandedSpellIds } from '../spellcasting';
import { specsAt } from '../classChoices';
import { clericState, potentSpellcasting } from '../cleric';
import { paladinState } from '../paladin';
import { subclassPanels } from '../subclassActions';
import { availableSubclassesFor, getSubclass, SUBCLASSES } from '@/data/subclasses';
import { SUBCLASS_EN } from '@/data/ddbNames';
import { setEnabledPacks } from '@/data/contentPacks';
import { DOMAIN_SPELLS, OATH_SPELLS, PATRON_SPELLS, RANGER_SUBCLASS_SPELLS } from '@/data/subclassSpells';
import { SPELL_BY_ID } from '@/data/spells';
import { featureInfo } from '@/data/featureInfo';
import type { Character, InventoryItem } from '@/types/character';
import type { AbilityKey } from '@/types/dnd';

const STATS: Record<AbilityKey, number> = { str: 14, dex: 16, con: 14, int: 14, wis: 14, cha: 16 };

function hero(classId: string, level: number, subclassId: string, extra: Partial<Character> = {}): Character {
  const c = createDraftCharacter({ ownerId: 't', name: 'Teste', classId, raceId: 'human' });
  c.level = level;
  c.classLevels = [{ classId, level }];
  c.subclassId = subclassId;
  c.baseAbilities = { ...STATS };
  c.combat = { ...c.combat, resources: {}, marks: [], conditions: [], turn: { action: false, bonus: false, reaction: false } };
  return { ...c, ...extra };
}

const weapon = (uid: string, itemId: string, name: string, w: Record<string, unknown>): InventoryItem =>
  ({
    uid, itemId, name, category: 'weapon', note: '', rarity: 'comum', weight: 1, quantity: 1, favorite: false, attuned: false,
    weapon: { damageDice: 1, type: 'martial', range: 'melee', properties: [], ...w },
  }) as unknown as InventoryItem;
const LONGSWORD = weapon('l1', 'w-longsword', 'Espada Longa', { damageDie: 8, damageType: 'cortante', versatileDie: 10 });
const LONGBOW = weapon('b1', 'w-longbow', 'Arco Longo', { damageDie: 8, damageType: 'perfurante', range: 'ranged', properties: ['Munição', 'Pesada', 'Duas mãos'] });
const armed = (it: InventoryItem, slot: 'mainHand' | 'ranged' = 'mainHand') => ({
  inventory: [it],
  equipped: { armor: null, shield: null, mainHand: slot === 'mainHand' ? it.uid : null, offHand: null, ranged: slot === 'ranged' ? it.uid : null },
});
const res = (c: Character, id: string) => characterResources(c).find((r) => r.id === id);
const atkOf = (c: Character, uid: string) => deriveCharacter(c).attacks.find((a) => a.uid === uid)!;
const marked = (c: Character, ...marks: NonNullable<Character['combat']['marks']>) => ({ ...c, combat: { ...c.combat, marks } });


const XGE_REST = ['ancestral', 'stormherald', 'grave', 'shepherd', 'arcanearcher', 'cavalier', 'drunken', 'sunsoul', 'redemption', 'horizonwalker', 'monsterslayer', 'shadowmagic', 'celestial'];
const panel = (c: Character, id: string) => subclassPanels(c, deriveCharacter(c)).find((p) => p.id === id)!;
const withChoices = (c: Character, choices: Record<string, string[]>) => ({ ...c, choices: { ...(c.choices ?? {}), ...choices } });
const resistOf = (c: Character) => deriveCharacter(c).resistances.map((r) => r.value);

describe('Xanathar completo: as 13 subclasses que faltavam', () => {
  it('o livro tem as 31 subclasses, todas marcadas XGE e só com o pacote ligado', () => {
    expect(SUBCLASSES.filter((s) => s.source === 'XGE')).toHaveLength(31);
    try {
      setEnabledPacks({});
      for (const id of XGE_REST) expect(availableSubclassesFor(getSubclass(id)!.classId).map((s) => s.id)).not.toContain(id);
      setEnabledPacks({ xge: true });
      for (const id of XGE_REST) expect(availableSubclassesFor(getSubclass(id)!.classId).map((s) => s.id), id).toContain(id);
    } finally {
      setEnabledPacks({});
    }
  });

  it('cada uma tem painel na aba Combate, explicação em toda característica e nome do D&D Beyond', () => {
    const start: Record<string, number> = { cleric: 1, sorcerer: 1, warlock: 1, druid: 2 };
    for (const id of XGE_REST) {
      const sub = getSubclass(id)!;
      expect(panel(hero(sub.classId, start[sub.classId] ?? 3, id), id), id).toBeTruthy();
      for (const names of Object.values(sub.features)) for (const n of names) expect(featureInfo(n), n).toBeTruthy();
      expect(Object.values(SUBCLASS_EN), id).toContain(id);
    }
  });

  it('magias de domínio, juramento, patrulheiro e patrono existem na biblioteca', () => {
    const ids = [DOMAIN_SPELLS.grave, OATH_SPELLS.redemption, RANGER_SUBCLASS_SPELLS.horizonwalker, RANGER_SUBCLASS_SPELLS.monsterslayer, PATRON_SPELLS.celestial].flatMap((t) => Object.values(t).flat());
    expect(ids.filter((id) => !SPELL_BY_ID[id])).toEqual([]);
    expect(ids).toHaveLength(10 + 10 + 5 + 5 + 10);
  });

  it('Guardião Ancestral: Escudo Espiritual 2d6→4d6 só em Fúria; Consultar os Espíritos no 10º', () => {
    expect(panel(hero('barbarian', 3, 'ancestral'), 'ancestral').actions).toEqual([]);
    const shield = (lv: number, rage: boolean) => {
      const c = hero('barbarian', lv, 'ancestral');
      return panel(rage ? marked(c, 'rage') : c, 'ancestral').actions.find((a) => a.key === 'spiritShield')!;
    };
    expect(shield(6, false).disabled).toBe(true);
    expect(shield(6, true)).toMatchObject({ disabled: false, turn: 'reaction', roll: { count: 2, die: 6 } });
    expect(shield(14, true).roll?.count).toBe(4);
    expect(res(hero('barbarian', 10, 'ancestral'), 'consultSpirits')).toMatchObject({ max: 1, recharge: 'short' });
  });

  it('Arauto da Tempestade: aura escolhida na aba Evoluir, dano/PV temp. por nível e resistência no 6º', () => {
    expect(specsAt('barbarian', 3, 'stormherald').map((s) => s.key)).toContain('stormAura');
    const sea = withChoices(hero('barbarian', 10, 'stormherald'), { 'barbarian.stormAura': ['sea'] });
    const a = panel(marked(sea, 'rage'), 'stormherald').actions[0];
    expect(a).toMatchObject({ key: 'auraSea', turn: 'bonus', roll: { count: 2, die: 6 } });
    expect(resistOf(sea)).toContain('elétrico');
    const tundra = withChoices(hero('barbarian', 5, 'stormherald'), { 'barbarian.stormAura': ['tundra'] });
    expect(panel(marked(tundra, 'rage'), 'stormherald').actions[0].temp).toBe(3);
    expect(resistOf(tundra)).not.toContain('frio');
    expect(panel(hero('barbarian', 3, 'stormherald'), 'stormherald').head).toMatch(/Evoluir/);
  });

  it('Sepultura: magias, Caminho para a Sepultura, Olhos/Sentinela por SAB e Conjuração Potente', () => {
    const c = hero('cleric', 8, 'grave');
    expect(grantedSpells(hero('cleric', 1, 'grave')).map((g) => g.id)).toEqual(['sp-perdicao', 'phb-false-life']);
    expect(clericState(c, 3, 2)!.channels.map((ch) => ch.id)).toContain('pathGrave');
    expect(res(c, 'eyesGrave')?.max).toBe(2);
    expect(res(c, 'sentinelDoor')?.max).toBe(2);
    expect(potentSpellcasting(c, SPELL_BY_ID['sp-chama'], 2)).toBe(2);
  });

  it('Pastor: Silvestre, três totens (urso dá PV temp.) e Invocações Fiéis no 14º', () => {
    const c = hero('druid', 14, 'shepherd');
    expect(deriveCharacter(c).languages).toContain('Silvestre');
    const acts = panel(c, 'shepherd').actions;
    expect(acts.filter((a) => a.resId === 'spiritTotem').map((a) => a.key)).toEqual(['bear', 'hawk', 'unicorn']);
    expect(acts.find((a) => a.key === 'bear')?.temp).toBe(19);
    expect(res(c, 'faithfulSummons')?.max).toBe(1);
  });

  it('Arqueiro Arcano: perícia + 2 tiros no 3º (+1 em 7/10/15/18), 2 usos por descanso curto, 4d6 no 18º', () => {
    expect(specsAt('fighter', 3, 'arcanearcher').map((s) => [s.key, s.count])).toEqual([['subclassSkill', 1], ['arcaneShot', 2]]);
    for (const lv of [7, 10, 15, 18]) expect(specsAt('fighter', lv, 'arcanearcher').find((s) => s.key === 'arcaneShot')?.count).toBe(1);
    const c = withChoices(hero('fighter', 3, 'arcanearcher'), { 'fighter.subclassSkill': ['arcana'], 'fighter.arcaneShot': ['bursting', 'banishing'] });
    expect(deriveCharacter(c).skills.find((s) => s.key === 'arcana')!.proficient).toBe(true);
    expect(res(c, 'arcaneShot')).toMatchObject({ max: 2, recharge: 'short' });
    const acts = panel(c, 'arcanearcher').actions;
    expect(acts.find((a) => a.key === 'shot-bursting')?.roll?.count).toBe(2);
    expect(acts.find((a) => a.key === 'shot-banishing')?.roll).toBeUndefined();
    const high = withChoices(hero('fighter', 18, 'arcanearcher'), { 'fighter.arcaneShot': ['bursting'] });
    expect(panel(high, 'arcanearcher').actions.find((a) => a.key === 'shot-bursting')?.roll?.count).toBe(4);
  });

  it('Cavaleiro: perícia à escolha, Marca Inabalável (FOR) e Manobra Protetora (CON, 1d8)', () => {
    const c = withChoices(hero('fighter', 7, 'cavalier'), { 'fighter.subclassSkill': ['persuasion'] });
    expect(deriveCharacter(c).skills.find((s) => s.key === 'persuasion')!.proficient).toBe(true);
    expect(res(c, 'unwaveringMark')?.max).toBe(2);
    expect(res(c, 'wardingManeuver')).toMatchObject({ max: 2, die: 'd8' });
    expect(panel(c, 'cavalier').actions.find((a) => a.key === 'unwavering')?.sub).toMatch(/\+3 dano/);
  });

  it('Mestre Bêbado: Atuação; Redirecionar (1 ki) e Sorte do Bêbado (2 ki)', () => {
    const c = hero('monk', 11, 'drunken');
    expect(deriveCharacter(c).skills.find((s) => s.key === 'performance')!.proficient).toBe(true);
    const acts = panel(c, 'drunken').actions;
    expect(acts.map((a) => [a.key, a.cost])).toEqual([['redirect', 1], ['drunkLuck', 2]]);
  });

  it('Alma Solar: Raio de Sol com dado de artes marciais + DES; Arco Abrasador (2 ki); Explosão Solar no 11º', () => {
    const acts = panel(hero('monk', 11, 'sunsoul'), 'sunsoul').actions;
    expect(acts.find((a) => a.key === 'sunBolt')?.roll).toMatchObject({ count: 1, die: 8, flat: 3 });
    expect(acts.find((a) => a.key === 'arc')).toMatchObject({ resId: 'ki', cost: 2 });
    expect(acts.find((a) => a.key === 'burst3')).toMatchObject({ cost: 3, roll: { count: 8 } });
  });

  it('Redenção: magias, Emissário da Paz / Repreender o Violento, Espírito Protetor e o avatar do 20º', () => {
    const c = hero('paladin', 20, 'redemption');
    const st = paladinState(c, 6, 3)!;
    expect(st.channelOptions.map((o) => o.id)).toEqual(['emissaryPeace', 'rebukeViolent']);
    expect(st.avatar?.label).toBe('Emissário da Redenção');
    expect(grantedSpells(hero('paladin', 3, 'redemption')).map((g) => g.id)).toEqual(['phb-sanctuary', 'sp-sono']);
    expect(panel(c, 'redemption').actions[0]).toMatchObject({ key: 'protSpirit', roll: { count: 1, die: 6, flat: 10, kind: 'heal' } });
  });

  it('Andarilho do Horizonte: Guerreiro Planar soma 1d8 (2d8 no 11º) de energia só enquanto marcado', () => {
    const c = hero('ranger', 3, 'horizonwalker', armed(LONGSWORD));
    expect(grantedSpells(c).map((g) => g.id)).toEqual(['phb-prot-evil-good']);
    expect(weaponExtras(c, atkOf(c, 'l1')).planarWarrior).toBeNull();
    expect(panel(c, 'horizonwalker').actions[0]).toMatchObject({ key: 'planar', markOn: 'planarWarrior', turn: 'bonus' });
    const m = marked(c, 'planarWarrior');
    const av = weaponExtras(m, atkOf(m, 'l1'));
    expect(resolveExtras(m, atkOf(m, 'l1'), av, {}).dice).toContainEqual({ count: 1, die: 8, type: 'energia', source: 'Guerreiro Planar' });
    const m11 = marked(hero('ranger', 11, 'horizonwalker', armed(LONGSWORD)), 'planarWarrior');
    expect(weaponExtras(m11, atkOf(m11, 'l1')).planarWarrior).toEqual({ dice: 2 });
    expect(res(hero('ranger', 7, 'horizonwalker'), 'etherealStep')).toMatchObject({ recharge: 'short' });
  });

  it('Matador de Monstros: Presa do Matador +1d6 1× por turno; Sentido do Caçador (SAB); Nêmesis no 11º', () => {
    const c = marked(hero('ranger', 11, 'monsterslayer', armed(LONGBOW, 'ranged')), 'slayersPrey');
    const atk = atkOf(c, 'b1');
    const av = weaponExtras(c, atk);
    expect(av.slayersPrey).toEqual({ used: false });
    expect(resolveExtras(c, atk, av, { slayersPrey: true }).dice.map((x) => x.source)).toContain('Presa do Matador');
    const used = { ...c, combat: { ...c.combat, turn: { ...c.combat.turn, slayersPrey: true } } };
    expect(resolveExtras(used, atk, weaponExtras(used, atk), { slayersPrey: true }).dice.map((x) => x.source)).not.toContain('Presa do Matador');
    expect(res(c, 'huntersSense')?.max).toBe(2);
    expect(res(c, 'casterNemesis')).toMatchObject({ max: 1, recharge: 'short' });
  });

  it('Magia das Sombras: visão no escuro 36 m, escuridão no 3º, Força da Sepultura e botões de pontos', () => {
    const c = hero('sorcerer', 18, 'shadowmagic');
    expect(deriveCharacter(c).darkvision).toEqual({ range: 36, source: 'Olhos da Escuridão' });
    expect(grantedSpells(hero('sorcerer', 1, 'shadowmagic')).map((g) => g.id)).not.toContain('phb-darkness');
    expect(grantedSpells(hero('sorcerer', 3, 'shadowmagic')).map((g) => g.id)).toContain('phb-darkness');
    expect(res(c, 'graveStrength')?.max).toBe(1);
    expect(panel(c, 'shadowmagic').actions.filter((a) => a.resId === 'sorcery').map((a) => a.cost)).toEqual([2, 3, 6]);
  });

  it('Celestial: luz e chama sagrada, lista expandida, Luz Curativa (1 + nível d6), Alma Radiante e Vingança', () => {
    const c = hero('warlock', 14, 'celestial');
    expect(grantedSpells(c).map((g) => g.id)).toEqual(['sp-luz', 'sp-chama']);
    expect(expandedSpellIds(c)).toContain('phb-guiding-bolt');
    expect(res(c, 'healingLight')).toMatchObject({ max: 15, die: 'd6', recharge: 'long' });
    expect(panel(c, 'celestial').actions.filter((a) => a.resId === 'healingLight').map((a) => a.cost)).toEqual([1, 3]);
    expect(resistOf(c)).toContain('radiante');
    expect(resistOf(hero('warlock', 5, 'celestial'))).not.toContain('radiante');
    expect(res(c, 'searingVengeance')?.max).toBe(1);
  });
});
