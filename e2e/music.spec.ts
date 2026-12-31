import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const API = 'http://localhost:1338';
const EMAIL = `music${Date.now()}@example.com`;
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

test('Marta ve la tarjeta de música en Perfil sin cuenta conectada', async ({ page }) => {
  await login(page);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  await page.goto('/perfil');
  const card = page.getByRole('region', { name: 'Música del entreno' });
  await expect(card.getByText('Todavía no tienes ninguna cuenta de música conectada.')).toBeVisible();
});
