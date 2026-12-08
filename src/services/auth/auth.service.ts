import type { Usuario } from '@/types'

export interface AuthService {
  /** Inicio de sesión local para los usuarios autorizados de la clínica. */
  iniciarSesion(correo: string, contrasena: string): Promise<Usuario>
  listarUsuarios(): Promise<Usuario[]>
}

/** Únicos usuarios autorizados del sistema. */
export const CREDENCIALES: Record<string, string> = {
  'admin@medicore.mx': 'Admin2026!',
  'medico@medicore.mx': 'Medico2026!',
  'recepcion@medicore.mx': 'Recepcion2026!',
}
