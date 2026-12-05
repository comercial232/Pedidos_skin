// Tipos de dominio. Sin React acá.

export type RolApp = 'deposito' | 'atencion' | 'administracion' | 'admin';

export interface Perfil {
  email: string;
  rol: string | null;      // Depósito | Atención | Administración | E-commerce | Comercial
  nombre: string | null;
  activo: boolean;
  es_admin: boolean;
  vistas: string[];
}

export interface PasoFlujo {
  tipo: string;
  paso: string;
  etiqueta: string;
  rol: RolApp | null;      // null = fin
  siguientes: string[];
  es_inicio: boolean;
}

export interface HistItem {
  paso: string;
  a: string;
  quien: string;
  cuando: string;
  nota: string;
}

export interface Caso {
  id: string;
  tipo: string;
  ped: string;
  paso: string;
  data: Record<string, unknown>;
  hist: HistItem[];
  updated_at: string;
  created_at: string;
  updated_by: string | null;
}

export interface Venta {
  ped: number;
  marca: string;
  fecha: string | null;
  cliente: string | null;
  logi: string | null;
  estado: string | null;
  pend: boolean;
  enviado: boolean;
  atendido: boolean;
}

export type UsuarioLista = Record<string, unknown>;
