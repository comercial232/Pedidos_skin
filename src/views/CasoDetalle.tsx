import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../controllers/AuthContext';
import { useCasos } from '../controllers/useCasos';
import { NOMBRE_ROL, NOMBRE_TIPO, nombreRolDelPaso, pasoDeCaso, puedeActuar, type TipoV2 } from '../models/reglas';
import type { RolApp } from '../models/types';

const CLASE_BOTON: Record<RolApp, string> = {
  deposito: 'dep',
  atencion: 'ate',
  administracion: 'adm',
  admin: 'sec',
};

export function CasoDetalle() {
  const { id } = useParams();
  const { rol } = useAuth();
  const { pasos, casos, cargando, error, avanzar } = useCasos();
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  const caso = casos.find((c) => c.id === id);
  if (cargando) return <p className="muted">Cargando…</p>;
  if (!caso) return <p className="error">{error ?? 'No se encontró el caso.'}</p>;

  const paso = pasoDeCaso(caso, pasos);
  const siguientes = (paso?.siguientes ?? [])
    .map((s) => pasos.find((p) => p.tipo === caso.tipo && p.paso === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const puede = puedeActuar(rol, paso);

  async function ejecutar(destino: string) {
    setEnviando(true);
    setErrorAccion(null);
    try {
      await avanzar(caso!, destino, nota);
      setNota('');
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : 'No se pudo avanzar el caso.');
    } finally {
      setEnviando(false);
    }
  }

  const datos = Object.entries(caso.data).filter(([k]) => !['hist', 'paso', 'flujo'].includes(k));

  return (
    <>
      <p><Link to="/">← Volver</Link></p>
      <h1>Pedido {caso.ped} · {NOMBRE_TIPO[caso.tipo as TipoV2] ?? caso.tipo}</h1>
      <p>
        <span className="tag">Paso: {paso?.etiqueta ?? caso.paso}</span>{' '}
        <span className="tag">Lo hace: {nombreRolDelPaso(paso)}</span>
      </p>

      <div className="card">
        <h3>Datos</h3>
        <table>
          <tbody>
            {datos.map(([k, v]) => (
              <tr key={k}><th>{k}</th><td>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Acciones</h3>
        {siguientes.length === 0 && <p className="muted">Caso cerrado o sin pasos siguientes.</p>}
        {siguientes.length > 0 && !puede && (
          <p className="muted">
            Este paso lo hace {paso?.rol ? NOMBRE_ROL[paso.rol] : 'otro rol'}. Vos no podés avanzarlo.
          </p>
        )}
        {puede && siguientes.length > 0 && (
          <>
            <label htmlFor="nota">Nota (opcional)</label>
            <textarea id="nota" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
            <div className="acciones">
              {siguientes.map((s) => (
                <button
                  key={s.paso}
                  className={s.rol ? CLASE_BOTON[s.rol] : 'sec'}
                  disabled={enviando}
                  onClick={() => void ejecutar(s.paso)}
                >
                  {s.etiqueta}
                </button>
              ))}
            </div>
          </>
        )}
        {errorAccion && <p className="error">{errorAccion}</p>}
      </div>

      <div className="card">
        <h3>Historial</h3>
        <ul className="hist">
          {[...caso.hist].reverse().map((h, i) => (
            <li key={i}>
              <strong>{h.paso}</strong> → {h.a} · {h.quien} · <span className="muted">{new Date(h.cuando).toLocaleString('es-AR')}</span>
              {h.nota && <div className="muted">{h.nota}</div>}
            </li>
          ))}
          {caso.hist.length === 0 && <li className="muted">Sin historial.</li>}
        </ul>
      </div>
    </>
  );
}
