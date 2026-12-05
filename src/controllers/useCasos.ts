import { useCallback, useEffect, useState } from 'react';
import { casoRepo, flujoRepo } from '../models/repositorios';
import type { Caso, PasoFlujo } from '../models/types';

function mensaje(e: unknown): string {
  return e instanceof Error ? e.message : 'Error inesperado';
}

export function useCasos() {
  const [pasos, setPasos] = useState<PasoFlujo[]>([]);
  const [casos, setCasos] = useState<Caso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      const [p, c] = await Promise.all([flujoRepo.pasos(), casoRepo.listar()]);
      setPasos(p);
      setCasos(c);
      setError(null);
    } catch (e) {
      setError(mensaje(e));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const avanzar = useCallback(
    async (caso: Caso, destino: string, nota: string, extra: Record<string, unknown> = {}) => {
      await casoRepo.avanzar(caso.id, destino, nota, extra);
      await recargar();
    },
    [recargar],
  );

  const crear = useCallback(
    async (tipo: string, data: Record<string, unknown>) => {
      await casoRepo.crear(tipo, data);
      await recargar();
    },
    [recargar],
  );

  return { pasos, casos, cargando, error, recargar, avanzar, crear };
}
