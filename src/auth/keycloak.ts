// Entrar con Keycloak: Authorization Code + PKCE (S256).
import { KEYCLOAK_CLIENT_ID, KEYCLOAK_REALM, KEYCLOAK_URL } from '../config';

const PENDING_KEY = 'spotter.keycloak';

interface Pending {
  state: string;
  verifier: string;
  from?: string;
}

export interface KeycloakResult {
  accessToken: string;
  from?: string;
}

// 'cancelled': Marta lo ha cancelado. 'failed': cualquier otro problema. 'insecure': la web no va por HTTPS
export class KeycloakError extends Error {
  reason: 'cancelled' | 'failed' | 'insecure';
  constructor(reason: KeycloakError['reason']) {
    super(reason);
    this.reason = reason;
  }
}

export interface KeycloakConfig {
  url: string;
  realm: string;
  clientId: string;
}

const defaults = (): KeycloakConfig => ({
  url: KEYCLOAK_URL,
  realm: KEYCLOAK_REALM,
  clientId: KEYCLOAK_CLIENT_ID,
});

const endpoint = (config: KeycloakConfig, name: 'auth' | 'token') =>
  `${config.url}/realms/${encodeURIComponent(config.realm)}/protocol/openid-connect/${name}`;

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const randomText = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));

export async function codeChallenge(verifier: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(hash));
}

// Guarda el state y el code_verifier y devuelve la dirección de Keycloak a la que hay que ir
export async function prepareKeycloakLogin(
  redirectUri: string,
  from: string | undefined,
  storage: Storage,
  config: KeycloakConfig = defaults(),
): Promise<string> {
  // Sin HTTPS (salvo en localhost) el navegador no da crypto.subtle
  if (!globalThis.crypto?.subtle) throw new KeycloakError('insecure');

  const pending: Pending = { state: randomText(), verifier: randomText(), from };
  storage.setItem(PENDING_KEY, JSON.stringify(pending));

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: pending.state,
    code_challenge: await codeChallenge(pending.verifier),
    code_challenge_method: 'S256',
  });
  return `${endpoint(config, 'auth')}?${params}`;
}

export function isKeycloakCallback(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.has('state') && (params.has('code') || params.has('error'));
}

// Comprueba la vuelta y cambia el code por el access token. El state y el verifier se gastan
export async function exchangeKeycloakCode(
  search: string,
  redirectUri: string,
  storage: Storage,
  config: KeycloakConfig = defaults(),
): Promise<KeycloakResult> {
  const params = new URLSearchParams(search);
  const saved = storage.getItem(PENDING_KEY);
  storage.removeItem(PENDING_KEY);

  let pending: Pending | null = null;
  try {
    pending = saved ? (JSON.parse(saved) as Pending) : null;
  } catch {
    pending = null;
  }

  // Sin un state igual al que salió de aquí, la respuesta no es de un acceso nuestro
  if (!pending || params.get('state') !== pending.state) throw new KeycloakError('failed');

  if (params.get('error') === 'access_denied') throw new KeycloakError('cancelled');
  const code = params.get('code');
  if (!code) throw new KeycloakError('failed');

  let accessToken: unknown;
  try {
    const response = await fetch(endpoint(config, 'token'), {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: config.clientId,
        code,
        redirect_uri: redirectUri,
        code_verifier: pending.verifier,
      }),
    });
    accessToken = response.ok ? (await response.json()).access_token : undefined;
  } catch {
    accessToken = undefined;
  }

  if (typeof accessToken !== 'string') throw new KeycloakError('failed');
  return { accessToken, from: pending.from };
}

// El code solo se puede usar una vez y React (StrictMode) ejecuta los efectos dos veces:
// las dos comparten la misma promesa
let finishing: { search: string; result: Promise<KeycloakResult> } | null = null;

export function finishKeycloakLogin(search: string): Promise<KeycloakResult> {
  if (finishing?.search !== search) {
    finishing = {
      search,
      result: exchangeKeycloakCode(search, redirectUri(), sessionStorage),
    };
  }
  return finishing.result;
}

const redirectUri = () => `${window.location.origin}/login`;

export async function startKeycloakLogin(from?: string): Promise<void> {
  window.location.assign(await prepareKeycloakLogin(redirectUri(), from, sessionStorage));
}
