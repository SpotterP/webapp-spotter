### Uso de IA generativa

**Herramienta y modelo utilizado**: Claude Opus 5.6

---

### Prompts

#### Prompt 1:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"¿Cómo funciona el flujo Authorization Code con PKCE para una web que no tiene backend propio? ¿Qué se genera con crypto.subtle y cómo se calcula el code_challenge?"*
- **Respuesta de la IA**:
  Que la web genera un `code_verifier` aleatorio y un `state`, manda el `code_challenge` (SHA-256 del verifier en base64url sin relleno) a Keycloak y, cuando vuelve con un `code`, lo canjea por el access token enviando el verifier original. Así no hace falta `clientSecret` en el navegador. El access token se usa solo para pedir la sesión de Spotter y no se guarda.
- **Incoherencias detectadas**:
  El primer ejemplo usaba el flujo implícito y guardaba el token de Keycloak en `localStorage`. El flujo implícito está desaconsejado y el token no debe quedar en el navegador; la sesión de Spotter ya tiene su propia cookie.
- **Solución / Adaptación manual**:
  Se implementó PKCE (S256) con `sessionStorage` solo para el `state` y el `code_verifier`, y se borran al terminar. El access token se manda a `POST /auth/keycloak` y se descarta. Se añadieron tests para el state incorrecto y la vuelta cancelada.

---

#### Prompt 2:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"¿Por qué crypto.subtle me sale como undefined si abro la web desde el móvil con la IP local? ¿Qué pasa con HTTPS y con localhost?"*
- **Respuesta de la IA**:
  Que `crypto.subtle` solo existe en contextos seguros: HTTPS o `localhost`/`127.0.0.1`. Si la web se abre por `http://192.168.x.x` el navegador no lo considera seguro y no deja usar SHA-256. No es un fallo de Keycloak.
- **Incoherencias detectadas**:
  La IA dio por hecho que `http://localhost:5173` y la IP de la red local se comportaban igual. En la IP no hay `crypto.subtle` y el botón fallaba sin decir por qué.
- **Solución / Adaptación manual**:
  Antes de empezar el login se comprueba `window.crypto?.subtle`. Si no está, se devuelve el motivo `insecure` y la pantalla muestra un mensaje claro en vez de dejar el botón colgado.

---

#### Prompt 3:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"En React con StrictMode el efecto de /login se ejecuta dos veces y el code de Keycloak solo se puede canjear una vez. ¿Cómo evito que la segunda ejecución falle?"*
- **Respuesta de la IA**:
  Que el `code` es de un solo uso y que en desarrollo React monta, desmonta y vuelve a montar el efecto. Hay que guardar la promesa del canje en una variable de módulo o en un `ref` y reutilizarla si llega la misma llamada, además de limpiar la URL con `history.replaceState` para que no quede `?code=...` visible.
- **Incoherencias detectadas**:
  La primera solución era ignorar el segundo efecto con un `useRef` booleano, pero StrictMode lo reinicia al desmontar y el canje se lanzaba otra vez. Tampoco limpiaba la URL.
- **Solución / Adaptación manual**:
  El canje se guarda como promesa compartida por `state` y se limpia la query al terminar. Se comprueba que el `state` recibido coincide con el guardado antes de canjear. Se añadió un test que simula la doble ejecución.

---

#### Prompt 4:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"¿Cómo se configura Keycloak para que la web vuelva a /login y cómo se añaden Google y GitHub sin poner los secretos en el repositorio?"*
- **Respuesta de la IA**:
  Que en el cliente público de la web hay que poner la URL de la app en Valid Redirect URIs y su origen en Web Origins. Los proveedores de identidad se dan de alta en Keycloak con su client ID y client secret, y el secreto se pega en la consola de Keycloak o se pasa por variable de entorno al arrancarlo, nunca en archivos versionados.
- **Incoherencias detectadas**:
  La IA propuso primero meter las credenciales de Google en `.env.example` y en el `Dockerfile`. Eso deja los secretos en el repo y en la imagen.
- **Solución / Adaptación manual**:
  En la web solo se pasa `VITE_KEYCLOAK_URL` como `ARG` del `Dockerfile` y en el CI. El realm lleva las URLs de vuelta y los proveedores, pero los secretos de Google y GitHub se configuran fuera del repo. Se revisó que `.env.example` no tuviera valores reales.

---

#### Prompt 5:
- **Model**: Claude Opus 5.6
- **Prompt literal**:
  > *"¿Cómo pruebo el flujo PKCE y el botón de Keycloak con Vitest sin abrir un navegador ni levantar Keycloak?"*
- **Respuesta de la IA**:
  Que se puede simular `window.location`, `sessionStorage` y `fetch`, y usar `crypto.subtle` de Node para que el SHA-256 sea real. Así se comprueba que el `code_challenge`, el `state` y la petición a `/auth/keycloak` son los esperados sin depender de la red.
- **Incoherencias detectadas**:
  El entorno de Vitest configurado es Node, no jsdom: no había `window` ni `sessionStorage`. La IA supuso que existían y los tests ni arrancaban.
- **Solución / Adaptación manual**:
  Se montó un `sessionStorage` de mentira y se sustituyó `window.location` en los tests. Se cubren login correcto, cancelación, error de Keycloak, falta de HTTPS y vuelta con state incorrecto.

---
