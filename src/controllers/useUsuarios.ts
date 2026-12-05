import { useCallback, useEffect, useState } from 'react';
import { usuarioRepo } from '../models/repositorios';
import type { UsuarioLista } from '../models/types';

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<UsuarioLista[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      setUsuarios(await usuarioRepo.listar());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const guardar = useCallback(
    async (u: Parameters<typeof usuarioRepo.guardar>[0]) => {
      await usuarioRepo.guardar(u);
      await recargar();
    },
    [recargar],
  );

  const quitar = useCallback(
    async (email: string) => {
      await usuarioRepo.quitar(email);
      await recargar();
    },
    [recargar],
  );

  return { usuarios, cargando, error, recargar, guardar, quitar };
}
