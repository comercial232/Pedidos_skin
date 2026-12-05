// Reglas de negocio y permisos del lado de la app. Son solo UX:
// la validación real la hacen las funciones SQL bek_caso_crear / bek_caso_avanzar.
import type { Caso, PasoFlujo, Perfil, RolApp } from './types';

// Tipos de casos v2. El sufijo "2" los separa de los tipos de la app vieja
// (oca, dev, fal, cam, stk) que comparten la tabla registros. Cambiar solo acá y en la migración.
export const TIPOS_V2 = ['oca2', 'stk2', 'dev2', 'fal2', 'cam2'] as const;
export type TipoV2 = (typeof TIPOS_V2)[number];

export const NOMBRE_ROL: Record<RolApp, string> = {
  deposito: 'Depósito',
  atencion: 'Atención',
  administracion: 'Administración',
  admin: 'Admin',
};

export const NOMBRE_TIPO: Record<TipoV2, string> = {
  oca2: 'OCA y envíos',
  stk2: 'Falta de stock',
  dev2: 'Devolución',
  fal2: 'Faltante en el pedido',
  cam2: 'Cambio',
};

export const PASO_FIN = 'cerrado';

export function rolDeUsuario(perfil: Perfil | null): RolApp | null {
  if (!perfil || !perfil.activo) return null;
  if (perfil.es_admin) return 'admin';
  switch (perfil.rol) {
    case 'Depósito':
      return 'deposito';
    case 'Atención':
      return 'atencion';
    case 'Administración':
      return 'administracion';
    default:
      // E-commerce y Comercial no tienen rol propio: entran como admin.
      return null;
  }
}

export function puedeActuar(rol: RolApp | null, paso: PasoFlujo | undefined): boolean {
  if (!rol || !paso) return false;
  return rol === 'admin' || paso.rol === rol;
}

export function puedeCrear(rol: RolApp | null, pasos: PasoFlujo[], tipo: string): boolean {
  const inicio = pasos.find((p) => p.tipo === tipo && p.es_inicio);
  return puedeActuar(rol, inicio);
}

export function pasoDeCaso(caso: Caso, pasos: PasoFlujo[]): PasoFlujo | undefined {
  return pasos.find((p) => p.tipo === caso.tipo && p.paso === caso.paso);
}

export function estaAbierto(caso: Caso): boolean {
  return caso.paso !== PASO_FIN;
}

export function esDeBandeja(caso: Caso, pasos: PasoFlujo[], rol: RolApp | null): boolean {
  const paso = pasoDeCaso(caso, pasos);
  return estaAbierto(caso) && puedeActuar(rol, paso) && (paso?.siguientes.length ?? 0) > 0;
}

export function nombreRolDelPaso(paso: PasoFlujo | undefined): string {
  if (!paso || !paso.rol) return 'nadie (fin del caso)';
  return NOMBRE_ROL[paso.rol];
}
