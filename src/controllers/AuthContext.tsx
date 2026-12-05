import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../models/supabase';
import { perfilRepo } from '../models/repositorios';
import { rolDeUsuario } from '../models/reglas';
import type { Perfil, RolApp } from '../models/types';

interface AuthValor {
  cargando: boolean;
  perfil: Perfil | null;
  rol: RolApp | null;
  error: string | null;
  entrar: (email: string, clave: string) => Promise<void>;
  salir: () => Promise<void>;
}

const AuthCtx = createContext<AuthValor | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargarPerfil = useCallback(async (session: Session | null) => {
    if (!session) {
      setPerfil(null);
      setCargando(false);
      return;
    }
    try {
      const p = await perfilRepo.miPerfil();
      if (!p) {
        // Sin fila activa en perfiles: se saca de la sesión con aviso.
        setError('Tu usuario no tiene acceso activo. Consultá con administración.');
        setPerfil(null);
        await supabase.auth.signOut();
      } else {
        setPerfil(p);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar tu perfil.');
      setPerfil(null);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let vivo = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (vivo) void cargarPerfil(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, session) => {
      void cargarPerfil(session);
    });
    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
    };
  }, [cargarPerfil]);

  const entrar = useCallback(async (email: string, clave: string) => {
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password: clave });
    if (err) setError('Mail o contraseña incorrectos.');
  }, []);

  const salir = useCallback(async () => {
    await perfilRepo.cerrarSesion();
  }, []);

  const valor = useMemo<AuthValor>(
    () => ({
      cargando,
      perfil,
      rol: rolDeUsuario(perfil),
      error,
      entrar,
      salir,
    }),
    [cargando, perfil, error, entrar, salir],
  );

  return <AuthCtx.Provider value={valor}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthValor {
  const v = useContext(AuthCtx);
  if (!v) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return v;
}
