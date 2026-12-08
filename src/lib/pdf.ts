import { jsPDF } from 'jspdf'

import { ETIQUETA_HALLAZGO, type Hallazgo } from '@/lib/auditoria'
import { ETIQUETA_METODO } from '@/lib/estados'
import type { DatosFacturacion } from '@/lib/facturacion'
import { edad, fechaHora, fechaLarga, formatearMoneda } from '@/lib/formato'
import type { Cita, Clinica, Consulta, Medico, Paciente, Pago, Servicio } from '@/types'

const TURQUESA: [number, number, number] = [20, 184, 166]
const NAVY: [number, number, number] = [15, 42, 68]
const GRIS: [number, number, number] = [100, 116, 139]
const BORDE: [number, number, number] = [226, 232, 240]

function encabezado(doc: jsPDF, clinica: Clinica, titulo: string) {
  const { width } = doc.internal.pageSize
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, width, 30, 'F')
  doc.setFillColor(...TURQUESA)
  doc.rect(0, 30, width, 2, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('MediCore', 15, 13)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(clinica.nombre, 15, 20)
  doc.text(`${clinica.direccion} · Tel. ${clinica.telefono}`, 15, 25)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text(titulo, width - 15, 16, { align: 'right' })
}

function pieDePagina(doc: jsPDF, clinica: Clinica) {
  const total = doc.getNumberOfPages()
  for (let i = 1; i <= total; i++) {
    doc.setPage(i)
    const { width, height } = doc.internal.pageSize
    doc.setDrawColor(...BORDE)
    doc.line(15, height - 15, width - 15, height - 15)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...GRIS)
    doc.text(`MediCore · ${clinica.nombre} · Documento confidencial`, 15, height - 9)
    doc.text(`Página ${i} de ${total}`, width - 15, height - 9, { align: 'right' })
  }
}

function etiquetaValor(doc: jsPDF, etiqueta: string, valor: string, x: number, y: number) {
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...GRIS)
  doc.text(etiqueta.toUpperCase(), x, y)
  doc.setFontSize(11)
  doc.setTextColor(...NAVY)
  doc.text(valor, x, y + 5)
}

export interface DatosReceta {
  clinica: Clinica
  medico: Medico
  paciente: Paciente
  consulta: Consulta
}

export function crearRecetaPdf({ clinica, medico, paciente, consulta }: DatosReceta) {
  const doc = new jsPDF({ unit: 'mm', format: 'letter' })
  const { width } = doc.internal.pageSize
  encabezado(doc, clinica, 'Receta médica')
  const folio = `RX-${(consulta.receta?.id ?? consulta.id)
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(-8)
    .toUpperCase()}`

  let y = 42
  etiquetaValor(doc, 'Folio', folio, 15, y)
  etiquetaValor(doc, 'Fecha', fechaHora(consulta.fecha), 110, y)
  y += 14
  etiquetaValor(doc, 'Médico', medico.nombre, 15, y)
  etiquetaValor(doc, 'Especialidad · Cédula', `${medico.especialidad} · ${medico.cedula}`, 110, y)
  y += 14
  etiquetaValor(doc, 'Paciente', `${paciente.nombre} ${paciente.apellidos}`, 15, y)
  etiquetaValor(doc, 'Edad', `${edad(paciente.fechaNacimiento)} años`, 110, y)
  y += 14
  const alergias = paciente.alergias.length ? paciente.alergias.join(', ') : 'Ninguna conocida'
  etiquetaValor(doc, 'Alergias', alergias, 15, y)
  if (consulta.diagnosticos.length) {
    etiquetaValor(
      doc,
      'Diagnóstico',
      consulta.diagnosticos
        .map((d) => `${d.codigo} ${d.descripcion}`)
        .join('; ')
        .slice(0, 60),
      110,
      y,
    )
  }

  y += 16
  doc.setDrawColor(...BORDE)
  doc.line(15, y, width - 15, y)
  y += 10
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor(...NAVY)
  doc.text('Rx', 15, y)
  y += 8

  const medicamentos = consulta.receta?.medicamentos ?? []
  medicamentos.forEach((m, i) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...NAVY)
    doc.text(`${i + 1}. ${m.nombre}`, 18, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(...GRIS)
    doc.text(`${m.dosis}, ${m.frecuencia}, durante ${m.duracion}.`, 23, y + 5.5)
    y += 14
  })

  if (consulta.receta?.indicaciones) {
    y += 4
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(...NAVY)
    doc.text('Indicaciones', 15, y)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...GRIS)
    const lineas = doc.splitTextToSize(consulta.receta.indicaciones, width - 30)
    doc.text(lineas, 15, y + 6)
    y += 6 + lineas.length * 5
  }

  y = Math.max(y + 25, 220)
  doc.setDrawColor(...NAVY)
  doc.line(width / 2 - 45, y, width / 2 + 45, y)
  doc.setFontSize(9)
  doc.setTextColor(...NAVY)
  doc.text(`${medico.nombre}`, width / 2, y + 5, { align: 'center' })
  doc.setTextColor(...GRIS)
  doc.text(`Cédula ${medico.cedula}`, width / 2, y + 10, { align: 'center' })

  pieDePagina(doc, clinica)
  return doc
}

export interface DatosRecibo {
  clinica: Clinica
  pago: Pago
  paciente: Paciente
  servicio?: Servicio
  medico?: Medico
}

export function crearReciboPdf({ clinica, pago, paciente, servicio, medico }: DatosRecibo) {
  const doc = new jsPDF({ unit: 'mm', format: 'a5' })
  const { width } = doc.internal.pageSize
  encabezado(doc, clinica, `Recibo ${pago.folio}`)
  let y = 42
  etiquetaValor(doc, 'Fecha', fechaLarga(pago.fecha), 12, y)
  y += 14
  etiquetaValor(doc, 'Paciente', `${paciente.nombre} ${paciente.apellidos}`, 12, y)
  y += 14
  etiquetaValor(doc, 'Concepto', servicio?.nombre ?? 'Servicio', 12, y)
  if (medico) etiquetaValor(doc, 'Médico', medico.nombre, 80, y)
  y += 14
  etiquetaValor(doc, 'Método de pago', ETIQUETA_METODO[pago.metodo], 12, y)
  y += 18
  doc.setFillColor(204, 251, 241)
  doc.roundedRect(12, y, width - 24, 18, 4, 4, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(...NAVY)
  doc.text('TOTAL', 18, y + 11)
  doc.setFontSize(16)
  doc.text(formatearMoneda(pago.monto), width - 18, y + 12, { align: 'right' })
  y += 28
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...GRIS)
  doc.text('Comprobante interno de pago. No sustituye una factura fiscal.', 12, y)
  pieDePagina(doc, clinica)
  return doc
}

export interface DatosPase {
  clinica: Clinica
  cita: Cita
  paciente: Paciente
  medico: Medico
  servicio?: Servicio
  pago?: Pago
}

export function crearComprobantePasePdf({
  clinica,
  cita,
  paciente,
  medico,
  servicio,
  pago,
}: DatosPase) {
  const doc = new jsPDF({ unit: 'mm', format: 'a5' })
  const { width } = doc.internal.pageSize
  encabezado(doc, clinica, 'Pase de consulta')
  let y = 42
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(28)
  doc.setTextColor(...NAVY)
  doc.text(cita.pase ?? '—', 12, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...GRIS)
  doc.text('CÓDIGO DE PASE', 12, y + 5)
  y += 16
  etiquetaValor(doc, 'Paciente', `${paciente.nombre} ${paciente.apellidos}`, 12, y)
  y += 14
  etiquetaValor(doc, 'Médico', medico.nombre, 12, y)
  etiquetaValor(doc, 'Hora', fechaHora(cita.inicio), 80, y)
  y += 14
  etiquetaValor(doc, 'Servicio', servicio?.nombre ?? 'Consulta', 12, y)
  etiquetaValor(doc, 'Estado', pago ? 'Pagado' : 'Pago pendiente', 80, y)
  if (pago) {
    y += 14
    etiquetaValor(doc, 'Monto', formatearMoneda(pago.monto), 12, y)
    etiquetaValor(doc, 'Método', ETIQUETA_METODO[pago.metodo], 80, y)
  }
  y += 20
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...GRIS)
  doc.text(
    'Conserve este comprobante. El médico solicitará el código para iniciar la consulta.',
    12,
    y,
    { maxWidth: width - 24 },
  )
  pieDePagina(doc, clinica)
  return doc
}

export interface FilaReporte {
  [columna: string]: string
}

export interface OpcionesReporte {
  horizontal?: boolean
  /** Texto adicional debajo del subtítulo. */
  nota?: string
}

export function crearReportePdf(
  clinica: Clinica,
  titulo: string,
  subtitulo: string,
  columnas: string[],
  filas: FilaReporte[],
  opciones: OpcionesReporte = {},
) {
  const doc = new jsPDF({
    unit: 'mm',
    format: 'letter',
    orientation: opciones.horizontal ? 'landscape' : 'portrait',
  })
  const { width, height } = doc.internal.pageSize
  encabezado(doc, clinica, titulo)
  let y = 40
  doc.setFontSize(10)
  doc.setTextColor(...GRIS)
  doc.text(subtitulo, 15, y)
  if (opciones.nota) {
    y += 5
    doc.setFontSize(8)
    doc.text(opciones.nota, 15, y)
  }
  y += 10
  const ancho = (width - 30) / columnas.length
  const fila = (valores: string[], negrita: boolean) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...(negrita ? NAVY : GRIS))
    valores.forEach((v, i) =>
      doc.text(v, i === 0 ? 15 : 15 + ancho * (i + 1) - 2, y, {
        align: i === 0 ? 'left' : 'right',
      }),
    )
    y += 4
    doc.setDrawColor(...BORDE)
    doc.line(15, y, width - 15, y)
    y += 6
  }
  fila(columnas, true)
  for (const f of filas) {
    if (y > height - 22) {
      doc.addPage()
      y = 20
    }
    fila(
      columnas.map((c) => f[c] ?? ''),
      false,
    )
  }
  pieDePagina(doc, clinica)
  return doc
}

function tabla(
  doc: jsPDF,
  yInicial: number,
  encabezados: string[],
  filas: string[][],
  anchos: number[],
) {
  const { width, height } = doc.internal.pageSize
  let y = yInicial
  const dibujar = (valores: string[], negrita: boolean) => {
    if (y > height - 22) {
      doc.addPage()
      y = 20
    }
    doc.setFont('helvetica', negrita ? 'bold' : 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...(negrita ? NAVY : GRIS))
    let x = 15
    valores.forEach((valor, i) => {
      doc.text(valor.slice(0, 48), x, y, { maxWidth: anchos[i] - 2 })
      x += anchos[i]
    })
    y += 5
    doc.setDrawColor(...BORDE)
    doc.line(15, y - 2, width - 15, y - 2)
    y += 2
  }
  dibujar(encabezados, true)
  for (const fila of filas) dibujar(fila, false)
  return y
}

export function crearCuentasPdf(
  clinica: Clinica,
  datos: DatosFacturacion,
  desde: string,
  hasta: string,
) {
  const doc = new jsPDF({ unit: 'mm', format: 'letter', orientation: 'landscape' })
  encabezado(doc, clinica, 'Cuentas para el contador')
  let y = 40
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...GRIS)
  doc.text(`Periodo: ${desde} a ${hasta}`, 15, y)
  y += 8

  const resumen = [
    ['Total cobrado', formatearMoneda(datos.resumen.total)],
    ['Número de pagos', String(datos.resumen.numeroPagos)],
    ['Cuentas por cobrar', formatearMoneda(datos.resumen.porCobrarTotal)],
    ['Citas por cobrar', String(datos.resumen.porCobrarNumero)],
    ['Efectivo', formatearMoneda(datos.resumen.porMetodo.efectivo)],
    ['Tarjeta', formatearMoneda(datos.resumen.porMetodo.tarjeta)],
    ['Transferencia', formatearMoneda(datos.resumen.porMetodo.transferencia)],
  ]
  resumen.forEach(([etiqueta, valor], i) => {
    const columna = i < 4 ? 15 : 110
    const fila = i < 4 ? i : i - 4
    doc.setFontSize(8)
    doc.setTextColor(...GRIS)
    doc.text(etiqueta.toUpperCase(), columna, y + fila * 8)
    doc.setFontSize(11)
    doc.setTextColor(...NAVY)
    doc.text(valor, columna, y + fila * 8 + 5)
  })
  y += 38

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...NAVY)
  doc.text('Pagos del periodo', 15, y)
  y += 6
  y = tabla(
    doc,
    y,
    ['Folio', 'Fecha', 'Paciente', 'Servicio', 'Médico', 'Método', 'Total'],
    datos.pagos.map((p) => [p.Folio, p.Fecha, p.Paciente, p.Servicio, p.Médico, p.Método, p.Total]),
    [20, 22, 58, 48, 48, 25, 25],
  )

  if (datos.porCobrar.length > 0) {
    doc.addPage()
    y = 20
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...NAVY)
    doc.text('Cuentas por cobrar', 15, y)
    y += 6
    y = tabla(
      doc,
      y,
      ['Cita', 'Fecha', 'Paciente', 'Servicio', 'Médico', 'Total', 'Días'],
      datos.porCobrar.map((p) => [
        p.Cita,
        p.Fecha,
        p.Paciente,
        p.Servicio,
        p.Médico,
        p.Total,
        p.Días,
      ]),
      [22, 22, 60, 50, 50, 25, 18],
    )
  }

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...GRIS)
  doc.text(
    'Desglose de IVA informativo. No sustituye una factura fiscal.',
    15,
    doc.internal.pageSize.height - 22,
  )
  pieDePagina(doc, clinica)
  return doc
}

export function crearAuditoriaPdf(
  clinica: Clinica,
  hallazgos: Hallazgo[],
  desde: string,
  hasta: string,
) {
  return crearReportePdf(
    clinica,
    'Auditoría operativa',
    `Periodo: ${desde} a ${hasta} · ${hallazgos.length} hallazgos`,
    ['Severidad', 'Tipo', 'Fecha', 'Detalle', 'Monto'],
    hallazgos.map((h) => ({
      Severidad: h.severidad.toUpperCase(),
      Tipo: ETIQUETA_HALLAZGO[h.tipo],
      Fecha: fechaHora(h.fecha),
      Detalle: h.detalle.slice(0, 70),
      Monto: h.monto ? formatearMoneda(h.monto) : '—',
    })),
    {
      horizontal: true,
      nota: 'Documento confidencial para revisión de administración.',
    },
  )
}

export function descargar(doc: jsPDF, nombre: string) {
  doc.save(nombre)
}
