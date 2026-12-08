import type { Cita, EstadoCita } from '@/types'

export interface FiltroCitas {
  desde?: string
  hasta?: string
  medicoId?: string
  pacienteId?: string
  estados?: EstadoCita[]
  /** Incluye citas archivadas (reportes históricos y expediente). */
  incluirArchivadas?: boolean
}

export interface NuevaCita {
  pacienteId: string
  medicoId: string
  servicioId: string
  inicio: string
  notas?: string
}

export interface DatosLlegada {
  /** Miniatura JPEG en data URL; se guarda solo en este dispositivo. */
  foto?: string
}

export interface ResumenArchivo {
  anio: number
  total: number
  archivadas: number
}

export interface CitasService {
  listar(filtro?: FiltroCitas): Promise<Cita[]>
  obtener(id: string): Promise<Cita>
  /** Valida empalmes y horario del médico. */
  crear(datos: NuevaCita): Promise<Cita>
  /** Reprograma conservando la duración; valida empalmes y horario. */
  mover(id: string, inicio: string, fin?: string): Promise<Cita>
  cambiarEstado(id: string, estado: EstadoCita): Promise<Cita>
  /** Envío del recordatorio de la cita al paciente. */
  enviarRecordatorio(id: string): Promise<Cita>
  /** Registra la llegada y genera el pase de consulta. */
  registrarLlegada(id: string, datos?: DatosLlegada): Promise<Cita>
  /** El médico valida el código del pase antes de atender. */
  validarPase(id: string, codigo: string): Promise<Cita>
  /** Archivado lógico por año (no borra registros). */
  archivarPorAnio(anio: number, archivar: boolean): Promise<number>
  resumenArchivo(): Promise<ResumenArchivo[]>
}
