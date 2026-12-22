import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, restoreSession } from '../api/client';
import type { User } from '../types';
import { loadSession, saveSession, subscribeSession } from './session';
import type { Session } from './session';

interface AuthValue {
  user: User | null;
  // true mientras se recupera la sesión con la cookie al abrir o recargar la web
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  googleLogin: (idToken: string) => Promise<void>;
  keycloakLogin: (accessToken: string) => Promise<void>;
  logout: () => Promise<void>;
  // Cambia el usuario guardado en la sesión (por ejemplo, tras editar el perfil)
  updateUser: (user: User) => void;
  // Borra la sesión de este navegador sin avisar al servidor: para cuando el servidor ya la ha cerrado
  forgetSession: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);
  const [loading, setLoading] = useState(true);

  useEffect(() => subscribeSession(setSession), []);

  // El token de acceso solo vive en memoria: al abrir o recargar, la cookie HttpOnly
  // permite pedir uno nuevo sin que Marta vuelva a iniciar sesión.
  useEffect(() => {
    let active = true;
    void restoreSession().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user } = await api.login({ email, password });
    saveSession({ token, user });
  }, []);

  const googleLogin = useCallback(async (idToken: string) => {
    const { token, user } = await api.googleLogin({ idToken });
    saveSession({ token, user });
  }, []);

  const keycloakLogin = useCallback(async (accessToken: string) => {
    const { token, user } = await api.keycloakLogin({ accessToken });
    saveSession({ token, user });
  }, []);

  const logout = useCallback(async () => {
    try {
      // Avisar al servidor invalida los tokens: sin esto, el refresh token seguiría
      // sirviendo aunque el usuario ya crea que ha cerrado sesión.
      await api.logout();
    } catch {
      // Si el servidor no contesta (red, 5xx) no hay nada más que hacer, pero tampoco
      // se puede impedir que el usuario salga por eso.
    } finally {
      // Pase lo que pase, la sesión local se borra: si no, el usuario se queda pegado
      // en una pantalla que ya no sirve. Sin sesión guardada, `request()` lanza 401
      // antes de enviar nada y este mismo camino lo absorbe.
      saveSession(null);
    }
  }, []);

  const updateUser = useCallback((user: User) => {
    const current = loadSession();
    if (current) saveSession({ ...current, user });
  }, []);

  const forgetSession = useCallback(() => {
    saveSession(null);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      loading,
      login,
      googleLogin,
      keycloakLogin,
      logout,
      updateUser,
      forgetSession,
    }),
    [session, loading, login, googleLogin, keycloakLogin, logout, updateUser, forgetSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return value;
}
