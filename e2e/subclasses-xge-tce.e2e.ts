import { test, expect } from './fixtures/test';
import type { Page } from '@playwright/test';
import { signIn, WIZARD } from './fixtures/supabase';

const LONGSWORD = {
  uid: 'l1', itemId: 'w-longsword', name: 'Espada Longa', category: 'weapon', note: '', rarity: 'comum', weight: 1.5, quantity: 1, favorite: false, attuned: false,
  weapon: { damageDice: 1, damageDie: 8, damageType: 'cortante', type: 'martial', range: 'melee', properties: ['Versátil'], versatileDie: 10 },
};
const hero = (id: string, classId: string, level: number, subclassId: string, extra: Record<string, unknown> = {}) => ({
  ...WIZARD, id, name: 'Teste', raceId: 'human', subraceId: null, classId, level, subclassId,
  classLevels: [{ classId, level }], baseAbilities: { str: 10, dex: 14, con: 14, int: 16, wis: 12, cha: 18 },
  choices: {}, knownSpells: [], preparedSpells: [], hpCurrent: 40, levelHistory: [], inventory: [],
  equipped: { armor: null, shield: null, mainHand: null, offHand: null, ranged: null },
  combat: { ...(WIZARD.combat as Record<string, unknown>), resources: {}, marks: [], conditions: [], hpTemp: 0, spellSlots: {} },
  ...extra,
});

async function open(page: Page, h: { id: string }) {
  await signIn(page, 'guest', { characters: [h], ui: { onboarded: true, toursSeen: { sheet: true }, dice3d: false } });
  await page.goto(`/ficha/${h.id}`);
  await page.evaluate(() => { Math.random = () => 0.5; });
  await page.locator('.fv-sheet-tab', { hasText: 'Combate' }).click();
}

test.describe('subclasses do Xanathar e do Tasha na mesa', () => {
  test('Lâmina Maldita: ataca com CAR; a maldição soma a proficiência no dano e cura ao matar', async ({ page }) => {
    await open(page, hero('hx5', 'warlock', 5, 'hexblade', { inventory: [LONGSWORD], equipped: { armor: null, shield: null, mainHand: 'l1', offHand: null, ranged: null } }));
    const panel = page.getByRole('region', { name: 'A Lâmina Maldita' });
    await expect(panel).toContainText('Guerreiro Maldito');
    // CAR 19 (+4) + proficiência 3
    await expect(page.getByRole('button', { name: /ACERTO com Espada Longa/ }).first()).toContainText('+7');
    await panel.getByRole('button', { name: /^Maldição da Lâmina/ }).click();
    await expect(panel.getByRole('button', { name: /^Alvo amaldiçoado morreu/ })).toBeVisible();
    await page.getByRole('button', { name: /CORTANTE de Espada Longa/ }).first().click();
    await expect(page.getByRole('button', { name: 'Maldição da Lâmina +3' })).toBeVisible();
  });

  test('Cantor da Lâmina: a Canção gasta o uso e liga o bônus de CA', async ({ page }) => {
    await open(page, hero('bs2', 'wizard', 2, 'bladesinging'));
    const panel = page.getByRole('region', { name: 'Cantor da Lâmina' });
    await panel.getByRole('button', { name: /^Canção da Lâmina/ }).click();
    await expect(panel).toContainText('Canção ativa: +3 CA, +3 m');
    await expect(panel.getByRole('button', { name: /^Encerrar Canção da Lâmina/ })).toBeVisible();
  });

  test('Samurai: Espírito de Luta gasta 1 de 3 e dá 5 PV temporários', async ({ page }) => {
    await open(page, hero('sm3', 'fighter', 3, 'samurai'));
    const panel = page.getByRole('region', { name: 'Samurai' });
    await expect(panel).toContainText('Espírito de Luta: 3/3');
    await panel.getByRole('button', { name: /^Espírito de Luta/ }).click();
    await expect(panel).toContainText('Espírito de Luta: 2/3');
    await expect(page.getByRole('button', { name: /^PV temporários: 5/ })).toBeVisible();
  });

  test('Matador de Monstros: marcar a presa liga +1d6 no dano da arma', async ({ page }) => {
    await open(page, hero('ms3', 'ranger', 3, 'monsterslayer', { inventory: [LONGSWORD], equipped: { armor: null, shield: null, mainHand: 'l1', offHand: null, ranged: null } }));
    const panel = page.getByRole('region', { name: 'Matador de Monstros' });
    await panel.getByRole('button', { name: /^Presa do Matador/ }).click();
    await expect(panel.getByRole('button', { name: /^Trocar a presa/ })).toBeVisible();
    await page.getByRole('button', { name: /CORTANTE de Espada Longa/ }).first().click();
    await expect(page.getByRole('button', { name: 'Presa do Matador +1d6' })).toBeVisible();
  });

  test('Celestial: Luz Curativa gasta dados da reserva', async ({ page }) => {
    await open(page, hero('ce3', 'warlock', 3, 'celestial'));
    const panel = page.getByRole('region', { name: 'O Celestial' });
    await expect(panel.getByRole('button', { name: /^Luz Curativa 1d6/ })).toContainText('4/4 dados');
    await panel.getByRole('button', { name: /^Luz Curativa 4d6/ }).click();
    await expect(panel.getByRole('button', { name: /^Luz Curativa 1d6/ })).toBeDisabled();
  });
});
