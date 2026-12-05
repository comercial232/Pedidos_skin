import { Link, useParams } from 'react-router-dom';
import { useCasos } from '../controllers/useCasos';
import { NOMBRE_ROL, NOMBRE_TIPO, TIPOS_V2, pasoDeCaso, estaAbierto, type TipoV2 } from '../models/reglas';
import type { RolApp } from '../models/types';

const CLASE_ROL: Record<RolApp, string> = {
  deposito: 'deposito',
  atencion: 'atencion',
  administracion: 'administracion',
  admin: 'fin',
};

export function Tablero() {
  const { tipo: tipoParam } = useParams();
  const tipo: TipoV2 = (TIPOS_V2 as readonly string[]).includes(tipoParam ?? '') ? (tipoParam as TipoV2) : TIPOS_V2[0];
  const { pasos, casos, cargando, error } = useCasos();

  const pasosDelTipo = pasos.filter((p) => p.tipo === tipo);
  const delTipo = casos.filter((c) => c.tipo === tipo);

  return (
    <>
      <h1>{NOMBRE_TIPO[tipo]}</h1>
      {error && <p className="error">{error}</p>}
      {cargando && <p className="muted">Cargando…</p>}

      <div className="pasos">
        {pasosDelTipo.map((p) => {
          const n = delTipo.filter((c) => c.paso === p.paso).length;
          const clase = p.rol ? CLASE_ROL[p.rol] : 'fin';
          return (
            <div key={p.paso} className={`paso ${clase}`}>
              <div className="muted" style={{ color: '#fff', opacity: 0.8 }}>
                {p.rol ? NOMBRE_ROL[p.rol] : 'Fin'}
              </div>
              <div>{p.etiqueta}</div>
              <div className="n">{n}</div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <table>
          <thead><tr><th>Pedido</th><th>Paso</th><th>Actualizado</th></tr></thead>
          <tbody>
            {delTipo.filter(estaAbierto).map((c) => (
              <tr key={c.id} className="fila">
                <td><Link to={`/caso/${c.id}`}>{c.ped}</Link></td>
                <td>{pasoDeCaso(c, pasos)?.etiqueta ?? c.paso}</td>
                <td className="muted">{new Date(c.updated_at).toLocaleString('es-AR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!cargando && delTipo.filter(estaAbierto).length === 0 && <p className="muted">Sin casos abiertos.</p>}
      </div>
    </>
  );
}
