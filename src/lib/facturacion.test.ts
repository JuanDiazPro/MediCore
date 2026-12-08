import { addDays, subDays } from 'date-fns'

import { construirFacturacion, desglosarIva } from '@/lib/facturacion'
import { crearCuentasPdf } from '@/lib/pdf'
import { generarBaseDatos } from '@/mocks/generador'
import type { Cita, Pago } from '@/types'

const hoy = new Date('2026-12-08T12:00:00.000Z')
const bd = generarBaseDatos({ hoy, pacientes: 5 })
const paciente = bd.pacientes[0]
const medico = bd.medicos[0]
const servicio = bd.servicios[0]
const desde = subDays(hoy, 1).toISOString()
const hasta = addDays(hoy, 1).toISOString()

const citaPagada: Cita = {
  id: 'cita-pagada',
  pacienteId: paciente.id,
  medicoId: medico.id,
  servicioId: servicio.id,
  inicio: hoy.toISOString(),
  fin: new Date(hoy.getTime() + 30 * 60_000).toISOString(),
  estado: 'asistio',
  recordatorioEnviado: true,
  archivada: false,
}
const citaPorCobrar: Cita = {
  ...citaPagada,
  id: 'cita-por-cobrar',
  inicio: new Date(hoy.getTime() - 3 * 60 * 60_000).toISOString(),
  fin: new Date(hoy.getTime() - 2.5 * 60 * 60_000).toISOString(),
}

const pagoCita: Pago = {
  id: 'pago-1',
  folio: 'MC-000001',
  pacienteId: paciente.id,
  citaId: citaPagada.id,
  servicioId: servicio.id,
  medicoId: medico.id,
  monto: 116,
  metodo: 'tarjeta',
  fecha: hoy.toISOString(),
}
const pagoDirecto: Pago = {
  id: 'pago-2',
  folio: 'MC-000002',
  pacienteId: paciente.id,
  servicioId: servicio.id,
  medicoId: medico.id,
  monto: 100,
  metodo: 'efectivo',
  fecha: hoy.toISOString(),
}

const indices = {
  pacientes: new Map([[paciente.id, paciente]]),
  medicos: new Map([[medico.id, medico]]),
  servicios: new Map([[servicio.id, servicio]]),
}

describe('facturación', () => {
  it('desglosa el IVA incluido en el total', () => {
    expect(desglosarIva(116)).toEqual({ subtotal: 100, iva: 16 })
  })

  it('suma pagos, cuentas por cobrar y saldo por paciente', () => {
    const datos = construirFacturacion(
      [pagoCita, pagoDirecto],
      [citaPagada, citaPorCobrar],
      indices,
      desde,
      hasta,
    )
    expect(datos.resumen.total).toBe(216)
    expect(datos.resumen.numeroPagos).toBe(2)
    expect(datos.resumen.porMetodo.tarjeta).toBe(116)
    expect(datos.resumen.porMetodo.efectivo).toBe(100)
    expect(datos.resumen.porCobrarNumero).toBe(1)
    expect(datos.resumen.porCobrarTotal).toBe(servicio.precio)
    expect(datos.cuentas[0].Saldo).toBe(
      new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(
        servicio.precio,
      ),
    )
  })

  it('no duplica como por cobrar una cita ya pagada', () => {
    const datos = construirFacturacion([pagoCita], [citaPagada], indices, desde, hasta)
    expect(datos.porCobrar).toHaveLength(0)
    expect(datos.resumen.porCobrarTotal).toBe(0)
  })

  it('genera el PDF de cuentas sin errores', () => {
    const datos = construirFacturacion(
      [pagoCita, pagoDirecto],
      [citaPagada, citaPorCobrar],
      indices,
      desde,
      hasta,
    )
    const doc = crearCuentasPdf(bd.clinica, datos, desde, hasta)
    expect(doc.getNumberOfPages()).toBeGreaterThan(0)
    expect(doc.output()).toContain('Cuentas')
  })
})
