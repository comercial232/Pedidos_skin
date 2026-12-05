import { useState, type FormEvent } from 'react';
import { useVentas } from '../controllers/useVentas';

export function Ventas() {
  const { resultados, cargando, error, buscar } = useVentas();
  const [texto, setTexto] = useState('');

  function enviar(e: FormEvent) {
    e.preventDefault();
    void buscar(texto);
  }

  return (
    <>
      <h1>Ventas</h1>
      <form className="card" onSubmit={enviar}>
        <label htmlFor="q">Buscar por pedido, cliente, mail o teléfono</label>
        <input id="q" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button className="sec" type="submit" disabled={cargando}>{cargando ? 'Buscando…' : 'Buscar'}</button>
      </form>
      {error && <p className="error">{error}</p>}
      {resultados.length > 0 && (
        <table>
          <thead><tr><th>Pedido</th><th>Marca</th><th>Fecha</th><th>Cliente</th><th>Logística</th><th>Estado</th><th>Pend.</th></tr></thead>
          <tbody>
            {resultados.map((v) => (
              <tr key={v.ped}>
                <td>{v.ped}</td>
                <td>{v.marca}</td>
                <td>{v.fecha ? new Date(v.fecha).toLocaleDateString('es-AR') : '—'}</td>
                <td>{v.cliente ?? '—'}</td>
                <td>{v.logi ?? '—'}</td>
                <td>{v.estado ?? '—'}</td>
                <td>{v.pend ? 'Sí' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
