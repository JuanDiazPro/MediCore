import { crearComprobantePasePdf } from '@/lib/pdf'
import { detectarHallazgos } from '@/lib/auditoria'
import { crearAuditoriaPdf } from '@/lib/pdf'
import { generarBaseDatos } from '@/mocks/generador'

const bd = generarBaseDatos({ hoy: new Date(2026, 11, 8), pacientes: 20 })
const cita = bd.citas.find((c) => c.pase && c.llegadaEn)!
const paciente = bd.pacientes.find((p) => p.id === cita.pacienteId)!
const medico = bd.medicos.find((m) => m.id === cita.medicoId)!
const servicio = bd.servicios.find((s) => s.id === cita.servicioId)!

describe('documentos operativos', () => {
  it('genera el comprobante de pase con folio', () => {
    const doc = crearComprobantePasePdf({
      clinica: bd.clinica,
      cita,
      paciente,
      medico,
      servicio,
    })
    expect(doc.getNumberOfPages()).toBe(1)
    expect(doc.output()).toContain(cita.pase!)
    expect(doc.output()).toContain('Pase')
  })

  it('genera la auditoría en PDF', () => {
    const hallazgos = detectarHallazgos({
      citas: bd.citas,
      consultas: bd.consultas,
      pagos: bd.pagos,
      arqueos: [],
      desde: new Date(2026, 11, 1).toISOString(),
      hasta: new Date(2026, 11, 9).toISOString(),
      controlLlegadaDesde: new Date(2026, 11, 8).toISOString(),
    })
    const doc = crearAuditoriaPdf(bd.clinica, hallazgos, '2026-12-01', '2026-12-08')
    expect(doc.getNumberOfPages()).toBeGreaterThan(0)
    expect(doc.output()).toContain('Auditor')
  })
})
