import { useUsuarios } from '../controllers/useUsuarios';

// Solo lectura. Alta, baja y contraseña van por la Edge Function bek-usuarios y bek_usuario_guardar / bek_usuario_quitar.
export function Usuarios() {
  const { usuarios, cargando, error, recargar } = useUsuarios();
  const columnas = usuarios.length > 0 ? Object.keys(usuarios[0]) : [];

  return (
    <>
      <h1>Usuarios</h1>
      <button className="sec" onClick={() => void recargar()} disabled={cargando}>Actualizar</button>
      {error && <p className="error">{error}</p>}
      {usuarios.length > 0 && (
        <table style={{ marginTop: 12 }}>
          <thead><tr>{columnas.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {usuarios.map((u, i) => (
              <tr key={i}>{columnas.map((c) => <td key={c}>{String(u[c] ?? '')}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
