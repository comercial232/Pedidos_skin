import { useState } from 'react';
import { useAuth } from '../controllers/AuthContext';
import { useConfirmar } from '../controllers/useConfirmar';

// Estilo "tarjeta": una por pedido. Confirmar crea el caso OCA (paso Avisa); Saltear lo deja para después.
export function Confirmar() {
  const { rol } = useAuth();
  const { cola, cargando, error, confirmar, saltear } = useConfirmar();
  const [enviando, setEnviando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  if (rol !== 'deposito' && rol !== 'admin') {
    return <p className="error">Esta pantalla es para Depósito y administración.</p>;
  }

  const actual = cola[0];
  const esOca = actual ? (actual.logi ?? '').toUpperCase().includes('OCA') : false;

  async function onConfirmar() {
    if (!actual) return;
    setEnviando(true);
    setErrorAccion(null);
    try {
      await confirmar(actual);
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : 'No se pudo confirmar el pedido.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>Confirmar pedidos del Excel</h1>
      <p className="muted">Quedan {cola.length} sin confirmar. Las OCA van primero.</p>
      {error && <p className="error">{error}</p>}
      {cargando && <p className="muted">Cargando…</p>}
      {!cargando && !actual && <p className="muted">No hay pedidos pendientes de confirmar.</p>}

      {actual && (
        <div className="card" style={{ maxWidth: 520 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <span className="tag">{actual.marca}</span>
            <span className="tag">{actual.logi ?? 'Sin logística'}</span>
            {esOca && <span className="tag" style={{ background: '#b3261e', color: '#fff' }}>URGENTE · OCA</span>}
          </div>
          <h2>Pedido {actual.ped}</h2>
          <p>{actual.cliente ?? '—'}</p>
          <p className="muted">
            Fecha: {actual.fecha ? new Date(actual.fecha).toLocaleDateString('es-AR') : '—'} · Estado: {actual.estado ?? '—'}
          </p>
          {errorAccion && <p className="error">{errorAccion}</p>}
          <div className="acciones">
            <button className="dep" disabled={enviando} onClick={() => void onConfirmar()}>
              {enviando ? 'Confirmando…' : 'Confirmar'}
            </button>
            <button className="sec" disabled={enviando} onClick={() => saltear(actual)}>Saltear</button>
          </div>
        </div>
      )}
    </>
  );
}
