import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../controllers/AuthContext';
import { useCasos } from '../controllers/useCasos';
import { NOMBRE_TIPO, TIPOS_V2, puedeCrear, type TipoV2 } from '../models/reglas';

export function NuevoCaso() {
  const { rol } = useAuth();
  const { pasos, crear, cargando } = useCasos();
  const navigate = useNavigate();
  const disponibles = TIPOS_V2.filter((t) => puedeCrear(rol, pasos, t));
  const [tipo, setTipo] = useState<TipoV2 | ''>('');
  const [ped, setPed] = useState('');
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!tipo) return;
    setEnviando(true);
    setError(null);
    try {
      await crear(tipo, { ped: ped.trim(), nota: nota.trim() });
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el caso.');
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) return <p className="muted">Cargando…</p>;

  return (
    <>
      <h1>Nuevo caso</h1>
      {disponibles.length === 0 && <p className="muted">Tu rol no puede crear casos.</p>}
      {disponibles.length > 0 && (
        <form className="card" onSubmit={enviar}>
          <label htmlFor="tipo">Tipo</label>
          <select id="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoV2)} required>
            <option value="">Elegí un tipo…</option>
            {disponibles.map((t) => <option key={t} value={t}>{NOMBRE_TIPO[t]}</option>)}
          </select>
          <label htmlFor="ped">Pedido (número)</label>
          <input id="ped" inputMode="numeric" value={ped} onChange={(e) => setPed(e.target.value)} required />
          <label htmlFor="nota">Nota</label>
          <textarea id="nota" rows={3} value={nota} onChange={(e) => setNota(e.target.value)} />
          {error && <p className="error">{error}</p>}
          <button className="dep" type="submit" disabled={enviando || !tipo}>{enviando ? 'Creando…' : 'Crear caso'}</button>
        </form>
      )}
    </>
  );
}
