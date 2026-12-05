import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../controllers/AuthContext';
import { NOMBRE_ROL, NOMBRE_TIPO, TIPOS_V2 } from '../models/reglas';

export function Layout({ children }: { children: ReactNode }) {
  const { perfil, rol, salir } = useAuth();
  const esAdmin = rol === 'admin';

  return (
    <div className="layout">
      <nav>
        <strong style={{ marginBottom: 8 }}>Gestión BEK</strong>
        <span className="muted" style={{ marginBottom: 12 }}>
          {perfil?.nombre ?? perfil?.email} · {rol ? NOMBRE_ROL[rol] : 'sin rol'}
        </span>
        <NavLink to="/" end>Mi bandeja</NavLink>
        {TIPOS_V2.map((t) => (
          <NavLink key={t} to={`/tablero/${t}`}>{NOMBRE_TIPO[t]}</NavLink>
        ))}
        {(rol === 'deposito' || esAdmin) && <NavLink to="/confirmar">Confirmar pedidos</NavLink>}
        <NavLink to="/nuevo">+ Nuevo caso</NavLink>
        <NavLink to="/ventas">Ventas</NavLink>
        {esAdmin && <NavLink to="/usuarios">Usuarios</NavLink>}
        <button className="sec" style={{ marginTop: 'auto' }} onClick={() => void salir()}>Salir</button>
      </nav>
      <main>{children}</main>
    </div>
  );
}
