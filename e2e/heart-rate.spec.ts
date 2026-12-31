import { expect, test } from '@playwright/test';

// El historial de pulsaciones de Marta en Progreso

const API = 'http://localhost:1338';
// Distinto cada vez, para que no choque con otra ejecución
const EMAIL = `pulsaciones${Date.now()}@example.com`;
const PASSWORD = 'seminari7-test';

test.beforeAll(async ({ request }) => {
  const response = await request.post(`${API}/auth/register`, {
    data: { name: 'Marta', email: EMAIL, password: PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
});

test('Marta apunta y borra sus pulsaciones', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Contraseña').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  await page.goto('/progreso');
  const card = page.getByRole('region', { name: 'Pulsaciones' });
  await expect(card.getByText('Todavía no has apuntado tus pulsaciones')).toBeVisible();

  await card.getByLabel('Tus pulsaciones (lpm)').fill('68');
  await card.getByRole('button', { name: 'Guardar pulsaciones' }).click();
  const item = card.getByRole('listitem').filter({ hasText: '68 lpm' });
  await expect(item).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Pulsaciones' }).getByRole('listitem').filter({ hasText: '68 lpm' }),
  ).toBeVisible();

  await page.getByRole('region', { name: 'Pulsaciones' }).getByRole('button', { name: 'Borrar' }).click();
  await expect(page.getByRole('region', { name: 'Pulsaciones' }).getByText('Todavía no has apuntado tus pulsaciones')).toBeVisible();
});
