import { useCallback, useState } from 'react';
import { ventaRepo } from '../models/repositorios';
import type { Venta } from '../models/types';

export function useVentas() {
  const [resultados, setResultados] = useState<Venta[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buscar = useCallback(async (texto: string) => {
    setCargando(true);
    try {
      setResultados(await ventaRepo.buscar(texto));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setCargando(false);
    }
  }, []);

  return { resultados, cargando, error, buscar };
}
