import { test, expect } from './fixtures/test';
import { signIn, WIZARD } from './fixtures/supabase';

// Vantagens guardadas: só um contador na aba Jogar; a mesa decide como cada uma funciona
test('guardar e usar vantagens na aba Jogar, com desfazer', async ({ page }) => {
  await signIn(page, 'guest', { characters: [WIZARD], ui: { onboarded: true, toursSeen: { sheet: true }, dice3d: false } });
  await page.goto(`/ficha/${WIZARD.id}`);
  const row = page.locator('.fv-mesa-stored');
  await expect(row).toContainText('Vantagens guardadas');
  const count = row.locator('.fv-mesa-res-left');
  const use = row.getByRole('button', { name: /Usar 1 vantagem/ });
  await expect(count).toHaveText('0');
  await expect(use).toBeDisabled();

  await row.getByRole('button', { name: 'Guardar 1 vantagem' }).click();
  await row.getByRole('button', { name: 'Guardar 1 vantagem' }).click();
  await expect(count).toHaveText('2');

  await use.click();
  await expect(count).toHaveText('1');
  await expect(page.getByText('Vantagem usada · restam 1.')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(count).toHaveText('2');

  // fica guardado ao recarregar
  await page.reload();
  await expect(page.locator('.fv-mesa-stored .fv-mesa-res-left')).toHaveText('2');
});
