// Acceso a datos. Toda escritura de casos va por funciones SQL (bek_caso_*),
// que vuelven a validar permisos en el servidor.
import { supabase } from './supabase';
import type { Caso, HistItem, PasoFlujo, Perfil, UsuarioLista, Venta } from './types';

interface RespuestaSupabase<T> {
  data: T | null;
  error: { message: string } | null;
}

function sinError<T>(r: RespuestaSupabase<T>): T | null {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

function aCaso(row: {
  id: string;
  tipo: string;
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
}): Caso {
  const d = row.data ?? {};
  return {
    id: row.id,
    tipo: row.tipo,
    ped: String(d.ped ?? ''),
    paso: String(d.paso ?? ''),
    data: d,
    hist: Array.isArray(d.hist) ? (d.hist as HistItem[]) : [],
    updated_at: row.updated_at,
    created_at: row.created_at,
    updated_by: row.updated_by,
  };
}

export const perfilRepo = {
  async miPerfil(): Promise<Perfil | null> {
    const r = await supabase.rpc('bek_mi_perfil');
    return sinError(r as RespuestaSupabase<Perfil | null>);
  },
  async cerrarSesion(): Promise<void> {
    await supabase.auth.signOut();
  },
};

export const flujoRepo = {
  async pasos(): Promise<PasoFlujo[]> {
    const r = await supabase
      .from('bek_flujo')
      .select('tipo,paso,etiqueta,rol,siguientes,es_inicio')
      .order('tipo')
      .order('paso');
    return sinError(r as RespuestaSupabase<PasoFlujo[]>) ?? [];
  },
};

export const casoRepo = {
  async listar(): Promise<Caso[]> {
    const r = await supabase
      .from('registros')
      .select('id,tipo,data,created_at,updated_at,updated_by')
      .eq('data->>flujo', 'v2')
      .order('updated_at', { ascending: false })
      .limit(1000);
    const rows = sinError(r as RespuestaSupabase<Parameters<typeof aCaso>[0][]>) ?? [];
    return rows.map(aCaso);
  },

  async crear(tipo: string, data: Record<string, unknown>): Promise<void> {
    const r = await supabase.rpc('bek_caso_crear', { p_tipo: tipo, p_data: data });
    sinError(r as RespuestaSupabase<string>);
  },

  async avanzar(
    id: string,
    destino: string,
    nota: string,
    extra: Record<string, unknown> = {},
  ): Promise<void> {
    const r = await supabase.rpc('bek_caso_avanzar', {
      p_id: id,
      p_destino: destino,
      p_nota: nota,
      p_extra: extra,
    });
    sinError(r as RespuestaSupabase<null>);
  },
};

export const ventaRepo = {
  async buscar(texto: string): Promise<Venta[]> {
    // Se quitan caracteres que tienen sentido en filtros de PostgREST o LIKE.
    const limpio = texto.toLowerCase().replace(/[%,()*\\]/g, ' ').trim();
    if (!limpio) return [];
    const r = await supabase
      .from('ventas')
      .select('ped,marca,fecha,cliente,logi,estado,pend,enviado,atendido')
      .ilike('buscar', `%${limpio}%`)
      .order('fecha', { ascending: false })
      .limit(50);
    return sinError(r as RespuestaSupabase<Venta[]>) ?? [];
  },
};

export const usuarioRepo = {
  async listar(): Promise<UsuarioLista[]> {
    const r = await supabase.rpc('bek_usuarios');
    return sinError(r as RespuestaSupabase<UsuarioLista[]>) ?? [];
  },

  async guardar(u: {
    email: string;
    nombre: string;
    rol: string;
    es_admin: boolean;
    activo: boolean;
    clave?: string;
  }): Promise<void> {
    const r = await supabase.rpc('bek_usuario_guardar', {
      p_email: u.email,
      p_nombre: u.nombre,
      p_rol: u.rol,
      p_es_admin: u.es_admin,
      p_activo: u.activo,
      p_clave: u.clave ?? null,
    });
    sinError(r as RespuestaSupabase<null>);
  },

  async quitar(email: string): Promise<void> {
    const r = await supabase.rpc('bek_usuario_quitar', { p_email: email });
    sinError(r as RespuestaSupabase<null>);
  },
};

// Pedidos pendientes de confirmar (salen de ventas con pend = true).
export const pendienteRepo = {
  async listar(): Promise<Venta[]> {
    const r = await supabase
      .from('ventas')
      .select('ped,marca,fecha,cliente,logi,estado,pend,enviado,atendido')
      .eq('pend', true)
      .order('fprio', { ascending: true, nullsFirst: false })
      .limit(500);
    return sinError(r as RespuestaSupabase<Venta[]>) ?? [];
  },
};
