# Spotter - Web App

Web de Spotter en React para consultar rutinas y perfil con la API [backend-spotter](https://github.com/SpotterP/backend-spotter).

## Instalar las dependencias

```bash
npm install
```

Hace falta el backend arrancado con su MongoDB (ver su [README](https://github.com/SpotterP/backend-spotter#readme): `npm install`, `cp .env.example .env`, `npm run seed` y `npm run dev`).

Toda la configuración de la API está en un solo sitio en [`src/config.ts`](src/config.ts) mediante la variable `VITE_API_URL`. Por defecto apunta a `http://localhost:1337`. Para cambiarla sin tocar código, se puede crear un archivo `.env.local` a partir de `.env.example`:

```bash
cp .env.example .env.local
```

## Imágenes Docker y URL de la API

La URL de la API se compila dentro del bundle (`VITE_API_URL` es un build-arg del `Dockerfile`), así que no se puede cambiar con variables de entorno del contenedor: cada imagen lleva la suya. El CI (`.github/workflows/ci.yml`) publica en GHCR según la rama:

| Rama | Imagen | URL de la API (variable de Actions) |
|---|---|---|
| `dev` | `ghcr.io/spotterp/webapp-spotter:dev` | `VITE_API_URL_DEV` |
| `main` | `ghcr.io/spotterp/webapp-spotter:latest` | `VITE_API_URL` |

Las dos se crean en GitHub, en Settings > Secrets and variables > Actions > Variables (no como secrets: terminan en el JS público). Si falta la de la rama, el build falla con un aviso. Para probar en local con Docker:

```bash
docker build --build-arg VITE_API_URL=http://localhost:1337 -t webapp-spotter .
```

## Ejecutar

Mientras programas, arranca Vite en modo desarrollo:

```bash
npm run dev
```

Queda disponible en <http://localhost:5173>. Para entrar se puede usar el usuario normal de prueba del seed del backend: `user@example.com` / `seminari7`, o registrar un usuario nuevo en la pantalla de registro.

Para compilar la versión de producción:

```bash
npm run build
```

## Entrar con Keycloak

El login enseña "Entrar con Keycloak" si hay `VITE_KEYCLOAK_URL` (en local, `http://localhost:8080`). También se pueden cambiar `VITE_KEYCLOAK_REALM` (`spotter`) y `VITE_KEYCLOAK_CLIENT_ID` (`spotter-app`). Ninguna es un secreto.

En las imágenes que publica el CI, la dirección sale de las variables del repo `VITE_KEYCLOAK_URL` (`main`) y `VITE_KEYCLOAK_URL_DEV` (`dev`); el realm y el cliente, de `VITE_KEYCLOAK_REALM` y `VITE_KEYCLOAK_CLIENT_ID`, iguales para las dos. Van en Settings → Secrets and variables → Actions → Variables. Tiene que ser la misma dirección que `KEYCLOAK_URL` de la API, y `https://<web>/login` tiene que estar en los `redirectUris` del cliente de Keycloak.

1. Levanta el Keycloak y la API de `backend-spotter` (ver "Entrar con Keycloak" en su README), con `KEYCLOAK_URL=http://localhost:8080` en la API.
2. En el `.env` de la web: `VITE_KEYCLOAK_URL=http://localhost:8080`, y `npm run dev`.
3. Usa Google, GitHub o un usuario de prueba del realm (`marta@example.com`).

- Flujo Authorization Code + PKCE: Keycloak vuelve a `/login`, que tiene que estar en los `redirectUris` del cliente (en otro servidor, añadirlo).
- "Cerrar sesión" cierra la de Spotter, no la de Keycloak: el siguiente "Entrar con Keycloak" puede entrar sin pedir la contraseña.

## Estadísticas de uso (Matomo)

Si el usuario acepta compartir sus datos de uso, la web apunta en [Matomo](https://matomo.org) los ejercicios que se buscan al editar una rutina y no están en el catálogo. No manda nada más: ni las pantallas, ni la dirección de la página, ni quién es el usuario. Se ven en Comportamiento → Búsqueda interna.

Para activarlo, en el `.env.local` de la web: `VITE_MATOMO_URL` (por ejemplo, `http://localhost:8080`) y `VITE_MATOMO_SITE_ID` (`1`). Sin la URL, no se carga Matomo.

## Linter y hook de Git

El linter es [Oxlint](https://oxc.rs/docs/guide/usage/linter) (el mismo que el backend), con sus reglas en `.oxlintrc.json`:

```bash
npm run lint        # analiza src/
npm run lint:fix    # aplica las correcciones automáticas
```

Al hacer `npm install` se activa solo un hook de Git (`.githooks/pre-commit`, lo configura el script `prepare`).
Antes de cada `git commit` pasa `npm run lint`: si el linter encuentra un error, el commit se cancela y dice qué arreglar.
Se puede saltar una vez con `git commit --no-verify`, pero lo normal es arreglar el aviso.

## Pantallas

Sin sesión, cualquier página protegida redirige a `/login`.

| Ruta | Pantalla | Quién puede | Qué hace |
|---|---|---|---|
| `/login` | Iniciar sesión | solo sin sesión | Pide email y contraseña a `POST /auth/login`, guarda los tokens y el usuario, y redirige a la app |
| `/olvide-contrasena` | Recuperar contraseña | solo sin sesión | Pide el email (`POST /auth/forgot-password`) y dice lo mismo exista la cuenta o no. Se llega desde el enlace "¿Has olvidado la contraseña?" del login |
| `/restablecer?token=...` | Contraseña nueva | solo sin sesión | La página a la que lleva el enlace del correo: elige la contraseña nueva (`POST /auth/reset-password`) y vuelve al login con el aviso. Si el enlace no vale, ya se usó o ha caducado (1 hora), lo dice y ofrece pedir otro |
| `/registro` | Crear cuenta | solo sin sesión | Registra un usuario nuevo con rol `USER` (`POST /auth/register`), sin token, y lleva al login con aviso de confirmación |
| `/rutinas` | Mis rutinas | con sesión | Lista de rutinas del usuario, creación y eliminación. El botón **"Desde una plantilla"** abre un diálogo con las plantillas de rutina (`GET /workout-templates`: full body, empuje, tirón, pierna), cada una con su descripción y sus ejercicios con series y repeticiones; "Copiar a mis rutinas" (`POST /workout-templates/:id/copy`) crea una rutina nueva del usuario, sin días, con "(2)" si ya tiene una con ese nombre, y la deja en la lista para editarla |
| `/rutinas/:id` | Editar rutina | con sesión | Detalle y edición de rutina (en desarrollo) |
| `/calendario` | Calendario | con sesión | La semana de lunes a domingo, un día por fila, con las rutinas que el usuario tiene en cada día (`GET /users/me/workouts`); el día de hoy sale marcado. Desde aquí se organiza la semana entera, y cada cambio se ve al instante y se guarda con `PUT /users/me/workouts/:id` (solo nombre y días; si falla al guardar, la rutina vuelve a como estaba y se avisa): **mover** una rutina a otro día arrastrándola (o con "Mover a…"), **añadir** una rutina a un día con "Añadir rutina…" (vale una que no tiene día o una que ya está en otros), **quitar** una rutina de un día con la × (no se borra la rutina) y la zona **"Sin día"**, con las rutinas que no están en ningún día, desde donde se arrastran a un día; arrastrar una rutina a esa zona la quita del día de donde sale. Al pulsar una rutina se abre su edición (`/rutinas/:id`). Los selectores se ven en los móviles y con el teclado |
| `/progreso` | Progreso | con sesión | Resumen del progreso (`GET /users/me/progress`) y lista de entrenamientos realizados (`GET /users/me/sessions`). Se actualiza sola en tiempo real, ver más abajo. Debajo del resumen hay las **estadísticas por ejercicio** (`GET /users/me/progress/exercises/:id`): se elige un ejercicio de los que se han hecho y salen su peso máximo, su mejor serie, su volumen total y el número de entrenamientos, con una gráfica de su evolución entrenamiento a entrenamiento (peso máximo o volumen, uno a la vez), un tooltip con el valor y la fecha al pasar el ratón o enfocar un punto con el teclado, y una tabla con los mismos datos. Se vuelven a pedir solas cuando se guarda un entrenamiento nuevo. También están las **medidas corporales** (`GET`, `POST` y `DELETE /users/me/body-measurements`): pecho, cintura, cadera, brazo y muslo en cm, con la gráfica de cada una y borrado |
| `/perfil` | Perfil | con sesión | Muestra el nombre y el correo del usuario. Tiene dos formularios: **Editar perfil** (nombre y email, `PUT /users/me`; un email repetido da error y el perfil no cambia) y **Cambiar contraseña** (`PUT /users/me/password`: la actual, la nueva dos veces y el indicador de fortaleza; si la actual no es correcta sale junto a su campo y la sesión sigue abierta). Al cambiar la contraseña el servidor cierra todas las sesiones: la web borra la sesión y vuelve al login con el aviso "Contraseña cambiada" |
| `/progreso/:id` (fotos) | Fotos del entrenamiento | con sesión | En el detalle se añaden hasta 5 fotos JPG o PNG, se elige si las ves solo tú o también tus amigas y se borran (`/users/me/sessions/:sessionId/photos`) |
| `/perfil/entrenos` | Mis entrenos | con sesión | Todos los entrenamientos, el más reciente primero, de 20 en 20 al llegar al final (`GET /users/me/sessions`). En Perfil salen los tres últimos |
| cualquier otra | — | — | Redirige a `/rutinas` (o a `/login` si no hay sesión) |

## Tiempo real (Socket.IO)

La pantalla **Progreso** se actualiza sola cuando se guarda un entrenamiento, en la web, en la app o en otro dispositivo, sin recargar la página.
Usa Socket.IO (`socket.io-client`, en `src/api/realtime.ts`) con la misma URL que la API, igual que la pestaña Progreso de la app:

- Al abrir la pantalla carga los datos y después abre la conexión con el token de la sesión. Al salir de la pantalla o cerrar sesión, la cierra.
- Cuando el backend emite `session:created`, la pantalla vuelve a pedir el resumen y la lista.
- Si no se puede conectar (servidor caído o token que no vale), la pantalla sigue funcionando y no sale ningún error.

## Tests end-to-end (Minim 2)

```bash
npm run test:e2e
```

Playwright abre la web en Chromium (puerto 5174) y la usa como Marta contra el backend de verdad: `e2e/backend.js`
levanta `backend-spotter` en el 1338 con un MongoDB en memoria que se borra al terminar. Los recorridos son el
registro, entrar, la contraseña incorrecta, crear una rutina, ver un entrenamiento y el acceso sin sesión.

Hace falta el backend al lado (`../backend-spotter`, o `BACKEND_DIR` con su ruta) con sus dependencias instaladas, y el
navegador:

```bash
npx playwright install chromium
```

El CI los ejecuta en su propio job (`End-to-end tests`), y la imagen de Docker no se publica si fallan. El trabajo
del Minim 2 está contado en [IA_LOG.md](IA_LOG.md).

## Qué queda fuera de la demo

Esta demo web cubre el flujo de autenticación, renovación de token por refresh, navegación protegida, listado y edición de rutinas, calendario de la semana (añadir, quitar y mover rutinas de día), perfil y progreso con avisos en tiempo real. El seguimiento de entrenamientos activos y el registro de series quedan en la app móvil.
