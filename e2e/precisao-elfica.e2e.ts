import { test, expect } from './fixtures/test';
import { signIn, WIZARD } from './fixtures/supabase';

// Finn: elfo da floresta ladino 4 com o talento Precisão Élfica (XGE) e arco longo (DES)
const BOW = {
  uid: 'b1', itemId: 'w-longbow', name: 'Arco Longo', category: 'weapon', note: '', rarity: 'comum', weight: 1, quantity: 1, favorite: false, attuned: false,
  weapon: { damageDice: 1, damageDie: 8, damageType: 'perfurante', type: 'martial', range: 'ranged', properties: ['Munição', 'Pesada', 'Duas mãos'], rangeLabel: '45/180 m' },
};
const ARROWS = { uid: 'arr', itemId: 'g-arrows', name: 'Flechas (20)', category: 'gear', note: 'Para arcos', rarity: 'comum', weight: 0.5, quantity: 1, favorite: false, attuned: false, ammoLeft: 20 };
const FINN = {
  ...WIZARD, id: 'ea4', name: 'Finn', raceId: 'elf', subraceId: 'wood-elf', classId: 'rogue', level: 4, subclassId: 'thief',
  classLevels: [{ classId: 'rogue', level: 4 }], baseAbilities: { str: 8, dex: 18, con: 12, int: 10, wis: 14, cha: 14 },
  feats: ['elven-accuracy'], choices: {}, knownSpells: [], preparedSpells: [], hpCurrent: 29, levelHistory: [],
  inventory: [BOW, ARROWS], equipped: { armor: null, shield: null, mainHand: null, offHand: null, ranged: 'b1' },
  combat: { ...(WIZARD.combat as Record<string, unknown>), resources: {}, marks: [], conditions: [], hpTemp: 0, spellSlots: {} },
};

test('Precisão Élfica: ataque de DES com vantagem pede três d20 e fica com o maior', async ({ page }) => {
  await signIn(page, 'guest', { characters: [FINN], ui: { onboarded: true, toursSeen: { sheet: true }, dice3d: false } });
  await page.goto('/ficha/ea4');
  await page.locator('.fv-sheet-tab', { hasText: 'Combate' }).click();

  // dado físico + vantagem, para conferir os três dados que a ficha pede
  await page.getByRole('button', { name: /Modo de rolagem/ }).click();
  const sw = page.getByRole('switch', { name: 'Dado físico' });
  if ((await sw.getAttribute('aria-checked')) !== 'true') await sw.click();
  await page.getByRole('radio', { name: /Vantagem/ }).click();

  await page.locator('[data-attack-hit="b1"]').click();
  const p = page.getByRole('dialog', { name: /dado físico/ });
  await expect(p).toContainText('vantagem: role três d20, vale o maior');
  const pad = p.getByRole('group', { name: /Teclado do 3d20/ });
  for (const n of ['3', '5', '18']) await pad.getByRole('button', { name: n, exact: true }).click();
  await expect(p).toHaveCount(0);

  const panel = page.locator('.fv-roll-panel');
  await expect(panel).toContainText('[3, 5, 18]');
  await expect(panel).toContainText('Precisão Élfica');
  // DES 20 (+5) + proficiência (+2) = +7 sobre o 18
  await expect(panel).toContainText('25');
});
