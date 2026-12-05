import { describe, expect, it } from 'vitest';
import { createDraftCharacter } from '../characterBuilder';
import { deriveCharacter, longerRange } from '../dndRules';
import { characterResources } from '../classResources';
import { weaponExtras, resolveExtras } from '../damageExtras';
import { proficienciesOf, isWeaponProficient } from '../proficiencies';
import { subclassPanels } from '../subclassActions';
import { applyRest } from '../rest';
import { clearConcentration } from '../concentration';
import { combatActions } from '@/store/character/combat';
import { availableSubclassesFor, getSubclass } from '@/data/subclasses';
import { setEnabledPacks } from '@/data/contentPacks';
import type { StoreCtx } from '@/store/character/types';
import type { Character, InventoryItem } from '@/types/character';

/** Dead Eye: subclasse homebrew do Ladino (adaptada pela mesa), só com o 3º nível. */
function rogue(level: number, subclassId: string | null = 'deadeye'): Character {
  const c = createDraftCharacter({ ownerId: 't', name: 'Finn', classId: 'rogue', raceId: 'human' });
  c.level = level;
  c.classLevels = [{ classId: 'rogue', level }];
  c.subclassId = subclassId;
  c.hpCurrent = 30;
  c.baseAbilities = { str: 8, dex: 18, con: 12, int: 10, wis: 14, cha: 14 };
  c.combat = { ...c.combat, resources: {}, marks: [], conditions: [], turn: { action: false, bonus: false, reaction: false } };
  return c;
}

const weapon = (uid: string, itemId: string, name: string, w: Record<string, unknown>): InventoryItem =>
  ({
    uid, itemId, name, category: 'weapon', note: '', rarity: 'comum', weight: 1, quantity: 1, favorite: false, attuned: false,
    weapon: { damageDice: 1, type: 'martial', range: 'ranged', properties: [], ...w },
  }) as unknown as InventoryItem;
const LONGBOW = weapon('b1', 'w-longbow', 'Arco Longo', { damageDie: 8, damageType: 'perfurante', properties: ['Munição', 'Pesada', 'Duas mãos'], rangeLabel: '45/180 m' });
const HEAVY_XBOW = weapon('x1', 'w-heavycrossbow', 'Besta Pesada', { damageDie: 10, damageType: 'perfurante', properties: ['Munição', 'Pesada', 'Recarga', 'Duas mãos'], rangeLabel: '30/120 m' });
const RAPIER = weapon('r1', 'w-rapier', 'Rapieira', { damageDie: 8, damageType: 'perfurante', range: 'melee', finesse: true });

const armed = (c: Character, it: InventoryItem, slot: 'mainHand' | 'ranged') => {
  c.inventory = [it];
  c.equipped = { armor: null, shield: null, mainHand: slot === 'mainHand' ? it.uid : null, offHand: null, ranged: slot === 'ranged' ? it.uid : null };
  return c;
};
const ctx = (c: Character): StoreCtx => ({ get: (() => ({ getCharacter: () => c })) as unknown as StoreCtx['get'], set: () => undefined, mutate: (_id, fn) => fn(c) });

describe('Dead Eye (Ladino, homebrew)', () => {
  it('existe como homebrew e aparece para escolher mesmo sem pacotes ligados', () => {
    expect(getSubclass('deadeye')).toMatchObject({ classId: 'rogue', source: 'Homebrew', features: { 3: ['Atirador Especializado', 'Mirar'] } });
    try {
      setEnabledPacks({});
      expect(availableSubclassesFor('rogue').map((s) => s.id)).toContain('deadeye');
    } finally {
      setEnabledPacks({});
    }
  });

  it('Atirador Especializado: proficiente com todas as armas à distância (marciais também)', () => {
    const p = proficienciesOf(rogue(3));
    expect(isWeaponProficient(p, { itemId: 'w-heavycrossbow', name: 'Besta Pesada' }, 'martial', 'ranged')).toBe(true);
    expect(isWeaponProficient(p, { itemId: 'w-longbow', name: 'Arco Longo' }, 'martial', 'ranged')).toBe(true);
    // sem a subclasse, o ladino humano não tem besta pesada
    expect(isWeaponProficient(proficienciesOf(rogue(3, 'thief')), { itemId: 'w-heavycrossbow', name: 'Besta Pesada' }, 'martial', 'ranged')).toBe(false);
    const atk = deriveCharacter(armed(rogue(3), HEAVY_XBOW, 'ranged')).attacks.find((a) => a.uid === 'x1')!;
    expect(atk.note).not.toContain('sem proficiência');
  });

  it('Atirador Especializado: alcance normal e máximo +⅓ (o arco longo vai a 60/240 m)', () => {
    expect(longerRange('45/180 m')).toBe('60/240 m');
    expect(longerRange('24/96 m')).toBe('32/128 m');
    expect(deriveCharacter(armed(rogue(3), LONGBOW, 'ranged')).attacks.find((a) => a.uid === 'b1')!.note).toContain('60/240 m');
    expect(deriveCharacter(armed(rogue(3, 'thief'), LONGBOW, 'ranged')).attacks.find((a) => a.uid === 'b1')!.note).toContain('45/180 m');
  });

  it('Mirar: usos iguais à proficiência, recarregam no descanso longo', () => {
    expect(characterResources(rogue(3)).find((r) => r.id === 'deadEyeAim')).toMatchObject({ max: 2, recharge: 'long' });
    expect(characterResources(rogue(9)).find((r) => r.id === 'deadEyeAim')?.max).toBe(4);
    expect(characterResources(rogue(2, null)).find((r) => r.id === 'deadEyeAim')).toBeUndefined();
  });

  it('Mirar: com Alvo Observado, a DES soma de novo no dano à distância (não no corpo a corpo)', () => {
    const c = armed(rogue(4), LONGBOW, 'ranged');
    const bow = deriveCharacter(c).attacks.find((a) => a.uid === 'b1')!;
    expect(weaponExtras(c, bow).deadEye).toBeNull();
    c.combat.marks = ['deadEyeTarget'];
    const avail = weaponExtras(c, bow);
    expect(avail.deadEye).toEqual({ bonus: 4 });
    expect(resolveExtras(c, bow, avail, {})).toMatchObject({ flat: 4, flatSource: 'Mirar +4' });
    const m = armed(rogue(4), RAPIER, 'mainHand');
    m.combat.marks = ['deadEyeTarget'];
    expect(weaponExtras(m, deriveCharacter(m).attacks.find((a) => a.uid === 'r1')!).deadEye).toBeNull();
  });

  it('Mirar ocupa a concentração: começar encerra a magia anterior, parar libera, e cai com a concentração', () => {
    const c = rogue(5);
    c.combat.concentration = true;
    c.combat.marks = ['hex'];
    combatActions(ctx(c)).setMark(c.id, 'deadEyeTarget', true);
    expect(c.combat.marks).toEqual(['deadEyeTarget']);
    expect(c.combat.concentration).toBe(true);
    combatActions(ctx(c)).setMark(c.id, 'deadEyeTarget', false);
    expect(c.combat.marks).toEqual([]);
    expect(c.combat.concentration).toBe(false);
    combatActions(ctx(c)).setMark(c.id, 'deadEyeTarget', true);
    clearConcentration(c);
    expect(c.combat.marks).toEqual([]);
    // incapacitado não começa a observar
    c.combat.conditions = ['Incapacitado'];
    combatActions(ctx(c)).setMark(c.id, 'deadEyeTarget', true);
    expect(c.combat.marks).toEqual([]);
    expect(subclassPanels(c, deriveCharacter(c)).find((p) => p.id === 'deadeye')!.actions[0]).toMatchObject({ key: 'deadEyeAim', disabled: true });
  });

  it('painel: Mirar (ação, gasta 1 uso) e Procurar como ação bônus; observando, vira "Encerrar observação"', () => {
    const c = rogue(3);
    const panel = subclassPanels(c, deriveCharacter(c)).find((p) => p.id === 'deadeye')!;
    expect(panel.actions.map((a) => a.key)).toEqual(['deadEyeAim', 'deadEyeSearch']);
    expect(panel.actions[0]).toMatchObject({ resId: 'deadEyeAim', turn: 'action', markOn: 'deadEyeTarget' });
    expect(panel.actions[1]).toMatchObject({ turn: 'bonus' });
    c.combat.marks = ['deadEyeTarget'];
    const on = subclassPanels(c, deriveCharacter(c)).find((p) => p.id === 'deadeye')!;
    expect(on.actions[0]).toMatchObject({ key: 'deadEyeEnd', markOff: 'deadEyeTarget' });
    expect(on.head).toContain('+4');
  });

  it('o descanso encerra a observação', () => {
    const c = rogue(3);
    c.combat.marks = ['deadEyeTarget'];
    applyRest(c, 'short');
    expect(c.combat.marks).toEqual([]);
  });
});
