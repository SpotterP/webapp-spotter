import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Los recorridos de Marta por la web

const API = 'http://localhost:1338';
// Distintos cada vez, para que no choquen con los de otra ejecución
const EMAIL = `marta${Date.now()}@example.com`;
const EXERCISE = `Sentadilla ${Date.now()}`;
const PASSWORD = 'seminari7-test';

async function login(page: Page, password: string, email = EMAIL) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

// Antes de los tests: Marta tiene una cuenta y un entrenamiento guardado
test.beforeAll(async ({ request }) => {
  await request.post(`${API}/auth/register`, {
    data: { name: 'Marta', email: EMAIL, password: PASSWORD },
  });
  const loginResponse = await request.post(`${API}/auth/login`, {
    data: { email: EMAIL, password: PASSWORD },
  });
  const { token } = await loginResponse.json();
  const headers = { Authorization: `Bearer ${token}` };

  const exerciseResponse = await request.post(`${API}/users/me/exercises`, {
    headers,
    data: { name: EXERCISE, category: 'LEGS' },
  });
  const { exercise } = await exerciseResponse.json();

  const sessionResponse = await request.post(`${API}/users/me/sessions`, {
    headers,
    data: {
      startedAt: '2026-11-17T18:00:00.000Z',
      finishedAt: '2026-11-17T19:00:00.000Z',
      exercises: [{ exercise: exercise._id, sets: [{ reps: 10, weight: 60 }] }],
    },
  });
  expect(sessionResponse.status()).toBe(201);
});

test('Marta entra y ve su inicio', async ({ page }) => {
  await login(page, PASSWORD);

  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();
});

test('con la contraseña equivocada ve un error', async ({ page }) => {
  await login(page, 'no-es-esta');

  await expect(page.getByRole('alert')).toHaveText('Email o contraseña incorrectos');
  await expect(page).toHaveURL('/login');
});

test('Marta encuentra su entrenamiento', async ({ page }) => {
  await login(page, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  await page.goto('/perfil/entrenos');
  await page.getByRole('link', { name: 'Entrenamiento libre' }).click();

  await expect(page.getByRole('table', { name: EXERCISE })).toContainText('60 kg');
});

test('Marta se registra y entra', async ({ page }) => {
  const email = `nueva${Date.now()}@example.com`;

  await page.goto('/registro');
  await page.getByLabel('Nombre').fill('Marta');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Repite la contraseña').fill(PASSWORD);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page).toHaveURL('/login');

  await login(page, PASSWORD, email);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();
});

test('Marta crea una rutina y la ve en su lista', async ({ page }) => {
  await login(page, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  await page.goto('/plan');
  await page.getByLabel('Nueva rutina').fill('Pierna');
  await page.getByRole('button', { name: 'Crear rutina' }).click();
  await expect(page).toHaveURL(/\/rutinas\/.+/);

  await page.goto('/plan');
  await expect(page.getByRole('link', { name: 'Editar Pierna' })).toBeVisible();
});

test('sin iniciar sesión no se ve el progreso', async ({ page }) => {
  await page.goto('/progreso');

  await expect(page).toHaveURL('/login');
});

test('Marta apunta, edita y borra un suplemento desde su perfil', async ({ page }) => {
  await login(page, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  await page.goto('/perfil');
  const section = page.getByRole('region', { name: 'Mis suplementos' });
  await expect(section.getByText('Todavía no tienes suplementos.')).toBeVisible();

  await section.getByLabel('Nombre').fill('Creatina');
  await section.getByLabel('Dosis (opcional)').fill('5 g');
  await section.getByLabel('Hora del recordatorio (opcional)').fill('08:30');
  await section.getByLabel('Nota (opcional)').fill('Con agua');
  await section.getByRole('button', { name: 'Añadir suplemento' }).click();

  await expect(section.getByText('Creatina')).toBeVisible();
  await expect(section.getByText('08:30')).toBeVisible();

  await section.getByRole('button', { name: 'Editar' }).click();
  await section.getByLabel('Hora del recordatorio (opcional)').fill('09:00');
  await section.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(section.getByText('09:00')).toBeVisible();

  await section.getByRole('button', { name: 'Borrar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Borrar' }).click();
  await expect(section.getByText('Todavía no tienes suplementos.')).toBeVisible();
});

test('en el móvil el menú no tapa la pantalla y Marta llega a Ajustes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await login(page, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  // El menú es una barra pequeña pegada abajo
  const menu = await page.locator('.sidebar').boundingBox();
  expect(menu!.height).toBeLessThan(80);
  expect(menu!.y).toBeGreaterThan(600);

  await page.goto('/perfil');
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
});
