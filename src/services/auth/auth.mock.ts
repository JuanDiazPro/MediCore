import { obtenerBD } from '@/services/db'
import { ErrorServicio, simularLatencia } from '@/services/latencia'

import { CREDENCIALES, type AuthService } from './auth.service'

export const authService: AuthService = {
  async iniciarSesion(correo, contrasena) {
    await simularLatencia()
    const bd = await obtenerBD()
    const normalizado = correo.trim().toLowerCase()
    const usuario = bd.usuarios.find((u) => u.correo === normalizado)
    if (!usuario || CREDENCIALES[normalizado] !== contrasena) {
      throw new ErrorServicio('Correo o contraseña incorrectos.')
    }
    return { ...usuario }
  },
  async listarUsuarios() {
    const bd = await obtenerBD()
    return bd.usuarios.map((u) => ({ ...u }))
  },
}
