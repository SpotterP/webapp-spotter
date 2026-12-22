import { expect, test } from '@playwright/test';

test('se abre la pantalla de entrar', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Contraseña')).toBeVisible();
});
