import { formatearMoneda } from '@/lib/formato'
import type { ArqueoCaja, Cita, Consulta, Pago } from '@/types'

export type TipoHallazgo =
  | 'consulta_sin_pase'
  | 'llegada_sin_consulta'
  | 'atendida_sin_pago'
  | 'cobro_sin_cita'
  | 'diferencia_arqueo'
  | 'cancelada_con_pago'

export type Severidad = 'alta' | 'media' | 'baja'

export interface Hallazgo {
  tipo: TipoHallazgo
  severidad: Severidad
  fecha: string
  pacienteId?: string
  medicoId?: string
  citaId?: string
  detalle: string
  monto?: number
}

export const ETIQUETA_HALLAZGO: Record<TipoHallazgo, string> = {
  consulta_sin_pase: 'Consulta sin pase validado',
  llegada_sin_consulta: 'Llegada sin consulta cerrada',
  atendida_sin_pago: 'Atención sin pago',
  cobro_sin_cita: 'Cobro sin cita',
  diferencia_arqueo: 'Diferencia de caja',
  cancelada_con_pago: 'Cita cancelada con pago',
}

export const ORDEN_SEVERIDAD: Record<Severidad, number> = { alta: 0, media: 1, baja: 2 }

export interface DatosAuditoria {
  citas: Cita[]
  consultas: Consulta[]
  pagos: Pago[]
  arqueos: ArqueoCaja[]
  desde: string
  hasta: string
  controlLlegadaDesde: string
}

/** Margen para no marcar como pendiente a un paciente que acaba de llegar. */
const hace2Horas = () => Date.now() - 2 * 60 * 60 * 1000

export function detectarHallazgos({
  citas,
  consultas,
  pagos,
  arqueos,
  desde,
  hasta,
  controlLlegadaDesde,
}: DatosAuditoria): Hallazgo[] {
  const consultasPorCita = new Map(consultas.map((c) => [c.citaId, c]))
  const pagosPorCita = new Map(pagos.filter((p) => p.citaId).map((p) => [p.citaId as string, p]))
  const citasPeriodo = citas.filter((c) => c.inicio >= desde && c.inicio < hasta)
  const pagosPeriodo = pagos.filter((p) => p.fecha >= desde && p.fecha < hasta)
  const arqueosPeriodo = arqueos.filter((a) => {
    const fecha = new Date(`${a.fecha}T12:00:00`).toISOString()
    return fecha >= desde && fecha < hasta
  })
  const hallazgos: Hallazgo[] = []

  for (const consulta of consultas) {
    if (consulta.fecha < desde || consulta.fecha >= hasta) continue
    const cita = citas.find((c) => c.id === consulta.citaId)
    if (!cita || cita.archivada) continue
    if (cita.inicio < controlLlegadaDesde) continue
    if (!cita.llegadaEn || !cita.paseValidadoEn) {
      hallazgos.push({
        tipo: 'consulta_sin_pase',
        severidad: 'alta',
        fecha: consulta.fecha,
        pacienteId: consulta.pacienteId,
        medicoId: consulta.medicoId,
        citaId: cita.id,
        detalle: 'La consulta se registró sin un pase de llegada validado.',
      })
    }
  }

  for (const cita of citasPeriodo) {
    if (cita.archivada) continue
    const consulta = consultasPorCita.get(cita.id)
    const pago = pagosPorCita.get(cita.id)

    if (
      cita.llegadaEn &&
      !consulta &&
      cita.estado !== 'cancelada' &&
      new Date(cita.llegadaEn).getTime() < hace2Horas()
    ) {
      hallazgos.push({
        tipo: 'llegada_sin_consulta',
        severidad: 'media',
        fecha: cita.llegadaEn,
        pacienteId: cita.pacienteId,
        medicoId: cita.medicoId,
        citaId: cita.id,
        detalle: 'El paciente llegó, pero no se cerró una consulta en el sistema.',
      })
    }

    if (
      (cita.estado === 'asistio' || consulta) &&
      !pago &&
      new Date(cita.fin).getTime() < hace2Horas()
    ) {
      hallazgos.push({
        tipo: 'atendida_sin_pago',
        severidad: 'media',
        fecha: cita.fin,
        pacienteId: cita.pacienteId,
        medicoId: cita.medicoId,
        citaId: cita.id,
        detalle: 'La atención quedó registrada sin un cobro asociado.',
      })
    }

    if (cita.estado === 'cancelada' && pago) {
      hallazgos.push({
        tipo: 'cancelada_con_pago',
        severidad: 'alta',
        fecha: cita.inicio,
        pacienteId: cita.pacienteId,
        medicoId: cita.medicoId,
        citaId: cita.id,
        detalle: 'La cita está cancelada, pero tiene un pago registrado.',
        monto: pago.monto,
      })
    }
  }

  for (const pago of pagosPeriodo) {
    if (!pago.citaId) {
      hallazgos.push({
        tipo: 'cobro_sin_cita',
        severidad: 'baja',
        fecha: pago.fecha,
        pacienteId: pago.pacienteId,
        medicoId: pago.medicoId,
        detalle: `Cobro ${pago.folio} registrado como servicio directo.`,
        monto: pago.monto,
      })
    }
  }

  for (const arqueo of arqueosPeriodo) {
    if (Math.abs(arqueo.diferencia) >= 0.01) {
      hallazgos.push({
        tipo: 'diferencia_arqueo',
        severidad: 'alta',
        fecha: arqueo.creadoEn,
        detalle: `Cierre de caja con diferencia de ${formatearMoneda(arqueo.diferencia)}.`,
        monto: arqueo.diferencia,
      })
    }
  }

  return hallazgos.sort(
    (a, b) =>
      ORDEN_SEVERIDAD[a.severidad] - ORDEN_SEVERIDAD[b.severidad] || b.fecha.localeCompare(a.fecha),
  )
}
