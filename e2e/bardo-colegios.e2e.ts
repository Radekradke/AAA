import { test, expect } from './fixtures/test';
import type { Page } from '@playwright/test';
import { signIn, WIZARD } from './fixtures/supabase';

const SCIMITAR = {
  uid: 'c1', itemId: 'w-scimitar', name: 'Cimitarra', category: 'weapon', note: '', rarity: 'comum', weight: 1.5, quantity: 1, favorite: false, attuned: false,
  weapon: { damageDice: 1, damageDie: 6, damageType: 'cortante', type: 'martial', range: 'melee', properties: ['Leve', 'Acuidade'], finesse: true },
};
const bard = (id: string, level: number, subclassId: string, extra: Record<string, unknown> = {}) => ({
  ...WIZARD, id, name: 'Lírio', raceId: 'human', subraceId: null, classId: 'bard', level, subclassId,
  classLevels: [{ classId: 'bard', level }], baseAbilities: { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 16 },
  choices: {}, knownSpells: [], preparedSpells: [], hpCurrent: 40, levelHistory: [], inventory: [],
  equipped: { armor: null, shield: null, mainHand: null, offHand: null, ranged: null },
  combat: { ...(WIZARD.combat as Record<string, unknown>), resources: {}, marks: [], conditions: [], hpTemp: 0, spellSlots: {} },
  ...extra,
});

async function open(page: Page, hero: { id: string }) {
  await signIn(page, 'guest', { characters: [hero], ui: { onboarded: true, toursSeen: { sheet: true }, dice3d: false } });
  await page.goto(`/ficha/${hero.id}`);
  await page.evaluate(() => { Math.random = () => 0.5; });
  await page.locator('.fv-sheet-tab', { hasText: 'Combate' }).click();
}
const attackRow = (page: Page, name: string) =>
  page.locator('div', { has: page.getByText(name, { exact: true }) }).filter({ has: page.locator('.fv-atk') }).last();

test.describe('os colégios de bardo do Xanathar, Tasha e Van Richten', () => {
  test('Espadas: o Floreio Defensivo rola o dado, soma ao dano e gasta a Inspiração', async ({ page }) => {
    await open(page, bard('sw6', 6, 'swords', { inventory: [SCIMITAR], equipped: { armor: null, shield: null, mainHand: 'c1', offHand: null, ranged: null } }));
    const panel = page.getByRole('region', { name: 'Bardo' });
    await expect(panel).toContainText('Inspiração de Bardo 3/3');
    await expect(page.getByText('Ação Atacar: 2 ataques')).toBeVisible();

    const row = attackRow(page, 'Cimitarra');
    await row.getByRole('button', { name: /ACERTO/ }).click();
    await page.getByRole('button', { name: 'Acertou — dano' }).click();
    await page.getByRole('button', { name: 'Floreio Defensivo' }).click();
    await page.getByRole('button', { name: /^Rolar dano/ }).click();
    // Math.random 0.5: d8 do Floreio = 5
    await expect(page.getByText(/Floreio Defensivo: \+5 no dano; \+5 na sua CA/)).toBeVisible();
    await expect(panel).toContainText('Inspiração de Bardo 2/3');
  });

  test('Sussurros: Lâminas Psíquicas somam 3d6 psíquico no 5º e gastam a Inspiração', async ({ page }) => {
    await open(page, bard('wh5', 5, 'whispers', { inventory: [{ ...SCIMITAR, itemId: 'w-rapier', name: 'Rapieira', weapon: { ...SCIMITAR.weapon, damageDie: 8, damageType: 'perfurante', properties: ['Acuidade'] } }], equipped: { armor: null, shield: null, mainHand: 'c1', offHand: null, ranged: null } }));
    const row = attackRow(page, 'Rapieira');
    await row.getByRole('button', { name: /PERFURANTE/ }).click();
    await page.getByRole('button', { name: 'Lâminas Psíquicas +3d6 psíquico' }).click();
    await page.getByRole('button', { name: /^Rolar dano/ }).click();
    const panel = page.getByRole('region', { name: 'Bardo' });
    await expect(panel).toContainText('Inspiração de Bardo 2/3');
    await row.getByRole('button', { name: /PERFURANTE/ }).click();
    await expect(page.getByRole('button', { name: 'Lâminas Psíquicas +3d6 psíquico' })).toBeDisabled();
  });

  test('Glamour: Manto de Inspiração gasta o dado e a ação bônus', async ({ page }) => {
    await open(page, bard('gl3', 3, 'glamour'));
    const panel = page.getByRole('region', { name: 'Bardo' });
    await panel.getByRole('button', { name: /^Manto de Inspiração/ }).click();
    await expect(panel).toContainText('Inspiração de Bardo 2/3');
    await expect(page.getByRole('button', { name: 'Em mim (5 PV temp.)' })).toBeVisible();
    await expect(panel.getByRole('button', { name: /^Manto de Inspiração/ })).toBeDisabled();
  });

  test('Espíritos: Conexão Mística deixa escolher o conto, que é guardado e contado', async ({ page }) => {
    await open(page, bard('sp14', 14, 'spirits'));
    const sp = page.getByRole('region', { name: 'Bardo' });
    // Conexão Mística: dois d10 iguais (6 e 6) — qualquer conto da tabela
    await sp.getByRole('button', { name: /^Contos do Além/ }).click();
    await sp.getByRole('button', { name: /^10\. Conto do Dragão/ }).click();
    await expect(sp).toContainText('Conto guardado: 10. Conto do Dragão');
    await sp.getByRole('button', { name: /^Contar: Conto do Dragão/ }).click();
    // 4d10 com Math.random 0.5 = 24 de fogo
    await expect(page.getByText(/Conto do Dragão: 24 de fogo/)).toBeVisible();
    await expect(sp.getByRole('button', { name: /^Contos do Além/ })).toBeVisible();
  });
});
