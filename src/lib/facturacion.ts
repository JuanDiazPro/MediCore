import type { Cita, Medico, MetodoPago, Paciente, Pago, Servicio } from '@/types'

export const RFC_PUBLICO_GENERAL = 'XAXX010101000'

export interface IndicesFacturacion {
  pacientes: Map<string, Paciente>
  servicios: Map<string, Servicio>
  medicos: Map<string, Medico>
}

export interface FilaPago {
  Folio: string
  Fecha: string
  Paciente: string
  RFC: string
  Servicio: string
  Médico: string
  Método: string
  Subtotal: string
  IVA: string
  Total: string
  Cita: string
}

export interface FilaPorCobrar {
  Cita: string
  Fecha: string
  Paciente: string
  Servicio: string
  Médico: string
  Total: string
  Días: string
}

export interface FilaCuentaPaciente {
  Paciente: string
  RFC: string
  Cargos: string
  Pagado: string
  Saldo: string
}

export interface ResumenFacturacion {
  total: number
  numeroPagos: number
  porCobrarTotal: number
  porCobrarNumero: number
  porMetodo: Record<MetodoPago, number>
  porMedico: { nombre: string; total: number }[]
  porServicio: { nombre: string; total: number }[]
}

export interface DatosFacturacion {
  resumen: ResumenFacturacion
  pagos: FilaPago[]
  porCobrar: FilaPorCobrar[]
  cuentas: FilaCuentaPaciente[]
}

const centavos = (n: number) => Math.round(n * 100)
const pesos = (c: number) => c / 100
const fmt = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)

/** Desglose demostrativo: el total incluye IVA. */
export function desglosarIva(total: number) {
  const subtotal = Math.round(centavos(total) / 1.16) / 100
  const iva = Math.round((total - subtotal) * 100) / 100
  return { subtotal, iva }
}

const fechaCorta = (iso: string) =>
  new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  )

const diasDesde = (iso: string) =>
  Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000))

export function construirFacturacion(
  pagos: Pago[],
  citas: Cita[],
  indices: IndicesFacturacion,
  desde: string,
  hasta: string,
): DatosFacturacion {
  const nombrePaciente = (id: string) => {
    const p = indices.pacientes.get(id)
    return p ? `${p.nombre} ${p.apellidos}` : 'Paciente'
  }
  const nombreMedico = (id: string) =>
    indices.medicos.get(id)?.nombre.replace(/^Dra?\.\s/, '') ?? 'Médico'
  const nombreServicio = (id: string) => indices.servicios.get(id)?.nombre ?? 'Servicio'

  const pagosPeriodo = pagos.filter((p) => p.fecha >= desde && p.fecha < hasta)
  const citasPeriodo = citas.filter((c) => c.inicio >= desde && c.inicio < hasta)
  const cobradas = new Set(pagos.map((p) => p.citaId).filter(Boolean))

  const porCobrarCitas = citasPeriodo.filter(
    (c) =>
      (c.estado === 'asistio' || !!c.llegadaEn) && c.estado !== 'cancelada' && !cobradas.has(c.id),
  )

  const filasPagos: FilaPago[] = pagosPeriodo.map((p) => {
    const { subtotal, iva } = desglosarIva(p.monto)
    return {
      Folio: p.folio,
      Fecha: fechaCorta(p.fecha),
      Paciente: nombrePaciente(p.pacienteId),
      RFC: RFC_PUBLICO_GENERAL,
      Servicio: nombreServicio(p.servicioId),
      Médico: nombreMedico(p.medicoId),
      Método: p.metodo.charAt(0).toUpperCase() + p.metodo.slice(1),
      Subtotal: fmt(subtotal),
      IVA: fmt(iva),
      Total: fmt(p.monto),
      Cita: p.citaId ?? 'Servicio directo',
    }
  })

  const filasPorCobrar: FilaPorCobrar[] = porCobrarCitas.map((c) => ({
    Cita: c.id,
    Fecha: fechaCorta(c.inicio),
    Paciente: nombrePaciente(c.pacienteId),
    Servicio: nombreServicio(c.servicioId),
    Médico: nombreMedico(c.medicoId),
    Total: fmt(indices.servicios.get(c.servicioId)?.precio ?? 0),
    Días: String(diasDesde(c.inicio)),
  }))

  const totalPorMedico = new Map<string, number>()
  const totalPorServicio = new Map<string, number>()
  const totalPorMetodo: Record<MetodoPago, number> = {
    efectivo: 0,
    tarjeta: 0,
    transferencia: 0,
  }
  let totalCentavos = 0
  for (const p of pagosPeriodo) {
    const c = centavos(p.monto)
    totalCentavos += c
    totalPorMetodo[p.metodo] = pesos(centavos(totalPorMetodo[p.metodo]) + c)
    const medico = nombreMedico(p.medicoId)
    totalPorMedico.set(medico, pesos(centavos(totalPorMedico.get(medico) ?? 0) + c))
    const servicio = nombreServicio(p.servicioId)
    totalPorServicio.set(servicio, pesos(centavos(totalPorServicio.get(servicio) ?? 0) + c))
  }

  const porCobrarTotal = porCobrarCitas.reduce(
    (acc, c) => acc + centavos(indices.servicios.get(c.servicioId)?.precio ?? 0),
    0,
  )

  const cuentas = new Map<string, { cargos: number; pagado: number }>()
  for (const p of pagosPeriodo) {
    const actual = cuentas.get(p.pacienteId) ?? { cargos: 0, pagado: 0 }
    actual.cargos += centavos(p.monto)
    actual.pagado += centavos(p.monto)
    cuentas.set(p.pacienteId, actual)
  }
  for (const c of porCobrarCitas) {
    const actual = cuentas.get(c.pacienteId) ?? { cargos: 0, pagado: 0 }
    actual.cargos += centavos(indices.servicios.get(c.servicioId)?.precio ?? 0)
    cuentas.set(c.pacienteId, actual)
  }

  return {
    resumen: {
      total: pesos(totalCentavos),
      numeroPagos: pagosPeriodo.length,
      porCobrarTotal: pesos(porCobrarTotal),
      porCobrarNumero: porCobrarCitas.length,
      porMetodo: totalPorMetodo,
      porMedico: [...totalPorMedico.entries()]
        .map(([nombre, total]) => ({ nombre, total }))
        .sort((a, b) => b.total - a.total),
      porServicio: [...totalPorServicio.entries()]
        .map(([nombre, total]) => ({ nombre, total }))
        .sort((a, b) => b.total - a.total),
    },
    pagos: filasPagos,
    porCobrar: filasPorCobrar,
    cuentas: [...cuentas.entries()]
      .map(([pacienteId, importes]) => ({
        Paciente: nombrePaciente(pacienteId),
        RFC: RFC_PUBLICO_GENERAL,
        Cargos: fmt(pesos(importes.cargos)),
        Pagado: fmt(pesos(importes.pagado)),
        Saldo: fmt(pesos(importes.cargos - importes.pagado)),
      }))
      .sort((a, b) => a.Paciente.localeCompare(b.Paciente)),
  }
}
