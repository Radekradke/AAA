import { describe, expect, it } from 'vitest';
import { createDraftCharacter } from '../characterBuilder';
import { deriveCharacter, elvenAccuracyFor, hasElvenAccuracy } from '../dndRules';
import { roll, rollCheck, withDiceSource } from '../dice';
import { rollAttack } from '../combat';
import type { Character, InventoryItem } from '@/types/character';

/** Precisão Élfica (XGE): com vantagem num ataque de DES/INT/SAB/CAR, rola 3d20 e fica com o maior. */
const seq = (...vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

function elf(feats: string[] = ['elven-accuracy']): Character {
  const c = createDraftCharacter({ ownerId: 't', name: 'Finn', classId: 'rogue', raceId: 'elf' });
  c.level = 4;
  c.classLevels = [{ classId: 'rogue', level: 4 }];
  c.feats = feats;
  c.baseAbilities = { str: 14, dex: 18, con: 12, int: 10, wis: 14, cha: 14 };
  const bow = { uid: 'b1', itemId: 'w-longbow', name: 'Arco Longo', category: 'weapon', note: '', rarity: 'comum', weight: 1, quantity: 1, favorite: false, attuned: false,
    weapon: { damageDice: 1, damageDie: 8, damageType: 'perfurante', type: 'martial', range: 'ranged', properties: ['Munição'], rangeLabel: '45/180 m' } } as unknown as InventoryItem;
  const club = { uid: 'c1', itemId: 'w-greatclub', name: 'Clava Grande', category: 'weapon', note: '', rarity: 'comum', weight: 1, quantity: 1, favorite: false, attuned: false,
    weapon: { damageDice: 1, damageDie: 8, damageType: 'concussão', type: 'simple', range: 'melee', properties: ['Duas mãos'] } } as unknown as InventoryItem;
  c.inventory = [bow, club];
  c.equipped = { armor: null, shield: null, mainHand: 'c1', offHand: null, ranged: 'b1' };
  return c;
}

describe('Precisão Élfica (talento racial, XGE)', () => {
  it('vale para DES, INT, SAB e CAR — não para FOR', () => {
    expect(['dex', 'int', 'wis', 'cha'].every((k) => elvenAccuracyFor(k as never))).toBe(true);
    expect(elvenAccuracyFor('str')).toBe(false);
    expect(elvenAccuracyFor(undefined)).toBe(false);
    expect(hasElvenAccuracy(elf())).toBe(true);
    expect(hasElvenAccuracy(elf([]))).toBe(false);
  });

  it('marca o arco (DES) e deixa a clava (FOR) de fora; sem o talento, nada muda', () => {
    const atks = deriveCharacter(elf()).attacks;
    expect(atks.find((a) => a.uid === 'b1')!.elvenAccuracy).toBe(true);
    expect(atks.find((a) => a.uid === 'c1')!.elvenAccuracy).toBeFalsy();
    expect(deriveCharacter(elf([])).attacks.find((a) => a.uid === 'b1')!.elvenAccuracy).toBeFalsy();
  });

  it('com vantagem rola 3d20 e fica com o maior (o terceiro dado pode salvar o ataque)', () => {
    const bow = deriveCharacter(elf()).attacks.find((a) => a.uid === 'b1')!;
    const r = withDiceSource(seq(3, 5, 20), () => rollAttack(bow, { advantage: true }));
    expect(r.rolls).toEqual([3, 5, 20]);
    expect(r.total).toBe(20 + bow.attackBonus);
    expect(r.crit).toBe(true);
    expect(r.label).toContain('Precisão Élfica');
  });

  it('sem vantagem, com desvantagem ou com as duas, continua 1d20/2d20', () => {
    const bow = deriveCharacter(elf()).attacks.find((a) => a.uid === 'b1')!;
    expect(withDiceSource(seq(7), () => rollAttack(bow)).rolls).toEqual([7]);
    const dis = withDiceSource(seq(4, 18, 20), () => rollAttack(bow, { disadvantage: true }));
    expect(dis.rolls).toEqual([4, 18]);
    expect(dis.total).toBe(4 + bow.attackBonus);
    expect(dis.label).not.toContain('Precisão Élfica');
    expect(withDiceSource(seq(9), () => rollAttack(bow, { advantage: true, disadvantage: true })).rolls).toEqual([9]);
  });

  it('ataque de FOR com vantagem fica nos 2d20', () => {
    const club = deriveCharacter(elf()).attacks.find((a) => a.uid === 'c1')!;
    expect(withDiceSource(seq(2, 6, 19), () => rollAttack(club, { advantage: true })).rolls).toEqual([2, 6]);
  });

  it('ataque de magia: o teste com a opção rola 3d20 na vantagem; dano nunca', () => {
    const r = withDiceSource(seq(1, 2, 15), () => rollCheck('Raio de Fogo · ataque de magia', 5, { advantage: true, elvenAccuracy: true }));
    expect(r.rolls).toEqual([1, 2, 15]);
    expect(r.total).toBe(20);
    expect(withDiceSource(seq(4, 4), () => roll(8, { count: 2, advantage: true, elvenAccuracy: true })).rolls).toEqual([4, 4]);
  });
});
