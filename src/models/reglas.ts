// Reglas de negocio y permisos del lado de la app. Son solo UX:
// la validación real la hacen las funciones SQL bek_caso_crear / bek_caso_avanzar.
import type { Caso, PasoFlujo, Perfil, RolApp } from './types';

export const NOMBRE_ROL: Record<RolApp, string> = {
  deposito: 'Depósito',
  atencion: 'Atención',
  administracion: 'Administración',
  admin: 'Admin',
};

export const NOMBRE_TIPO: Record<string, string> = {
  oca: 'OCA y envíos',
  stk: 'Falta de stock',
  dev: 'Devolución',
  fal: 'Faltante en el pedido',
  cam: 'Cambio',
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
