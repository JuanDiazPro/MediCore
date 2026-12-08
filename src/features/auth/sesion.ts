import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { establecerUsuarioActual } from '@/services'
import type { Usuario } from '@/types'

interface EstadoSesion {
  usuario: Usuario | null
  iniciar: (usuario: Usuario) => void
  cerrar: () => void
}

/**
 * La sesión vive en sessionStorage para que cada pestaña pueda tener un rol distinto
 * mientras la base de datos se comparte en localStorage.
 */
const almacenSeguro = createJSONStorage(() => {
  try {
    sessionStorage.setItem('medicore:prueba', '1')
    sessionStorage.removeItem('medicore:prueba')
    return sessionStorage
  } catch {
    const memoria = new Map<string, string>()
    return {
      getItem: (k: string) => memoria.get(k) ?? null,
      setItem: (k: string, v: string) => void memoria.set(k, v),
      removeItem: (k: string) => void memoria.delete(k),
    }
  }
})

export const useSesion = create<EstadoSesion>()(
  persist(
    (set) => ({
      usuario: null,
      iniciar: (usuario) => {
        establecerUsuarioActual(usuario.nombre)
        set({ usuario })
      },
      cerrar: () => {
        establecerUsuarioActual('Sistema')
        set({ usuario: null })
      },
    }),
    {
      name: 'medicore:sesion',
      storage: almacenSeguro,
      onRehydrateStorage: () => (estado) => {
        if (estado?.usuario) establecerUsuarioActual(estado.usuario.nombre)
      },
    },
  ),
)

/** Usuario en sesión (las rutas protegidas garantizan que exista). */
export function useUsuario(): Usuario {
  const usuario = useSesion((s) => s.usuario)
  if (!usuario) throw new Error('No hay sesión activa')
  return usuario
}
