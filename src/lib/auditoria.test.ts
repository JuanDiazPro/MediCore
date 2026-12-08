import { addDays, format, subDays, subHours } from 'date-fns'

import { detectarHallazgos } from '@/lib/auditoria'
import { generarBaseDatos } from '@/mocks/generador'
import type { ArqueoCaja, Cita, Consulta, Pago } from '@/types'

const ahora = new Date()
const desde = subDays(ahora, 1).toISOString()
const hasta = addDays(ahora, 1).toISOString()
const bd = generarBaseDatos({ hoy: ahora, pacientes: 5 })
const paciente = bd.pacientes[0]
const medico = bd.medicos[0]
const servicio = bd.servicios[0]

const baseCita: Cita = {
  id: 'cita-1',
  pacienteId: paciente.id,
  medicoId: medico.id,
  servicioId: servicio.id,
  inicio: subHours(ahora, 3).toISOString(),
  fin: subHours(ahora, 2.5).toISOString(),
  estado: 'asistio',
  recordatorioEnviado: true,
  archivada: false,
}
const consulta: Consulta = {
  id: 'con-1',
  citaId: baseCita.id,
  pacienteId: paciente.id,
  medicoId: medico.id,
  fecha: baseCita.inicio,
  subjetivo: 's',
  objetivo: 'o',
  analisis: 'a',
  plan: 'p',
  signos: {},
  diagnosticos: [],
}
const pago: Pago = {
  id: 'pag-1',
  folio: 'MC-000001',
  pacienteId: paciente.id,
  servicioId: servicio.id,
  medicoId: medico.id,
  monto: 500,
  metodo: 'efectivo',
  fecha: baseCita.inicio,
}
const arqueo: ArqueoCaja = {
  id: 'arq-1',
  fecha: format(ahora, 'yyyy-MM-dd'),
  esperado: 500,
  contado: 490,
  diferencia: -10,
  usuario: 'Recepción',
  creadoEn: subHours(ahora, 1).toISOString(),
}

describe('auditoría operativa', () => {
  it('detecta consultas sin pase, llegadas sin consulta y atenciones sin pago', () => {
    const citaSinPase = { ...baseCita, id: 'cita-sin-pase', llegadaEn: undefined }
    const consultaSinPase = { ...consulta, citaId: citaSinPase.id }
    const citaSinConsulta = {
      ...baseCita,
      id: 'cita-sin-consulta',
      estado: 'confirmada' as const,
      llegadaEn: subHours(ahora, 3).toISOString(),
    }
    const hallazgos = detectarHallazgos({
      citas: [citaSinPase, citaSinConsulta],
      consultas: [consultaSinPase],
      pagos: [],
      arqueos: [],
      desde,
      hasta,
      controlLlegadaDesde: subDays(ahora, 1).toISOString(),
    })
    expect(hallazgos.map((h) => h.tipo)).toEqual(
      expect.arrayContaining(['consulta_sin_pase', 'llegada_sin_consulta', 'atendida_sin_pago']),
    )
  })

  it('detecta cobros sin cita y diferencias de arqueo', () => {
    const hallazgos = detectarHallazgos({
      citas: [],
      consultas: [],
      pagos: [pago],
      arqueos: [arqueo],
      desde,
      hasta,
      controlLlegadaDesde: desde,
    })
    expect(hallazgos.map((h) => h.tipo)).toEqual(
      expect.arrayContaining(['cobro_sin_cita', 'diferencia_arqueo']),
    )
  })

  it('no marca una consulta con pase validado', () => {
    const citaValida = {
      ...baseCita,
      id: 'cita-valida',
      llegadaEn: subHours(ahora, 4).toISOString(),
      pase: 'ABCD',
      paseValidadoEn: subHours(ahora, 3.5).toISOString(),
    }
    const consultaValida = { ...consulta, citaId: citaValida.id }
    const pagoCita: Pago = { ...pago, citaId: citaValida.id }
    const hallazgos = detectarHallazgos({
      citas: [citaValida],
      consultas: [consultaValida],
      pagos: [pagoCita],
      arqueos: [],
      desde,
      hasta,
      controlLlegadaDesde: subDays(ahora, 1).toISOString(),
    })
    expect(hallazgos).toHaveLength(0)
  })
})
