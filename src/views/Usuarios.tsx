import { useState, type FormEvent } from 'react';
import { useUsuarios } from '../controllers/useUsuarios';

const ROLES = ['Depósito', 'Atención', 'Administración', 'E-commerce', 'Comercial'] as const;

// Alta y edición con bek_usuario_guardar; baja lógica con bek_usuario_quitar. Ambas validan admin en el servidor.
export function Usuarios() {
  const { usuarios, cargando, error, recargar, guardar, quitar } = useUsuarios();
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const [rol, setRol] = useState<(typeof ROLES)[number]>('Atención');
  const [esAdmin, setEsAdmin] = useState(false);
  const [clave, setClave] = useState('');
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function cargarParaEditar(u: Record<string, unknown>) {
    setEmail(String(u.email ?? ''));
    setNombre(String(u.nombre ?? ''));
    setRol((ROLES as readonly string[]).includes(String(u.rol)) ? (String(u.rol) as (typeof ROLES)[number]) : 'Atención');
    setEsAdmin(Boolean(u.es_admin));
    setClave('');
    setErrorForm(null);
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorForm(null);
    try {
      await guardar({
        email,
        nombre,
        rol,
        es_admin: esAdmin,
        activo: true,
        clave: clave || undefined,
      });
      setClave('');
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setEnviando(false);
    }
  }

  async function darDeBaja(mail: string) {
    if (!window.confirm(`¿Quitar el acceso a ${mail}?`)) return;
    try {
      await quitar(mail);
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : 'No se pudo quitar el usuario.');
    }
  }

  const columnas = ['email', 'nombre', 'rol', 'activo', 'es_admin'] as const;

  return (
    <>
      <h1>Usuarios</h1>
      {error && <p className="error">{error}</p>}

      <form className="card" onSubmit={enviar} style={{ maxWidth: 520 }}>
        <h3>Alta o edición</h3>
        <label htmlFor="u-mail">Mail</label>
        <input id="u-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor="u-nombre">Nombre</label>
        <input id="u-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        <label htmlFor="u-rol">Rol</label>
        <select id="u-rol" value={rol} onChange={(e) => setRol(e.target.value as (typeof ROLES)[number])}>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={esAdmin} onChange={(e) => setEsAdmin(e.target.checked)} style={{ width: 'auto', margin: 0 }} />
          Administrador (ve y hace todo)
        </label>
        <label htmlFor="u-clave">Contraseña (vacía = no cambiar; mínimo 8 para usuarios nuevos)</label>
        <input id="u-clave" type="password" autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} />
        {errorForm && <p className="error">{errorForm}</p>}
        <button className="dep" type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </form>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Lista</h3>
          <button className="sec" onClick={() => void recargar()} disabled={cargando}>Actualizar</button>
        </div>
        <table style={{ marginTop: 12 }}>
          <thead>
            <tr>
              {columnas.map((c) => <th key={c}>{c}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u, i) => (
              <tr key={i}>
                {columnas.map((c) => <td key={c}>{String(u[c] ?? '')}</td>)}
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="sec" onClick={() => cargarParaEditar(u)}>Editar</button>{' '}
                  <button className="sec" onClick={() => void darDeBaja(String(u.email))}>Quitar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!cargando && usuarios.length === 0 && <p className="muted">Sin usuarios.</p>}
      </div>
    </>
  );
}
