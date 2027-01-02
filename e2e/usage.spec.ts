import { expect, test } from '@playwright/test';

// La pregunta de los datos de uso y su interruptor en Ajustes

const API = 'http://localhost:1338';
const EMAIL = `uso${Date.now()}@example.com`;
const PASSWORD = 'seminari7-test';

// Aquí la pregunta está sin contestar
test.use({ storageState: { cookies: [], origins: [] } });

test.beforeAll(async ({ request }) => {
  await request.post(`${API}/auth/register`, {
    data: { name: 'Marta', email: EMAIL, password: PASSWORD },
  });
});

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Contraseña').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('¿Nos ayudas a mejorar Spotter?');
});

test('Marta dice que no y no se le vuelve a preguntar', async ({ page }) => {
  await page.getByRole('button', { name: 'No, gracias' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.goto('/ajustes');
  await expect(page.getByRole('switch', { name: 'Compartir datos de uso' })).not.toBeChecked();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('Marta acepta y luego cambia de idea en Ajustes', async ({ page }) => {
  await page.getByRole('button', { name: 'Sí, compartir' }).click();

  await page.goto('/ajustes');
  const share = page.getByRole('switch', { name: 'Compartir datos de uso' });
  await expect(share).toBeChecked();

  await share.click();
  await page.reload();
  await expect(share).not.toBeChecked();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('si no contesta, sale desactivado y se le pregunta otra vez', async ({ page }) => {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('switch', { name: 'Compartir datos de uso' })).not.toBeChecked();

  await page.reload();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('en catalán, la pregunta y el interruptor salen en catalán', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('spotter.lang', 'ca'));
  await page.goto('/ajustes');

  await expect(page.getByRole('dialog')).toContainText('Ens ajudes a millorar Spotter?');
  await page.getByRole('button', { name: 'No, gràcies' }).click();
  await expect(page.getByRole('switch', { name: "Compartir dades d'ús" })).toBeVisible();
});
