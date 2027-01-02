import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Las búsquedas de ejercicios sin resultados que se apuntan en Matomo.
// El Matomo es de mentira: se mira lo que la web le deja en la cola (window._paq)

const API = 'http://localhost:1338';
const EMAIL = `matomo${Date.now()}@example.com`;
const EXERCISE = `Sentadilla ${Date.now()}`;
const PASSWORD = 'seminari7-test';
const MATOMO = 'http://matomo.test/**';

// Aquí la pregunta de los datos de uso está sin contestar
test.use({ storageState: { cookies: [], origins: [] } });

test.beforeAll(async ({ request }) => {
  await request.post(`${API}/auth/register`, {
    data: { name: 'Marta', email: EMAIL, password: PASSWORD },
  });
  const response = await request.post(`${API}/auth/login`, { data: { email: EMAIL, password: PASSWORD } });
  const { token } = await response.json();
  await request.post(`${API}/users/me/exercises`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { name: EXERCISE, category: 'LEGS' },
  });
});

// Contesta a la pregunta y abre el buscador de ejercicios de una rutina nueva.
// El nombre cambia en cada test porque no puede haber dos rutinas iguales
async function openPicker(page: Page, answer: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Contraseña').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('button', { name: answer }).click();
  await page.goto('/plan');
  await page.getByLabel('Nueva rutina').fill(`Pierna ${Date.now()}`);
  await page.getByRole('button', { name: 'Crear rutina' }).click();
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click();
  return page.getByRole('searchbox', { name: 'Buscar' });
}

function searches(page: Page) {
  return page.evaluate<[string, number][]>(
    "(window._paq ?? []).filter((item) => item[0] === 'trackSiteSearch').map((item) => [item[1], item[3]])",
  );
}

test('solo se apunta la búsqueda completa que no encuentra nada', async ({ page }) => {
  await page.route(MATOMO, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  const search = await openPicker(page, 'Sí, compartir');

  // Una que sí está no se manda
  await search.fill('Sentadilla');
  await expect(page.getByRole('button', { name: EXERCISE })).toBeVisible();
  await page.waitForTimeout(2500);
  expect(await searches(page)).toEqual([]);

  // "hip" tampoco encuentra nada, pero Marta sigue escribiendo
  await search.fill('hip');
  await expect(page.getByText('No hay ejercicios que coincidan.')).toBeVisible();
  await search.pressSequentially(' thrust', { delay: 100 });
  await expect.poll(() => searches(page)).toEqual([['hip thrust', 0]]);

  await page.waitForTimeout(2500);
  expect(await searches(page)).toEqual([['hip thrust', 0]]);
});

test('si la búsqueda falla, se ve el error y no se apunta', async ({ page }) => {
  const search = await openPicker(page, 'Sí, compartir');
  await expect(page.getByRole('button', { name: EXERCISE })).toBeVisible();

  await page.route(`${API}/exercises?*`, (route) => route.abort());
  await search.fill('hip thrust');

  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await page.waitForTimeout(2500);
  expect(await searches(page)).toEqual([]);
});

test('sin permiso no se carga Matomo', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  const search = await openPicker(page, 'No, gracias');

  await search.fill('hip thrust');
  await expect(page.getByText('No hay ejercicios que coincidan.')).toBeVisible();
  await page.waitForTimeout(2500);

  expect(requests.filter((url) => url.startsWith('http://matomo.test'))).toEqual([]);
});

test('con Matomo apagado el buscador funciona igual', async ({ page }) => {
  await page.route(MATOMO, (route) => route.abort());
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const search = await openPicker(page, 'Sí, compartir');

  const failed = page.waitForEvent('requestfailed', (request) => request.url().includes('matomo.js'));
  await search.fill('hip thrust');
  await failed;

  await search.fill('Sentadilla');
  await expect(page.getByRole('button', { name: EXERCISE })).toBeVisible();
  expect(errors).toEqual([]);
});
