import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../controllers/AuthContext';
import { Entrar } from './Entrar';
import { Layout } from './Layout';
import { Bandeja } from './Bandeja';
import { Tablero } from './Tablero';
import { CasoDetalle } from './CasoDetalle';
import { NuevoCaso } from './NuevoCaso';
import { Ventas } from './Ventas';
import { Usuarios } from './Usuarios';
import { Confirmar } from './Confirmar';

function Protegida({ children }: { children: ReactNode }) {
  const { cargando, perfil } = useAuth();
  if (cargando) return <p className="muted" style={{ padding: 24 }}>Cargando…</p>;
  if (!perfil) return <Navigate to="/entrar" replace />;
  return <Layout>{children}</Layout>;
}

function SoloAdmin({ children }: { children: ReactNode }) {
  const { rol } = useAuth();
  if (rol !== 'admin') return <p className="error">Esta pantalla es solo para administración.</p>;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/" element={<Protegida><Bandeja /></Protegida>} />
      <Route path="/tablero/:tipo" element={<Protegida><Tablero /></Protegida>} />
      <Route path="/caso/:id" element={<Protegida><CasoDetalle /></Protegida>} />
      <Route path="/confirmar" element={<Protegida><Confirmar /></Protegida>} />
      <Route path="/nuevo" element={<Protegida><NuevoCaso /></Protegida>} />
      <Route path="/ventas" element={<Protegida><Ventas /></Protegida>} />
      <Route path="/usuarios" element={<Protegida><SoloAdmin><Usuarios /></SoloAdmin></Protegida>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
