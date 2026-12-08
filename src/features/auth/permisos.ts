import type { Rol } from '@/types'

export type Modulo =
  | 'tablero'
  | 'agenda'
  | 'pacientes'
  | 'seguimiento'
  | 'caja'
  | 'reportes'
  | 'auditoria'
  | 'configuracion'
  | 'acerca'

/** Qué módulos ve cada rol. Cada rol tiene su operación específica. */
export const MODULOS_POR_ROL: Record<Rol, Modulo[]> = {
  // Administración solo supervisa, audita y configura.
  admin: ['tablero', 'pacientes', 'reportes', 'auditoria', 'configuracion', 'acerca'],
  // El médico solo ve su agenda, sus pacientes y su seguimiento clínico.
  medico: ['tablero', 'agenda', 'pacientes', 'seguimiento', 'acerca'],
  // Recepción opera agenda, pacientes, llegadas, cobros y comunicación.
  recepcion: ['tablero', 'agenda', 'pacientes', 'seguimiento', 'caja', 'acerca'],
}

export function puedeVer(rol: Rol, modulo: Modulo) {
  return MODULOS_POR_ROL[rol].includes(modulo)
}

/** Acciones finas. Cada acción pertenece a un solo rol operativo. */
export const PERMISOS = {
  // Recepción
  editarPacientes: (rol: Rol) => rol === 'recepcion',
  crearCitas: (rol: Rol) => rol === 'recepcion',
  editarCitas: (rol: Rol) => rol === 'recepcion',
  cobrar: (rol: Rol) => rol === 'recepcion',
  enviarCampanas: (rol: Rol) => rol === 'recepcion',
  enviarRecordatorios: (rol: Rol) => rol === 'recepcion',
  registrarLlegada: (rol: Rol) => rol === 'recepcion',
  cerrarCaja: (rol: Rol) => rol === 'recepcion',

  // Médico
  atenderConsulta: (rol: Rol) => rol === 'medico',
  editarExpediente: (rol: Rol) => rol === 'medico',
  validarPase: (rol: Rol) => rol === 'medico',
  crearPlanes: (rol: Rol) => rol === 'medico',
  editarPlanes: (rol: Rol) => rol === 'medico',

  // Administración
  verReportes: (rol: Rol) => rol === 'admin',
  verAuditoria: (rol: Rol) => rol === 'admin',
  archivarCitas: (rol: Rol) => rol === 'admin',
}
