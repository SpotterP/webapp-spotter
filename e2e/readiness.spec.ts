import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const API = 'http://localhost:1338';
const EMAIL = `readiness${Date.now()}@example.com`;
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

test('Marta consulta y actualiza su recuperación diaria', async ({ page }) => {
  await login(page);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  const card = page.getByRole('region', { name: 'Recuperación de hoy' });
  await expect(card.getByText(/Faltan datos para valorar tu descanso/i)).toBeVisible();
  await card.getByLabel('Horas de sueño').fill('8');
  await card.getByRole('button', { name: 'Ánimo 5 de 5' }).click();
  await card.getByRole('button', { name: 'Guardar señales' }).click();
  await expect(card.getByText('Óptima')).toBeVisible();
  await expect(card).toContainText('8');

  await page.reload();
  await expect(page.getByRole('region', { name: 'Recuperación de hoy' }).getByText('Óptima')).toBeVisible();
});
