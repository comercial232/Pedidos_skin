import { Link } from 'react-router-dom';
import { useAuth } from '../controllers/AuthContext';
import { useCasos } from '../controllers/useCasos';
import { NOMBRE_TIPO, esDeBandeja, pasoDeCaso } from '../models/reglas';

export function Bandeja() {
  const { rol } = useAuth();
  const { pasos, casos, cargando, error } = useCasos();
  const mios = casos.filter((c) => esDeBandeja(c, pasos, rol));

  return (
    <>
      <h1>Mi bandeja</h1>
      {error && <p className="error">{error}</p>}
      {cargando && <p className="muted">Cargando…</p>}
      {!cargando && mios.length === 0 && <p className="muted">No tenés casos pendientes.</p>}
      {mios.length > 0 && (
        <table>
          <thead><tr><th>Pedido</th><th>Tipo</th><th>Paso</th><th>Actualizado</th></tr></thead>
          <tbody>
            {mios.map((c) => (
              <tr key={c.id} className="fila">
                <td><Link to={`/caso/${c.id}`}>{c.ped}</Link></td>
                <td>{NOMBRE_TIPO[c.tipo as keyof typeof NOMBRE_TIPO] ?? c.tipo}</td>
                <td>{pasoDeCaso(c, pasos)?.etiqueta ?? c.paso}</td>
                <td className="muted">{new Date(c.updated_at).toLocaleString('es-AR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
