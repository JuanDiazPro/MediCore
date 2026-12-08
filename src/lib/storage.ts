/**
 * Envoltura mínima sobre localStorage con versión de esquema y migración opcional.
 * Si el navegador bloquea el almacenamiento (modo privado, cuota llena), la app sigue
 * funcionando en memoria: los cambios simplemente no sobreviven a una recarga.
 */
const PREFIJO = 'medicore:'

export interface Almacen<T> {
  leer(): T | null
  guardar(valor: T): boolean
  borrar(): void
}

export type Migrador<T> = (valor: unknown) => T | null

export function crearAlmacen<T extends { version: number }>(
  clave: string,
  version: number,
  migrar?: Migrador<T>,
): Almacen<T> {
  const llave = PREFIJO + clave
  const guardar = (valor: T) => {
    try {
      localStorage.setItem(llave, JSON.stringify(valor))
      return true
    } catch (error) {
      console.warn('[MediCore] No se pudo guardar en localStorage; se usará memoria.', error)
      return false
    }
  }
  return {
    leer() {
      try {
        const crudo = localStorage.getItem(llave)
        if (!crudo) return null
        const valor = JSON.parse(crudo) as { version?: number }
        if (valor.version === version) return valor as T
        if (migrar) {
          const migrado = migrar(valor)
          if (migrado) {
            guardar(migrado)
            return migrado
          }
        }
        return null
      } catch {
        return null
      }
    },
    guardar,
    borrar() {
      try {
        localStorage.removeItem(llave)
      } catch {
        /* sin almacenamiento: nada que borrar */
      }
    },
  }
}
