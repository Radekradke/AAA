import { test, expect } from './fixtures/test';
import { signIn } from './fixtures/supabase';

/**
 * Temas oferecidos: Véu Astral, Elfo Sem Mana, Corte Carmesim, Eclipse e Guilda Rubra.
 * Os outros (inclusive Lira de Orfeu e Lua de Ártemis) continuam no código, só escondidos (THEME_ORDER em
 * src/data/themes.ts). Quem tinha um deles salvo abre no Véu Astral.
 */
test.describe('temas oferecidos', () => {
  for (const escondido of ['frio', 'orfeu', 'artemis']) test(`quem tinha um tema escondido (${escondido}) salvo abre no Véu Astral, sem piscar a cor errada`, async ({ page }) => {
    await signIn(page, 'guest', { characters: [], ui: { theme: escondido, onboarded: true } });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'astral');
    await expect(page.locator(`link[data-css="theme-${escondido}"]`)).toHaveCount(0);
    // a tela de abertura também já tinha pintado com as cores do Véu Astral
    const bootBg = await page.evaluate(() => document.documentElement.style.getPropertyValue('--boot-bg'));
    expect(bootBg.toLowerCase()).toBe('#0e0a24');
  });

  test('Configurações mostra só os 5 temas, e escolher um troca na hora', async ({ page }) => {
    await signIn(page, 'guest', { characters: [] });
    await page.goto('/config');
    const temas = page.getByRole('radiogroup', { name: 'Tema visual' }).getByRole('radio');
    await expect(temas).toHaveCount(5);
    await expect(temas).toContainText(['Véu Astral', 'Elfo Sem Mana', 'Corte Carmesim', 'Eclipse', 'Guilda Rubra']);
    await temas.filter({ hasText: 'Corte Carmesim' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'carmesim');
  });
});
