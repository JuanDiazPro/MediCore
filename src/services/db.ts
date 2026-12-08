import { crearAlmacen } from '@/lib/storage'
import { ajustarAHoy } from '@/mocks/actualizarFechas'
import { VERSION_ESQUEMA } from '@/mocks/version'
import type { BaseDatos, Cita, Clinica, Usuario } from '@/types'

const reemplazarCorreos = (texto: string) => {
  if (texto === 'admin@demo.medicore') return 'admin@medicore.mx'
  if (texto === 'medico@demo.medicore') return 'medico@medicore.mx'
  if (texto === 'recepcion@demo.medicore') return 'recepcion@medicore.mx'
  return texto.replace(/@demo\.medicore$/i, '@pacientes.medicore.mx')
}

/** Migración v4 → v5: nombres/correos de producción y campos de control operativo. */
export function migrarBaseDatos(valor: unknown): BaseDatos | null {
  const viejo = valor as Partial<BaseDatos> & { version?: number }
  if (viejo.version !== 4 || !viejo.clinica || !Array.isArray(viejo.citas)) return null
  const clinica: Clinica = {
    ...viejo.clinica,
    nombre: 'Clínica MediCore',
    correo: 'contacto@medicore.mx',
    controlLlegadaDesde: new Date().toISOString(),
    exigirPase: true,
  }
  const usuarios = (viejo.usuarios ?? []).map((u) => ({
    ...u,
    correo: reemplazarCorreos(u.correo),
  })) as Usuario[]
  const pacientes = (viejo.pacientes ?? []).map((p) => ({
    ...p,
    correo: reemplazarCorreos(p.correo),
  }))
  const medicos = (viejo.medicos ?? []).map((m) => ({
    ...m,
    cedula: m.cedula.replace(/^DEMO-/i, ''),
  }))
  const citas = (viejo.citas ?? []).map((c): Cita => ({ ...c, archivada: c.archivada ?? false }))
  const mensajes = (viejo.mensajes ?? []).map((m) => ({
    ...m,
    texto: m.texto.replace(/Clínica Integral Demo/gi, 'Clínica MediCore'),
  }))
  const campanas = (viejo.campanas ?? []).map((c) => ({
    ...c,
    mensaje: c.mensaje.replace(/Clínica Integral Demo/gi, 'Clínica MediCore'),
  }))
  return {
    ...(viejo as BaseDatos),
    version: VERSION_ESQUEMA,
    clinica,
    usuarios,
    pacientes,
    medicos,
    citas,
    mensajes,
    campanas,
    arqueos: [],
  }
}

/**
 * "Base de datos" local. SOLO la usan las implementaciones *.mock.ts de los servicios;
 * las pantallas nunca la importan directamente.
 */
const almacen = crearAlmacen<BaseDatos>('db', VERSION_ESQUEMA, migrarBaseDatos)
let bd: BaseDatos | null = null
let cargando: Promise<BaseDatos> | null = null

async function generar(): Promise<BaseDatos> {
  // Carga diferida: Faker solo se descarga la primera vez que se generan datos.
  const { generarBaseDatos } = await import('@/mocks/generador')
  const nueva = generarBaseDatos()
  almacen.guardar(nueva)
  return nueva
}

export async function obtenerBD(): Promise<BaseDatos> {
  if (bd) return bd
  if (!cargando) {
    cargando = (async () => {
      const guardada = almacen.leer()
      const vigente = guardada && ajustarAHoy(guardada)
      if (vigente && vigente !== guardada) almacen.guardar(vigente)
      bd = vigente ?? (await generar())
      cargando = null
      return bd
    })()
  }
  return cargando
}

/** Fuerza a releer la base guardada (útil cuando otra pestaña hizo cambios). */
export async function refrescarBD(): Promise<BaseDatos> {
  bd = null
  cargando = null
  return obtenerBD()
}

/** Guarda los cambios hechos sobre la base en memoria. */
export function persistir() {
  if (bd) almacen.guardar(bd)
}

/** Borra todo y regenera los datos semilla. */
export async function reiniciarBD(): Promise<BaseDatos> {
  almacen.borrar()
  bd = null
  bd = await generar()
  return bd
}

/** Solo para pruebas: inyecta una base ya generada. */
export function establecerBD(nueva: BaseDatos) {
  bd = nueva
}

export function nuevoId(prefijo: string) {
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}
