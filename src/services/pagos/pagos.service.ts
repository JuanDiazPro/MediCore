import type { ArqueoCaja, MetodoPago, Pago } from '@/types'

export interface FiltroPagos {
  desde?: string
  hasta?: string
  pacienteId?: string
  medicoId?: string
  citaId?: string
}

export interface NuevoPago {
  pacienteId: string
  servicioId: string
  medicoId: string
  citaId?: string
  monto: number
  metodo: MetodoPago
}

export interface DatosArqueo {
  /** Día del corte en formato "yyyy-MM-dd". */
  fecha: string
  contado: number
}

export interface PagosService {
  listar(filtro?: FiltroPagos): Promise<Pago[]>
  /** Registra el cobro y le asigna un folio consecutivo. */
  registrar(datos: NuevoPago): Promise<Pago>
  listarArqueos(): Promise<ArqueoCaja[]>
  obtenerArqueo(fecha: string): Promise<ArqueoCaja | null>
  guardarArqueo(datos: DatosArqueo): Promise<ArqueoCaja>
}
