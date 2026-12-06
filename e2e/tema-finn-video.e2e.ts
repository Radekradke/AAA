import { test, expect } from './fixtures/test';
import { signIn, WIZARD } from './fixtures/supabase';

// Tema Elfo Sem Mana: Finn animado no menu inicial, na lista de heróis e na ficha
test('tema Finn: vídeo no menu, na lista de heróis e na ficha', async ({ page }) => {
  // os testes rodam com movimento reduzido; aqui o vídeo precisa aparecer
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await signIn(page, 'guest', { characters: [WIZARD], ui: { theme: 'finn', onboarded: true, toursSeen: { sheet: true }, dice3d: false } });
  await page.goto('/');
  const video = page.locator('.fv-finn-video video');
  await expect(video).toHaveAttribute('src', '/themes/finn/finn-arco.mp4');
  await expect(video).toHaveJSProperty('muted', true);
  await expect(video).toHaveJSProperty('loop', true);
  await expect(page.locator('.fv-finn-video')).toHaveAttribute('data-screen', 'inicio');

  await page.goto('/personagens');
  await expect(page.locator('.fv-finn-video')).toHaveAttribute('data-screen', 'herois');

  await page.goto(`/ficha/${WIZARD.id}`);
  await expect(page.locator('.fv-sheet-tab').first()).toBeVisible();
  await expect(page.locator('.fv-finn-video')).toHaveAttribute('data-screen', 'ficha');
  await expect(page.locator('.fv-finn-video video')).toHaveCount(1);
});

test('com movimento reduzido fica a imagem parada do Finn, sem vídeo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signIn(page, 'guest', { characters: [WIZARD], ui: { theme: 'finn', onboarded: true, dice3d: false } });
  await page.goto('/');
  await expect(page.locator('.fv-finn-video img')).toHaveAttribute('src', '/themes/finn/finn-arco.webp');
  await expect(page.locator('.fv-finn-video video')).toHaveCount(0);

  // a chave "Fundo animado" em Configurações liga o vídeo mesmo assim
  await page.goto('/config');
  await page.getByRole('switch', { name: 'Fundo animado' }).click();
  await page.goto('/');
  await expect(page.locator('.fv-finn-video video')).toHaveAttribute('src', '/themes/finn/finn-arco.mp4');
});

test('outro tema não carrega o vídeo do Finn', async ({ page }) => {
  await signIn(page, 'guest', { characters: [WIZARD], ui: { onboarded: true, dice3d: false } });
  await page.goto('/');
  await expect(page.locator('.fv-menu')).toBeVisible();
  await expect(page.locator('.fv-finn-video')).toHaveCount(0);
});
