import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../controllers/AuthContext';

export function Entrar() {
  const { entrar, perfil, error, cargando } = useAuth();
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (!cargando && perfil) return <Navigate to="/" replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    await entrar(email, clave);
    setEnviando(false);
  }

  return (
    <main style={{ maxWidth: 380, margin: '80px auto' }}>
      <h1>Gestión BEK</h1>
      <form className="card" onSubmit={enviar}>
        <label htmlFor="mail">Mail</label>
        <input id="mail" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor="clave">Contraseña</label>
        <input id="clave" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button className="dep" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}
