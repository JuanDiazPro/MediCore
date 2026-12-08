import type { DatosFacturacion } from '@/lib/facturacion'
import { formatearMoneda } from '@/lib/formato'
import type { Clinica } from '@/types'

const nota = 'MediCore · Documento confidencial · Información generada por el sistema.'

export async function descargarCuentasExcel(
  datos: DatosFacturacion,
  clinica: Clinica,
  desde: string,
  hasta: string,
) {
  const { default: writeExcelFile } = await import('write-excel-file/browser')

  const resumen: (string | number)[][] = [
    ['MediCore · Cuentas para el contador'],
    [clinica.nombre, clinica.correo, clinica.telefono],
    ['Periodo', desde, 'a', hasta],
    [],
    ['Total cobrado', formatearMoneda(datos.resumen.total)],
    ['Número de pagos', datos.resumen.numeroPagos],
    ['Cuentas por cobrar', formatearMoneda(datos.resumen.porCobrarTotal)],
    ['Citas por cobrar', datos.resumen.porCobrarNumero],
    [],
    ['Por método de pago'],
    ['Efectivo', formatearMoneda(datos.resumen.porMetodo.efectivo)],
    ['Tarjeta', formatearMoneda(datos.resumen.porMetodo.tarjeta)],
    ['Transferencia', formatearMoneda(datos.resumen.porMetodo.transferencia)],
    [],
    ['Ingresos por médico'],
    ...datos.resumen.porMedico.map((m) => [m.nombre, formatearMoneda(m.total)]),
    [],
    ['Ingresos por servicio'],
    ...datos.resumen.porServicio.map((s) => [s.nombre, formatearMoneda(s.total)]),
    [],
    [nota],
  ]

  const pagos: (string | number)[][] = [
    [
      'Folio',
      'Fecha',
      'Paciente',
      'RFC',
      'Servicio',
      'Médico',
      'Método',
      'Subtotal',
      'IVA',
      'Total',
      'Cita',
    ],
    ...datos.pagos.map((p) => [
      p.Folio,
      p.Fecha,
      p.Paciente,
      p.RFC,
      p.Servicio,
      p.Médico,
      p.Método,
      p.Subtotal,
      p.IVA,
      p.Total,
      p.Cita,
    ]),
    [],
    [nota],
  ]

  const porCobrar: (string | number)[][] = [
    ['Cita', 'Fecha', 'Paciente', 'Servicio', 'Médico', 'Total', 'Días'],
    ...datos.porCobrar.map((p) => [
      p.Cita,
      p.Fecha,
      p.Paciente,
      p.Servicio,
      p.Médico,
      p.Total,
      p.Días,
    ]),
    [],
    [nota],
  ]

  const cuentas: (string | number)[][] = [
    ['Paciente', 'RFC', 'Cargos', 'Pagado', 'Saldo'],
    ...datos.cuentas.map((c) => [c.Paciente, c.RFC, c.Cargos, c.Pagado, c.Saldo]),
    [],
    [nota],
  ]

  await writeExcelFile([
    {
      sheet: 'Resumen',
      data: resumen,
      columns: [{ width: 32 }, { width: 22 }, { width: 14 }, { width: 14 }],
    },
    {
      sheet: 'Pagos',
      data: pagos,
      columns: [
        { width: 14 },
        { width: 14 },
        { width: 28 },
        { width: 18 },
        { width: 24 },
        { width: 24 },
        { width: 14 },
        { width: 14 },
        { width: 12 },
        { width: 14 },
        { width: 18 },
      ],
      stickyRowsCount: 1,
    },
    {
      sheet: 'Por cobrar',
      data: porCobrar,
      columns: [
        { width: 14 },
        { width: 14 },
        { width: 28 },
        { width: 24 },
        { width: 24 },
        { width: 14 },
        { width: 10 },
      ],
      stickyRowsCount: 1,
    },
    {
      sheet: 'Cuentas por paciente',
      data: cuentas,
      columns: [{ width: 30 }, { width: 18 }, { width: 16 }, { width: 16 }, { width: 16 }],
      stickyRowsCount: 1,
    },
  ]).toFile(`auditoria-${desde}-a-${hasta}.xlsx`)
}
