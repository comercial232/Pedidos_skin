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

  return { usuarios, cargando, error, recargar };
}
