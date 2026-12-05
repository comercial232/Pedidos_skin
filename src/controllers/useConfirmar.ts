import { useCallback, useEffect, useMemo, useState } from 'react';
import { pendienteRepo } from '../models/repositorios';
import { useCasos } from './useCasos';
import type { Venta } from '../models/types';

// Pedidos del Excel pendientes de confirmar. Excluye los que ya tienen un caso oca2 abierto.
// Las OCA van primero (urgentes); después, por demora (fprio).
export function useConfirmar() {
  const { casos, crear, cargando: cargandoCasos, error: errorCasos } = useCasos();
  const [pendientes, setPendientes] = useState<Venta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [salteados, setSalteados] = useState<Set<number>>(new Set());

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      setPendientes(await pendienteRepo.listar());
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

  const conCasoAbierto = useMemo(() => {
    const set = new Set<string>();
    for (const c of casos) {
      if (c.tipo === 'oca2' && c.paso !== 'cerrado') set.add(c.ped);
    }
    return set;
  }, [casos]);

  const cola = useMemo(() => {
    return pendientes
      .filter((v) => !conCasoAbierto.has(String(v.ped)) && !salteados.has(v.ped))
      .sort((a, b) => {
        const aOca = (a.logi ?? '').toUpperCase().includes('OCA') ? 0 : 1;
        const bOca = (b.logi ?? '').toUpperCase().includes('OCA') ? 0 : 1;
        return aOca - bOca;
      });
  }, [pendientes, conCasoAbierto, salteados]);

  const confirmar = useCallback(
    async (v: Venta) => {
      await crear('oca2', { ped: String(v.ped), marca: v.marca, cliente: v.cliente, logi: v.logi, nota: '' });
    },
    [crear],
  );

  const saltear = useCallback((v: Venta) => {
    setSalteados((prev) => new Set(prev).add(v.ped));
  }, []);

  return {
    cola,
    cargando: cargando || cargandoCasos,
    error: error ?? errorCasos,
    confirmar,
    saltear,
    recargar,
  };
}
