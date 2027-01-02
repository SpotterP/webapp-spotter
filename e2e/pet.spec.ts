import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const API = 'http://localhost:1338';
const EMAIL = `pet${Date.now()}@example.com`;
const PASSWORD = 'seminari7-test';

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Contraseña').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

test.beforeAll(async ({ request }) => {
  const response = await request.post(`${API}/auth/register`, {
    data: { name: 'Marta', email: EMAIL, password: PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
});

test('Marta elige su mascota desde Perfil y la conserva al recargar', async ({ page }) => {
  await login(page);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  await page.goto('/perfil');
  const card = page.getByRole('region', { name: 'Mi mascota' });
  await expect(card.getByText(/Todavía no has elegido mascota/i)).toBeVisible();

  await card.getByRole('button', { name: 'Estilo fuerte' }).click();
  await card.getByRole('button', { name: 'Dragón' }).click();

  await expect(card.getByText('Tu mascota actual es Dragón.')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Dragón' })).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  const reloadedCard = page.getByRole('region', { name: 'Mi mascota' });
  await expect(reloadedCard.getByText('Tu mascota actual es Dragón.')).toBeVisible();
});
