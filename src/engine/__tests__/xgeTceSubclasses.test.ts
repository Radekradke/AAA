import { describe, expect, it } from 'vitest';
import { createDraftCharacter } from '../characterBuilder';
import { deriveCharacter } from '../dndRules';
import { characterResources } from '../classResources';
import { weaponExtras, resolveExtras, divineStrike } from '../damageExtras';
import { attacksPerAction } from '../extraAttack';
import { rollRule } from '../rollRules';
import { grantedSpells, expandedSpellIds } from '../spellcasting';
import { proficienciesOf } from '../proficiencies';
import { specsAt } from '../classChoices';
import { clericState } from '../cleric';
import { paladinState } from '../paladin';
import { subclassPanels } from '../subclassActions';
import { applyRest } from '../rest';
import { initiativeRules } from '../initiative';
import { availableSubclassesFor, getSubclass, subclassesFor } from '@/data/subclasses';
import { setEnabledPacks } from '@/data/contentPacks';
import { DOMAIN_SPELLS, OATH_SPELLS, PATRON_SPELLS, RANGER_SUBCLASS_SPELLS } from '@/data/subclassSpells';
import { SPELL_BY_ID } from '@/data/spells';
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
const RAPIER = weapon('r1', 'w-rapier', 'Rapieira', { damageDie: 8, damageType: 'perfurante', finesse: true });
const LONGSWORD = weapon('l1', 'w-longsword', 'Espada Longa', { damageDie: 8, damageType: 'cortante', versatileDie: 10 });
const LONGBOW = weapon('b1', 'w-longbow', 'Arco Longo', { damageDie: 8, damageType: 'perfurante', range: 'ranged', properties: ['Munição', 'Pesada', 'Duas mãos'] });
const SHORTBOW = weapon('b2', 'w-shortbow', 'Arco Curto', { damageDie: 6, damageType: 'perfurante', range: 'ranged', type: 'simple', properties: ['Munição', 'Duas mãos'] });
const armed = (it: InventoryItem, slot: 'mainHand' | 'ranged' = 'mainHand') => ({
  inventory: [it],
  equipped: { armor: null, shield: null, mainHand: slot === 'mainHand' ? it.uid : null, offHand: null, ranged: slot === 'ranged' ? it.uid : null },
});
const res = (c: Character, id: string) => characterResources(c).find((r) => r.id === id);
const atkOf = (c: Character, uid: string) => deriveCharacter(c).attacks.find((a) => a.uid === uid)!;
const marked = (c: Character, ...marks: NonNullable<Character['combat']['marks']>) => ({ ...c, combat: { ...c.combat, marks } });

const NEW = ['zealot', 'forge', 'dreams', 'runeknight', 'kensei', 'conquest', 'gloomstalker', 'swashbuckler', 'divinesoul', 'hexblade', 'bladesinging'];

describe('Xanathar e Tasha: a subclasse mais jogada de cada classe', () => {
  it('as 11 existem, marcadas com o livro, e só aparecem para escolher com o pacote ligado', () => {
    for (const id of NEW) expect(getSubclass(id)?.source, id).toMatch(/XGE|TCE/);
    const classes = NEW.map((id) => getSubclass(id)!.classId);
    expect(new Set(classes).size).toBe(11);
    try {
      setEnabledPacks({});
      for (const id of NEW) expect(availableSubclassesFor(getSubclass(id)!.classId).map((s) => s.id)).not.toContain(id);
      setEnabledPacks({ xge: true, tce: true });
      for (const id of NEW) expect(availableSubclassesFor(getSubclass(id)!.classId).map((s) => s.id)).toContain(id);
    } finally {
      setEnabledPacks({});
    }
    expect(subclassesFor('fighter').map((s) => s.id)).toContain('runeknight');
  });

  it('todas as magias de domínio, juramento, patrulheiro e patrono existem na biblioteca', () => {
    const ids = [DOMAIN_SPELLS.forge, OATH_SPELLS.conquest, RANGER_SUBCLASS_SPELLS.gloomstalker, PATRON_SPELLS.hexblade].flatMap((t) => Object.values(t).flat());
    expect(ids.filter((id) => !SPELL_BY_ID[id])).toEqual([]);
    expect(ids).toHaveLength(10 + 10 + 5 + 10);
  });

  it('Fanático: Fúria Divina 1d6 + metade do nível, só em Fúria, 1× por turno; Presença Zelosa no 10º', () => {
    const c = hero('barbarian', 6, 'zealot', armed(LONGSWORD));
    expect(weaponExtras(c, atkOf(c, 'l1')).divineFury).toBeNull();
    const raging = marked(c, 'rage');
    const av = weaponExtras(raging, atkOf(raging, 'l1'));
    expect(av.divineFury).toEqual({ flat: 3, used: false });
    const out = resolveExtras(raging, atkOf(raging, 'l1'), av, { divineFury: true });
    expect(out.dice).toContainEqual({ count: 1, die: 6, type: 'radiante ou necrótico', source: 'Fúria Divina' });
    expect(out.flatSource).toContain('Fúria Divina +3');
    expect([res(hero('barbarian', 9, 'zealot'), 'zealousPresence'), res(hero('barbarian', 10, 'zealot'), 'zealousPresence')?.max]).toEqual([undefined, 1]);
  });

  it('Forja: armadura pesada, Bênção da Forja, Canalizar do Artesão, fogo no Golpe Divino e resistência a fogo no 6º', () => {
    const c = hero('cleric', 8, 'forge');
    expect(proficienciesOf(c).armor.has('pesada')).toBe(true);
    expect(res(c, 'forgeBlessing')?.max).toBe(1);
    expect(clericState(c, 3, 2)!.channels.map((ch) => ch.id)).toContain('artisanBlessing');
    expect(divineStrike(c)).toEqual({ dice: 1, type: 'fogo' });
    expect(deriveCharacter(c).resistances.map((r) => r.value)).toContain('fogo');
    expect(deriveCharacter(hero('cleric', 17, 'forge')).resistances.map((r) => r.value)).toContain('fogo (imune)');
    expect(grantedSpells(hero('cleric', 1, 'forge')).map((g) => g.id)).toEqual(expect.arrayContaining(['phb-identify', 'phb-searing-smite']));
  });

  it('Sonhos: reserva de d6 = nível, gasta até metade por vez; Caminhos Ocultos (SAB) no 10º', () => {
    const c = hero('druid', 6, 'dreams');
    expect(res(c, 'balm')).toMatchObject({ max: 6, recharge: 'long' });
    const panel = subclassPanels(c, deriveCharacter(c)).find((p) => p.id === 'dreams')!;
    expect(panel.actions.map((a) => [a.label, a.cost])).toEqual([['Bálsamo 1d6', 1], ['Bálsamo 3d6', 3]]);
    expect(res(hero('druid', 10, 'dreams'), 'hiddenPaths')?.max).toBe(2);
  });

  it('Cavaleiro Rúnico: runas escolhidas viram recursos; Poder do Gigante dá vantagem em FOR e dado extra 1× por turno', () => {
    expect(specsAt('fighter', 3, 'runeknight')[0]).toMatchObject({ key: 'runes', count: 2 });
    const c = hero('fighter', 7, 'runeknight', { ...armed(LONGSWORD), choices: { 'fighter.runes': ['fire', 'stone', 'hill'] } });
    expect(res(c, 'giantsMight')?.max).toBe(3);
    expect(res(c, 'runicShield')?.max).toBe(3);
    expect(['rune-fire', 'rune-stone', 'rune-hill'].map((id) => res(c, id)?.max)).toEqual([1, 1, 1]);
    expect(weaponExtras(c, atkOf(c, 'l1')).giantsMight).toBeNull();
    const big = marked(c, 'giantsMight');
    expect(weaponExtras(big, atkOf(big, 'l1')).giantsMight).toEqual({ die: 6, used: false });
    expect(rollRule(big, 'save', 'str').sources).toContain('Poder do Gigante');
    expect(weaponExtras(c, atkOf(c, 'l1')).fireRune).toMatchObject({ left: 1, dc: 8 + 3 + 2 });
    const d = deriveCharacter(c);
    expect(d.darkvision).toEqual({ range: 36, source: 'Runa da Pedra' });
    expect(d.resistances.map((r) => r.value)).toContain('veneno');
    expect(res(hero('fighter', 15, 'runeknight', { choices: { 'fighter.runes': ['fire'] } }), 'rune-fire')?.max).toBe(2);
  });

  it('Kensei: armas escolhidas viram armas de monge (DES, artes marciais), Afiar a Lâmina e Golpe Hábil', () => {
    const c = hero('monk', 11, 'kensei', { ...armed(LONGSWORD), choices: { 'monk.kenseiWeapons': ['w-longsword', 'w-longbow'] } });
    expect(proficienciesOf(c).weapons.has('w-longsword')).toBe(true);
    const a = atkOf(c, 'l1');
    expect([a.kensei, a.ability, a.damageDie]).toEqual([true, 'dex', 8]);
    const sharp = { ...c, combat: { ...c.combat, resources: { sharpenBlade: 2 } } };
    expect(atkOf(sharp, 'l1').attackBonus - a.attackBonus).toBe(2);
    expect(weaponExtras(c, a).deftStrike).toMatchObject({ die: 8, used: false });
    expect(deriveCharacter(marked(c, 'agileParry')).ac - deriveCharacter(c).ac).toBe(2);
    const shooter = hero('monk', 3, 'kensei', { ...armed(SHORTBOW, 'ranged'), choices: { 'monk.kenseiWeapons': ['w-shortbow'] } });
    expect(weaponExtras(marked(shooter, 'kenseiShot'), atkOf(shooter, 'b2')).kenseiShot).toBe(true);
    applyRest(sharp, 'short');
    expect(sharp.combat.resources.sharpenBlade).toBeUndefined();
  });

  it('Conquista: Canalizar (Presença Conquistadora e Ataque Guiado), magias do juramento e Conquistador Invencível', () => {
    const c = hero('paladin', 20, 'conquest');
    const st = paladinState(c, 6, 3)!;
    expect(st.channelOptions.map((o) => o.id)).toEqual(['conqueringPresence', 'guidedStrike']);
    expect(st.avatar?.label).toBe('Conquistador Invencível');
    expect(grantedSpells(hero('paladin', 3, 'conquest')).map((g) => g.id)).toEqual(['phb-armor-agathys', 'sp-comando']);
    const conq = marked(hero('paladin', 20, 'conquest', armed(LONGSWORD)), 'conqueror');
    expect(atkOf(conq, 'l1').critMin).toBe(19);
  });

  it('Perseguidor Sombrio: +SAB na iniciativa, visão no escuro, magias conhecidas, Mente de Ferro e Emboscada Temível', () => {
    const c = hero('ranger', 7, 'gloomstalker', armed(LONGBOW, 'ranged'));
    const d = deriveCharacter(c);
    expect(d.initiative - deriveCharacter(hero('ranger', 7, 'hunter')).initiative).toBe(2);
    expect(d.darkvision).toEqual({ range: 18, source: 'Visão Umbral' });
    expect(d.abilities.wis.saveProf).toBe(true);
    expect(grantedSpells(c).map((g) => g.id)).toEqual(['phb-disguise-self', 'phb-rope-trick']);
    expect(weaponExtras(c, atkOf(c, 'b1')).dreadAmbusher).toEqual({ used: false });
  });

  it('Espadachim: +CAR na iniciativa e Mestre Duelista no 17º', () => {
    const d = deriveCharacter(hero('rogue', 3, 'swashbuckler'));
    expect(d.initiative - deriveCharacter(hero('rogue', 3, 'thief')).initiative).toBe(3);
    expect([res(hero('rogue', 16, 'swashbuckler'), 'masterDuelist'), res(hero('rogue', 17, 'swashbuckler'), 'masterDuelist')?.recharge]).toEqual([undefined, 'short']);
  });

  it('Alma Divina: a lista do clérigo entra no feiticeiro; Favorecido pelos Deuses; afinidade; Recuperação no 18º', () => {
    const c = hero('sorcerer', 1, 'divinesoul');
    expect(expandedSpellIds(c, 'sorcerer')).toEqual(expect.arrayContaining(['sp-curar', 'sp-bencao']));
    expect(expandedSpellIds(hero('sorcerer', 1, 'draconic'), 'sorcerer')).toEqual([]);
    expect(res(c, 'favoredGods')).toMatchObject({ max: 1, recharge: 'short' });
    expect(specsAt('sorcerer', 1, 'divinesoul')[0]).toMatchObject({ key: 'divineAffinity', bonusSpells: true });
    const hurt = hero('sorcerer', 18, 'divinesoul', { hpCurrent: 5 });
    const panel = subclassPanels(hurt, deriveCharacter(hurt)).find((p) => p.id === 'divinesoul')!;
    expect(panel.actions.find((a) => a.key === 'unearthly')).toMatchObject({ heal: Math.floor(deriveCharacter(hurt).maxHp / 2), disabled: false });
  });

  it('Lâmina Maldita: ataca com CAR na mão principal, proficiências marciais, maldição soma proficiência e crítico 19–20', () => {
    const c = hero('warlock', 5, 'hexblade', { ...armed(LONGSWORD), baseAbilities: { ...STATS, str: 8, cha: 18 } });
    expect(proficienciesOf(c).armor.has('média')).toBe(true);
    const a = atkOf(c, 'l1');
    expect(a.ability).toBe('cha');
    expect(a.attackBonus).toBe(4 + 3);
    const cursed = marked(c, 'hexCurse');
    expect(atkOf(cursed, 'l1').critMin).toBe(19);
    const out = resolveExtras(cursed, atkOf(cursed, 'l1'), weaponExtras(cursed, atkOf(cursed, 'l1')), {});
    expect(out.flat).toBe(3);
    expect(Object.values(PATRON_SPELLS.hexblade).flat()).toContain('phb-wrathful-smite');
  });

  it('Cantor da Lâmina: Canção soma INT na CA e +3 m, Atuação, Ataque Extra no 6º e Canção da Vitória no 14º', () => {
    const c = hero('wizard', 14, 'bladesinging', armed(RAPIER));
    const d = deriveCharacter(c);
    const song = deriveCharacter(marked(c, 'bladesong'));
    expect([song.ac - d.ac, song.speed - d.speed]).toEqual([2, 3]);
    expect(d.skills.find((s) => s.key === 'performance')?.proficient).toBe(true);
    expect(attacksPerAction(hero('wizard', 6, 'bladesinging')).count).toBe(2);
    expect(res(c, 'bladesong')?.max).toBe(5);
    const on = marked(c, 'bladesong');
    expect(weaponExtras(on, atkOf(on, 'r1')).songOfVictory).toEqual({ bonus: 2 });
    expect(rollRule(on, 'check', 'dex', { skill: 'acrobatics' }).sources).toContain('Canção da Lâmina');
  });
});

describe('As leves do Xanathar e do Tasha', () => {
  const LIGHT = ['samurai', 'inquisitive', 'mastermind', 'scout', 'storm', 'warmagic', 'watchers'];
  it('existem, com livro marcado, e aparecem só com o pacote', () => {
    for (const id of LIGHT) expect(getSubclass(id)?.source, id).toMatch(/XGE|TCE/);
    try {
      setEnabledPacks({});
      expect(availableSubclassesFor('rogue').map((s) => s.id)).toEqual(['thief', 'assassin', 'trickster', 'deadeye']);
      setEnabledPacks({ xge: true });
      expect(availableSubclassesFor('rogue').map((s) => s.id)).toEqual(expect.arrayContaining(['swashbuckler', 'inquisitive', 'mastermind', 'scout']));
    } finally {
      setEnabledPacks({});
    }
    expect(Object.values(OATH_SPELLS.watchers).flat().filter((id) => !SPELL_BY_ID[id])).toEqual([]);
  });

  it('Samurai: Espírito de Luta 3× com 5/10/15 PV temp.; Cortesão Elegante (SAB na Persuasão e salvaguarda); Espírito Incansável', () => {
    const c = hero('fighter', 10, 'samurai', { choices: { 'fighter.samuraiSkill': ['persuasion'] } });
    expect(res(c, 'fightingSpirit')?.max).toBe(3);
    const panel = subclassPanels(c, deriveCharacter(c)).find((p) => p.id === 'samurai')!;
    expect(panel.actions[0]).toMatchObject({ temp: 10, resId: 'fightingSpirit', turn: 'bonus' });
    const d = deriveCharacter(c);
    const base = deriveCharacter(hero('fighter', 10, 'champion', { choices: { 'fighter.samuraiSkill': ['persuasion'] } }));
    expect(d.skills.find((s) => s.key === 'persuasion')!.bonus - base.skills.find((s) => s.key === 'persuasion')!.bonus).toBe(2);
    expect(d.abilities.wis.saveProf).toBe(true);
    const empty = { ...c, combat: { ...c.combat, resources: { fightingSpirit: 0 } } };
    expect(initiativeRules(empty).refills.map((r) => r.resId)).toContain('fightingSpirit');
  });

  it('Inquisitivo: Intuição nunca abaixo de 8; Olhar Firme; Olho para Fraquezas +3d6 no Furtivo', () => {
    const c = hero('rogue', 17, 'inquisitive', armed(RAPIER));
    expect(rollRule(c, 'check', 'wis', { skill: 'insight', proficient: true }).d20Min).toEqual({ value: 10, source: 'Talento Confiável' });
    expect(rollRule(hero('rogue', 3, 'inquisitive'), 'check', 'wis', { skill: 'insight' }).d20Min).toEqual({ value: 8, source: 'Ouvido para Mentiras' });
    expect(rollRule(hero('rogue', 9, 'inquisitive'), 'check', 'wis', { skill: 'perception', speed: 9 }).sources).toContain('Olhar Firme');
    expect(weaponExtras(c, atkOf(c, 'r1')).sneak?.dice).toBe(9);
    const read = marked(c, 'insightful');
    expect(weaponExtras(read, atkOf(read, 'r1')).sneak?.dice).toBe(12);
    expect(res(hero('rogue', 13, 'inquisitive'), 'unerringEye')?.max).toBe(2);
  });

  it('Mentor e Batedor: idiomas, Ajudar como ação bônus; Natureza/Sobrevivência dobradas, +3 m e vantagem na iniciativa', () => {
    expect(specsAt('rogue', 3, 'mastermind')[0]).toMatchObject({ key: 'mastermindLanguages', count: 2 });
    const mm = hero('rogue', 13, 'mastermind');
    expect(subclassPanels(mm, deriveCharacter(mm)).find((p) => p.id === 'mastermind')!.actions.map((a) => a.key)).toEqual(['help', 'misdirection']);
    const sc = deriveCharacter(hero('rogue', 9, 'scout'));
    const th = deriveCharacter(hero('rogue', 9, 'thief'));
    expect(sc.skills.find((s) => s.key === 'survival')).toMatchObject({ proficient: true, expertise: true });
    expect(sc.speed - th.speed).toBe(3);
    expect(initiativeRules(hero('rogue', 13, 'scout'))).toMatchObject({ advantage: true, advantageSource: 'Mestre da Emboscada' });
  });

  it('Tempestade: Primordial, resistência no 6º e imunidade no 18º, Alma do Vento', () => {
    expect(deriveCharacter(hero('sorcerer', 1, 'storm')).languages).toContain('Primordial');
    expect(deriveCharacter(hero('sorcerer', 6, 'storm')).resistances.map((r) => r.value)).toContain('elétrico e trovejante');
    expect(deriveCharacter(hero('sorcerer', 18, 'storm')).resistances.map((r) => r.value)).toContain('elétrico e trovejante (imune)');
    expect(res(hero('sorcerer', 18, 'storm'), 'windSoul')?.recharge).toBe('short');
  });

  it('Magia de Guerra: INT na iniciativa, Surto de Poder (1 após o descanso longo) e Magia Durável concentrando', () => {
    const c = hero('wizard', 10, 'warmagic');
    expect(deriveCharacter(c).initiative - deriveCharacter(hero('wizard', 10, 'evocation')).initiative).toBe(2);
    expect(res(c, 'powerSurge')?.max).toBe(2);
    applyRest(c, 'long');
    expect(c.combat.resources.powerSurge).toBe(1);
    c.combat.resources.powerSurge = 0;
    applyRest(c, 'short');
    expect(c.combat.resources.powerSurge).toBe(1);
    const conc = { ...c, combat: { ...c.combat, concentration: true } };
    const [a, b] = [deriveCharacter(c), deriveCharacter(conc)];
    expect([b.ac - a.ac, b.abilities.con.save - a.abilities.con.save]).toEqual([2, 2]);
  });

  it('Vigilantes: Canalizar, magias, Aura da Sentinela na iniciativa e Baluarte Mortal', () => {
    const c = hero('paladin', 20, 'watchers');
    const st = paladinState(c, 6, 3)!;
    expect(st.channelOptions.map((o) => o.id)).toEqual(['watcherWill', 'abjureExtraplanar']);
    expect(st.avatar?.label).toBe('Baluarte Mortal');
    expect(deriveCharacter(hero('paladin', 7, 'watchers')).initiative - deriveCharacter(hero('paladin', 7, 'devotion')).initiative).toBe(3);
    expect(grantedSpells(hero('paladin', 3, 'watchers')).map((g) => g.id)).toEqual(['phb-alarm', 'sp-detectar']);
  });
});
