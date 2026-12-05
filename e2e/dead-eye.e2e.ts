import { test, expect } from './fixtures/test';
import { signIn, WIZARD } from './fixtures/supabase';

// Finn: ladino Dead Eye (homebrew da mesa) nível 4, elfo da floresta (DES 20, +5), arco longo pronto
const BOW = {
  uid: 'b1', itemId: 'w-longbow', name: 'Arco Longo', category: 'weapon', note: '', rarity: 'comum', weight: 1, quantity: 1, favorite: false, attuned: false,
  weapon: { damageDice: 1, damageDie: 8, damageType: 'perfurante', type: 'martial', range: 'ranged', properties: ['Munição', 'Pesada', 'Duas mãos'], rangeLabel: '45/180 m' },
};
const FINN = {
  ...WIZARD, id: 'de4', name: 'Finn', raceId: 'elf', subraceId: 'wood-elf', classId: 'rogue', level: 4, subclassId: 'deadeye',
  classLevels: [{ classId: 'rogue', level: 4 }], baseAbilities: { str: 8, dex: 18, con: 12, int: 10, wis: 14, cha: 14 },
  choices: {}, knownSpells: [], preparedSpells: [], hpCurrent: 29, levelHistory: [],
  inventory: [BOW], equipped: { armor: null, shield: null, mainHand: null, offHand: null, ranged: 'b1' },
  combat: { ...(WIZARD.combat as Record<string, unknown>), resources: {}, marks: [], conditions: [], hpTemp: 0, spellSlots: {} },
};

test('Dead Eye: alcance +⅓, Mirar ocupa a concentração e soma a DES no dano à distância', async ({ page }) => {
  await signIn(page, 'guest', { characters: [FINN], ui: { onboarded: true, toursSeen: { sheet: true }, dice3d: false } });
  await page.goto('/ficha/de4');
  await page.locator('.fv-sheet-tab', { hasText: 'Combate' }).click();

  const panel = page.getByRole('region', { name: 'Dead Eye' });
  await expect(panel).toContainText('Proficiente com todas as armas à distância');
  await expect(page.getByText('60/240 m').first()).toBeVisible();

  await panel.getByRole('button', { name: /^Mirar/ }).click();
  await expect(page.getByText(/Mirar: Alvo Observado/)).toBeVisible();
  await expect(panel).toContainText('Alvo Observado · +5 no dano à distância');
  await expect(panel.getByRole('button', { name: /^Encerrar observação/ })).toBeVisible();
  if (process.env.SHOTS) {
    await page.getByText(/Mirar: Alvo Observado/).waitFor({ state: 'hidden', timeout: 12_000 }).catch(() => {});
    await panel.screenshot({ path: `${process.env.SHOTS}/dead-eye-painel.png` });
  }

  await panel.getByRole('button', { name: /^Encerrar observação/ }).click();
  await expect(panel.getByRole('button', { name: /^Mirar/ })).toContainText('1/2');
});
