### Uso de IA generativa

**Herramienta y modelo utilizado**: Claude Opus 5.6

---

### Prompts

#### Prompt 1:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"Veo que y ahy algunos test pero estos no son End to end, ¿no?"*
- **Respuesta de la IA**:
  Que en la web no. Había tests unitarios con Vitest, pero ninguno abría la web en un navegador ni usaba el backend real. Propuso añadir Playwright y ejecutarlo contra el backend de verdad, con un MongoDB en memoria que se borra al terminar.
- **Incoherencias detectadas**:
  Los tests dependen de otro repositorio: `e2e/backend.js` busca el backend en la carpeta de al lado, así que sin `backend-spotter` descargado y con sus dependencias instaladas no arrancan.
- **Solución / Adaptación manual**:
  La carpeta del backend se puede cambiar con la variable `BACKEND_DIR`, y así el CI usa la copia que descarga.

---

#### Prompt 2:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"¿Cómo instalo Playwright y cómo se configura? Ponme un ejemplo de cómo se usa, que se registre, entre y cambie de página, para basarme en él al hacer los demás."*
- **Respuesta de la IA**:
  Se instala el paquete y después el navegador que usan los tests:

```bash
npm install -D @playwright/test
npx playwright install chromium
```

  Se configura en `playwright.config.ts`: `testDir` es la carpeta de los tests, `baseURL` es la dirección de la web y `webServer` son los programas que Playwright arranca antes de empezar y cierra al terminar.

```ts
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:5174', locale: 'es-ES' },
  webServer: [
    { command: 'node e2e/backend.js', url: 'http://localhost:1338/ping' },
    {
      command: 'npx vite --port 5174 --strictPort',
      url: 'http://localhost:5174',
      env: { VITE_API_URL: 'http://localhost:1338' },
    },
  ],
});
```

  Un test sigue siempre los mismos pasos: abrir una página (`goto`), buscar algo como lo haría una persona (`getByLabel`, `getByRole`), usarlo (`fill`, `click`) y comprobar el resultado (`expect`). Se lanzan con `npm run test:e2e`.

```ts
test('una persona se registra, entra y cambia de página', async ({ page }) => {
  const email = `ejemplo${Date.now()}@example.com`;

  // Registrarse
  await page.goto('/registro');
  await page.getByLabel('Nombre').fill('Marta');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('seminari7-test');
  await page.getByLabel('Repite la contraseña').fill('seminari7-test');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  // Entrar
  await expect(page).toHaveURL('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill('seminari7-test');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Marta' })).toBeVisible();

  // Cambiar de página
  await page.getByRole('link', { name: 'Progreso' }).click();
  await expect(page).toHaveURL('/progreso');
});
```

- **Incoherencias detectadas**:
  En el ejemplo abría `/register`, pero en nuestra web la ruta es `/registro`, y el test se quedaba esperando un campo que no existía.
- **Solución / Adaptación manual**:
  Se cambió la ruta por `/registro` y el ejemplo pasa contra el backend real.

---

#### Prompt 3:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"¿Cómo hago en el CI para que los tests de Playwright usen el backend real, si está en otro repo?"*
- **Respuesta de la IA**:
  En el CI no existe la carpeta de al lado, así que el job tiene que descargar los dos repositorios. `actions/checkout` se usa dos veces: una para la web y otra para `SpotterP/backend-spotter`, que se guarda en la carpeta `backend`. Como ese repo es público, no hace falta ningún token. Después se instalan las dependencias de los dos y el navegador, y se le dice a los tests dónde está el backend con `BACKEND_DIR`. No hace falta un servicio de MongoDB, porque `e2e/backend.js` arranca uno en memoria.

```yaml
# El backend, en la carpeta backend
- uses: actions/checkout@v4
  with:
    repository: SpotterP/backend-spotter
    ref: dev
    path: backend

- run: npm ci
  working-directory: backend

- run: npm run test:e2e
  env:
    BACKEND_DIR: backend
```

- **Incoherencias detectadas**:
  - El job usa la rama `dev` del backend. Si alguien rompe algo ahí, el CI de la web sale en rojo aunque la web no haya cambiado.
  - El workflow solo se lanzaba con `dev` y `main`, así que en la rama `minim2_moha` no se habría ejecutado.
- **Solución / Adaptación manual**:
  Se dejó `dev`, porque es la versión del backend con la que tiene que funcionar la web, y se añadió `minim2_moha` a las ramas del workflow. La imagen de Docker no se publica si fallan los tests (`needs: [verify, e2e]`).
