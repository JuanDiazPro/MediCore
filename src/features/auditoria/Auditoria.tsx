import { useMemo, useState } from 'react'
import { addDays, format, parseISO, startOfMonth, subMonths } from 'date-fns'
import {
  AlertTriangle,
  CalendarCheck,
  CircleDollarSign,
  ClipboardList,
  FileDown,
  HeartPulse,
  History,
  MessageCircle,
  Receipt,
  ShieldCheck,
  Stethoscope,
  Wallet,
} from 'lucide-react'

import { Cargando, ErrorCarga, Vacio } from '@/components/layout/Estados'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatCard } from '@/components/layout/StatCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { ExportarCuentasDialogo } from '@/features/auditoria/ExportarCuentasDialogo'
import { useDatosAuditoria, useDatosFacturacion } from '@/features/auditoria/useFacturacion'
import { useArqueos } from '@/features/caja/usePagos'
import { useBitacoraGlobal } from '@/features/pacientes/usePacientes'
import { useCampanas, useMensajes, usePlanes } from '@/features/seguimiento/useSeguimiento'
import { useClinica, useMedicos, usePacientesIndice, useServicios } from '@/hooks/useCatalogos'
import { ETIQUETA_HALLAZGO, type Severidad } from '@/lib/auditoria'
import { ETIQUETA_CANAL, ETIQUETA_ESTADO, ETIQUETA_METODO } from '@/lib/estados'
import { fechaCorta, fechaHora, formatearMoneda } from '@/lib/formato'

const fmt = (d: Date) => format(d, 'yyyy-MM-dd')
const PRESETS = [
  { etiqueta: 'Este mes', desde: () => startOfMonth(new Date()) },
  { etiqueta: '3 meses', desde: () => subMonths(new Date(), 3) },
  { etiqueta: '6 meses', desde: () => subMonths(new Date(), 6) },
]

const VARIANTE_SEVERIDAD: Record<Severidad, 'no_asistio' | 'pendiente' | 'neutral'> = {
  alta: 'no_asistio',
  media: 'pendiente',
  baja: 'neutral',
}

function rangoDe(desde: string, hasta: string) {
  return {
    desde: parseISO(desde).toISOString(),
    hasta: addDays(parseISO(hasta), 1).toISOString(),
  }
}

function Tabla({
  columnas,
  filas,
  vacio,
  minAncho = 760,
}: {
  columnas: string[]
  filas: string[][]
  vacio: string
  minAncho?: number
}) {
  if (filas.length === 0) return <Vacio icono={Receipt} titulo={vacio} />
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" style={{ minWidth: minAncho }}>
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            {columnas.map((c) => (
              <th key={c} scope="col" className="pb-3 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {filas.map((fila, i) => (
            <tr key={i}>
              {fila.map((valor, j) => (
                <td
                  key={j}
                  className={
                    j === 0
                      ? 'py-3 pr-4 font-semibold text-navy'
                      : j === fila.length - 1
                        ? 'py-3 text-right font-semibold text-navy'
                        : 'py-3 pr-4 text-muted-foreground'
                  }
                >
                  {valor}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ResumenTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(() => rangoDe(desde, hasta), [desde, hasta])
  const { citas, consultas, pagos, hallazgos, cargando, error, reintentar } = useDatosAuditoria(
    rango.desde,
    rango.hasta,
  )
  const { data: pacientes } = usePacientesIndice()

  if (cargando) return <Cargando filas={6} />
  if (error) return <ErrorCarga error={error} reintentar={reintentar} />

  const pacientesAtendidos = new Set(citas.map((c) => c.pacienteId)).size
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icono={CalendarCheck} valor={String(citas.length)} etiqueta="Citas del periodo" />
        <StatCard
          icono={ShieldCheck}
          valor={String(citas.filter((c) => c.llegadaEn).length)}
          etiqueta="Llegadas registradas"
        />
        <StatCard
          icono={ShieldCheck}
          valor={String(citas.filter((c) => c.paseValidadoEn).length)}
          etiqueta="Pases validados"
        />
        <StatCard
          icono={Stethoscope}
          valor={String(consultas.length)}
          etiqueta="Consultas cerradas"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icono={Receipt} valor={String(pagos.length)} etiqueta="Cobros registrados" />
        <StatCard
          icono={AlertTriangle}
          valor={String(hallazgos.length)}
          etiqueta="Hallazgos de auditoría"
          tono={hallazgos.length ? 'malo' : 'bueno'}
        />
        <StatCard
          icono={ClipboardList}
          valor={String(pacientesAtendidos)}
          etiqueta="Pacientes con actividad"
          detalle={pacientes ? `${pacientes.length} en el padrón` : undefined}
        />
        <StatCard
          icono={CircleDollarSign}
          valor={formatearMoneda(pagos.reduce((acc, p) => acc + p.monto, 0))}
          etiqueta="Monto cobrado"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Qué puedes auditar</CardTitle>
          <CardDescription>
            Cada cita conserva llegada, pase, validación, cobros y consultas. La bitácora registra
            quién hizo cada cambio.
          </CardDescription>
        </CardHeader>
        <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          <li>Quién registró la llegada y quién validó el pase.</li>
          <li>
            Qué citas tienen pago, cuáles quedaron por cobrar y qué arqueos tienen diferencias.
          </li>
          <li>Qué consultas se cerraron y con qué diagnósticos.</li>
          <li>Qué usuarios crearon o modificaron información sensible.</li>
        </ul>
      </Card>
    </div>
  )
}

function HallazgosTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(() => rangoDe(desde, hasta), [desde, hasta])
  const { data: clinica } = useClinica()
  const { hallazgos, cargando, error, reintentar } = useDatosAuditoria(rango.desde, rango.hasta)

  const exportar = async () => {
    if (!clinica) return
    const { crearAuditoriaPdf, descargar } = await import('@/lib/pdf')
    descargar(
      crearAuditoriaPdf(clinica, hallazgos, desde, hasta),
      `auditoria-${desde}-a-${hasta}.pdf`,
    )
    toast.exito('Auditoría exportada', `${hallazgos.length} hallazgos en el PDF.`)
  }

  if (cargando) return <Cargando filas={6} />
  if (error) return <ErrorCarga error={error} reintentar={reintentar} />

  const altas = hallazgos.filter((h) => h.severidad === 'alta').length
  const medias = hallazgos.filter((h) => h.severidad === 'media').length

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icono={ShieldCheck} valor={String(hallazgos.length)} etiqueta="Hallazgos" />
        <StatCard
          icono={AlertTriangle}
          valor={String(altas)}
          etiqueta="Prioridad alta"
          tono={altas > 0 ? 'malo' : 'bueno'}
        />
        <StatCard
          icono={AlertTriangle}
          valor={String(medias)}
          etiqueta="Prioridad media"
          tono={medias > 0 ? 'neutro' : 'bueno'}
        />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Hallazgos</CardTitle>
            <CardDescription>
              Citas sin pase, llegadas sin consulta, cuentas sin pago y diferencias de caja.
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={exportar}
            disabled={hallazgos.length === 0}
          >
            <FileDown />
            PDF
          </Button>
        </CardHeader>
        {hallazgos.length === 0 ? (
          <Vacio
            icono={ShieldCheck}
            titulo="Sin hallazgos"
            descripcion="La operación está al día."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th scope="col" className="pb-3 font-medium">
                    Severidad
                  </th>
                  <th scope="col" className="pb-3 font-medium">
                    Hallazgo
                  </th>
                  <th scope="col" className="pb-3 font-medium">
                    Fecha
                  </th>
                  <th scope="col" className="pb-3 font-medium">
                    Detalle
                  </th>
                  <th scope="col" className="pb-3 text-right font-medium">
                    Monto
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {hallazgos.map((h, i) => (
                  <tr key={`${h.tipo}-${i}`}>
                    <td className="py-3 pr-4">
                      <Badge variant={VARIANTE_SEVERIDAD[h.severidad]}>
                        {h.severidad.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-navy">
                      {ETIQUETA_HALLAZGO[h.tipo]}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{fechaHora(h.fecha)}</td>
                    <td className="max-w-80 py-3 pr-4 text-muted-foreground">{h.detalle}</td>
                    <td className="py-3 text-right font-semibold text-navy">
                      {h.monto ? formatearMoneda(h.monto) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="text-xs text-muted-foreground">
        El control de pase aplica desde {clinica ? fechaCorta(clinica.controlLlegadaDesde) : 'hoy'}.
      </p>
    </div>
  )
}

function CitasTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(() => rangoDe(desde, hasta), [desde, hasta])
  const { citas, cargando, error, reintentar } = useDatosAuditoria(rango.desde, rango.hasta)
  const { porId: pacientes } = usePacientesIndice()
  const { porId: medicos } = useMedicos()

  if (cargando) return <Cargando filas={6} />
  if (error) return <ErrorCarga error={error} reintentar={reintentar} />

  return (
    <Card>
      <CardHeader>
        <CardTitle>Citas, llegadas y pases</CardTitle>
        <CardDescription>
          Trazabilidad de cada cita: llegada, pase, validación y usuario que la registró.
        </CardDescription>
      </CardHeader>
      <Tabla
        minAncho={980}
        columnas={[
          'Fecha',
          'Paciente',
          'Médico',
          'Estado',
          'Llegada',
          'Pase',
          'Validado',
          'Registró',
        ]}
        filas={citas.map((c) => {
          const p = pacientes.get(c.pacienteId)
          return [
            fechaHora(c.inicio),
            p ? `${p.nombre} ${p.apellidos}` : c.pacienteId,
            medicos.get(c.medicoId)?.nombre ?? c.medicoId,
            `${ETIQUETA_ESTADO[c.estado]}${c.archivada ? ' · Archivada' : ''}`,
            c.llegadaEn ? fechaHora(c.llegadaEn) : '—',
            c.pase ?? '—',
            c.paseValidadoEn ? `Sí · ${c.paseValidadoPor ?? ''}` : 'No',
            c.registradaPor ?? '—',
          ]
        })}
        vacio="Sin citas en el periodo"
      />
    </Card>
  )
}

function CobrosTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(() => rangoDe(desde, hasta), [desde, hasta])
  const { pagos, cargando, error, reintentar } = useDatosAuditoria(rango.desde, rango.hasta)
  const { porId: pacientes } = usePacientesIndice()
  const { porId: medicos } = useMedicos()
  const { porId: servicios } = useServicios()

  if (cargando) return <Cargando filas={6} />
  if (error) return <ErrorCarga error={error} reintentar={reintentar} />

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cobros del periodo</CardTitle>
        <CardDescription>Quién cobró, cuánto, por qué concepto y con qué método.</CardDescription>
      </CardHeader>
      <Tabla
        minAncho={980}
        columnas={[
          'Folio',
          'Fecha',
          'Paciente',
          'Servicio',
          'Médico',
          'Método',
          'Total',
          'Registró',
        ]}
        filas={pagos.map((p) => {
          const paciente = pacientes.get(p.pacienteId)
          return [
            p.folio,
            fechaHora(p.fecha),
            paciente ? `${paciente.nombre} ${paciente.apellidos}` : p.pacienteId,
            servicios.get(p.servicioId)?.nombre ?? p.servicioId,
            medicos.get(p.medicoId)?.nombre ?? p.medicoId,
            ETIQUETA_METODO[p.metodo],
            formatearMoneda(p.monto),
            p.registradoPor ?? '—',
          ]
        })}
        vacio="Sin cobros en el periodo"
      />
    </Card>
  )
}

function ConsultasTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(() => rangoDe(desde, hasta), [desde, hasta])
  const { consultas, cargando, error, reintentar } = useDatosAuditoria(rango.desde, rango.hasta)
  const { porId: pacientes } = usePacientesIndice()
  const { porId: medicos } = useMedicos()

  if (cargando) return <Cargando filas={6} />
  if (error) return <ErrorCarga error={error} reintentar={reintentar} />

  return (
    <Card>
      <CardHeader>
        <CardTitle>Consultas cerradas</CardTitle>
        <CardDescription>Diagnósticos y recetas registradas por el médico.</CardDescription>
      </CardHeader>
      <Tabla
        minAncho={900}
        columnas={['Fecha', 'Paciente', 'Médico', 'Diagnósticos', 'Receta']}
        filas={consultas.map((c) => {
          const p = pacientes.get(c.pacienteId)
          return [
            fechaHora(c.fecha),
            p ? `${p.nombre} ${p.apellidos}` : c.pacienteId,
            medicos.get(c.medicoId)?.nombre ?? c.medicoId,
            c.diagnosticos.map((d) => d.codigo).join(', ') || 'Sin diagnóstico',
            c.receta ? 'Sí' : 'No',
          ]
        })}
        vacio="Sin consultas en el periodo"
      />
    </Card>
  )
}

const TIPO_MENSAJE: Record<string, string> = {
  recordatorio_cita: 'Recordatorio de cita',
  seguimiento: 'Seguimiento',
  campana: 'Campaña',
}

function ComunicacionTab() {
  const mensajes = useMensajes()
  const campanas = useCampanas()
  const { porId: pacientes } = usePacientesIndice()

  if (mensajes.isPending || campanas.isPending) return <Cargando filas={6} />
  if (mensajes.isError || campanas.isError) {
    return (
      <ErrorCarga
        error={mensajes.error ?? campanas.error}
        reintentar={() => {
          void mensajes.refetch()
          void campanas.refetch()
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Mensajes enviados</CardTitle>
          <CardDescription>
            Recordatorios y mensajes de seguimiento con canal, destinatario y usuario.
          </CardDescription>
        </CardHeader>
        <Tabla
          minAncho={980}
          columnas={['Fecha', 'Paciente', 'Canal', 'Tipo', 'Enviado por', 'Mensaje']}
          filas={mensajes.data.map((m) => {
            const paciente = pacientes.get(m.pacienteId)
            return [
              fechaHora(m.enviadoEn),
              paciente ? `${paciente.nombre} ${paciente.apellidos}` : m.pacienteId,
              ETIQUETA_CANAL[m.canal],
              TIPO_MENSAJE[m.tipo] ?? m.tipo,
              m.enviadoPor,
              m.texto.slice(0, 80),
            ]
          })}
          vacio="Sin mensajes enviados"
        />
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Campañas</CardTitle>
          <CardDescription>Mensajes masivos, segmento, canal y destinatarios.</CardDescription>
        </CardHeader>
        <Tabla
          minAncho={860}
          columnas={['Nombre', 'Segmento', 'Canal', 'Destinatarios', 'Enviada']}
          filas={campanas.data.map((c) => [
            c.nombre,
            c.segmento,
            ETIQUETA_CANAL[c.canal],
            String(c.destinatarios),
            fechaHora(c.enviadaEn),
          ])}
          vacio="Sin campañas enviadas"
        />
      </Card>
    </div>
  )
}

function BitacoraTab({ desde, hasta }: { desde: string; hasta: string }) {
  const bitacora = useBitacoraGlobal()
  const { porId: pacientes } = usePacientesIndice()
  const rango = useMemo(() => rangoDe(desde, hasta), [desde, hasta])

  if (bitacora.isPending) return <Cargando filas={6} />
  if (bitacora.isError)
    return <ErrorCarga error={bitacora.error} reintentar={() => bitacora.refetch()} />

  const entradas = bitacora.data
    .filter((b) => b.fecha >= rango.desde && b.fecha < rango.hasta)
    .slice(0, 300)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bitácora de cambios</CardTitle>
        <CardDescription>
          Quién y cuándo registró llegadas, cobros, consultas, altas o cambios de expediente.
        </CardDescription>
      </CardHeader>
      <Tabla
        minAncho={860}
        columnas={['Fecha', 'Paciente', 'Usuario', 'Acción']}
        filas={entradas.map((b) => {
          const p = pacientes.get(b.pacienteId)
          return [
            fechaHora(b.fecha),
            p ? `${p.nombre} ${p.apellidos}` : b.pacienteId || '—',
            b.usuario,
            b.accion,
          ]
        })}
        vacio="Sin movimientos en el periodo"
      />
    </Card>
  )
}

function PlanesTab() {
  const planes = usePlanes()
  const { porId: pacientes } = usePacientesIndice()
  const { porId: medicos } = useMedicos()

  if (planes.isPending) return <Cargando filas={6} />
  if (planes.isError) return <ErrorCarga error={planes.error} reintentar={() => planes.refetch()} />

  return (
    <Card>
      <CardHeader>
        <CardTitle>Planes de seguimiento</CardTitle>
        <CardDescription>
          Pacientes con control clínico programado, motivo y estado del plan.
        </CardDescription>
      </CardHeader>
      <Tabla
        minAncho={900}
        columnas={['Paciente', 'Médico', 'Motivo', 'Próximo control', 'Estado', 'Creado']}
        filas={planes.data.map((p) => {
          const paciente = pacientes.get(p.pacienteId)
          return [
            paciente ? `${paciente.nombre} ${paciente.apellidos}` : p.pacienteId,
            medicos.get(p.medicoId)?.nombre ?? p.medicoId,
            p.motivo,
            fechaCorta(p.proximaFecha),
            p.estado === 'cerrado' ? 'Cerrado' : 'Activo',
            fechaCorta(p.creadoEn),
          ]
        })}
        vacio="Sin planes de seguimiento"
      />
    </Card>
  )
}

function CuentasTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(() => rangoDe(desde, hasta), [desde, hasta])
  const { datos, cargando, error, reintentar } = useDatosFacturacion(rango.desde, rango.hasta)

  if (cargando) return <Cargando filas={6} />
  if (error) return <ErrorCarga error={error} reintentar={reintentar} />

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icono={CircleDollarSign}
          valor={formatearMoneda(datos.resumen.total)}
          etiqueta="Total cobrado"
        />
        <StatCard icono={Receipt} valor={String(datos.resumen.numeroPagos)} etiqueta="Pagos" />
        <StatCard
          icono={AlertTriangle}
          valor={formatearMoneda(datos.resumen.porCobrarTotal)}
          etiqueta="Cuentas por cobrar"
          detalle={`${datos.resumen.porCobrarNumero} ${
            datos.resumen.porCobrarNumero === 1 ? 'cita pendiente' : 'citas pendientes'
          }`}
          tono={datos.resumen.porCobrarNumero > 0 ? 'malo' : 'bueno'}
        />
        <StatCard
          icono={Wallet}
          valor={formatearMoneda(datos.resumen.porMetodo.efectivo)}
          etiqueta="Efectivo del periodo"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pagos del periodo</CardTitle>
          <CardDescription>Relación lista para conciliar con el contador.</CardDescription>
        </CardHeader>
        <Tabla
          columnas={['Folio', 'Fecha', 'Paciente', 'Servicio', 'Médico', 'Método', 'Total']}
          filas={datos.pagos.map((p) => [
            p.Folio,
            p.Fecha,
            p.Paciente,
            p.Servicio,
            p.Médico,
            p.Método,
            p.Total,
          ])}
          vacio="Sin pagos en el periodo"
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cuentas por cobrar</CardTitle>
            <CardDescription>Citas atendidas o con llegada sin pago registrado.</CardDescription>
          </CardHeader>
          <Tabla
            columnas={['Cita', 'Fecha', 'Paciente', 'Servicio', 'Total', 'Días']}
            filas={datos.porCobrar.map((p) => [
              p.Cita,
              p.Fecha,
              p.Paciente,
              p.Servicio,
              p.Total,
              p.Días,
            ])}
            vacio="Todo cobrado"
          />
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ingresos por médico</CardTitle>
            <CardDescription>Distribución del periodo.</CardDescription>
          </CardHeader>
          <Tabla
            columnas={['Médico', 'Ingresos']}
            filas={datos.resumen.porMedico.map((m) => [m.nombre, formatearMoneda(m.total)])}
            vacio="Sin ingresos"
          />
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cuentas por paciente</CardTitle>
          <CardDescription>Cargos, pagos y saldo del periodo.</CardDescription>
        </CardHeader>
        <Tabla
          columnas={['Paciente', 'RFC', 'Cargos', 'Pagado', 'Saldo']}
          filas={datos.cuentas.map((c) => [c.Paciente, c.RFC, c.Cargos, c.Pagado, c.Saldo])}
          vacio="Sin movimientos"
        />
      </Card>
    </div>
  )
}

function ArqueosTab({ desde, hasta }: { desde: string; hasta: string }) {
  const arqueos = useArqueos()
  if (arqueos.isPending) return <Cargando filas={5} />
  if (arqueos.isError)
    return <ErrorCarga error={arqueos.error} reintentar={() => arqueos.refetch()} />

  const rango = rangoDe(desde, hasta)
  const datos = (arqueos.data ?? []).filter((a) => {
    const fecha = new Date(`${a.fecha}T12:00:00`).toISOString()
    return fecha >= rango.desde && fecha < rango.hasta
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cierres de caja</CardTitle>
        <CardDescription>
          Efectivo esperado contra el efectivo contado. Recepción captura el cierre; administración
          lo audita.
        </CardDescription>
      </CardHeader>
      <Tabla
        columnas={['Fecha', 'Esperado', 'Contado', 'Diferencia', 'Usuario']}
        filas={datos.map((a) => [
          fechaCorta(`${a.fecha}T12:00:00`),
          formatearMoneda(a.esperado),
          formatearMoneda(a.contado),
          formatearMoneda(a.diferencia),
          a.usuario,
        ])}
        vacio="Sin cierres de caja"
      />
    </Card>
  )
}

export function Auditoria() {
  const [desde, setDesde] = useState(() => fmt(startOfMonth(new Date())))
  const [hasta, setHasta] = useState(() => fmt(new Date()))
  const [exportarAbierto, setExportarAbierto] = useState(false)

  return (
    <>
      <PageHeader
        titulo="Auditoría"
        descripcion="Panel de control: citas, pases, cobros, consultas, bitácora y cuentas."
        acciones={
          <Button onClick={() => setExportarAbierto(true)}>
            <FileDown />
            Exportar reporte
          </Button>
        }
      />

      <Card className="mb-6 flex-col gap-4 p-5 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="a-desde">Desde</Label>
          <Input
            id="a-desde"
            type="date"
            value={desde}
            max={hasta}
            onChange={(e) => e.target.value && setDesde(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="a-hasta">Hasta</Label>
          <Input
            id="a-hasta"
            type="date"
            value={hasta}
            min={desde}
            onChange={(e) => e.target.value && setHasta(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const activo = desde === fmt(p.desde()) && hasta === fmt(new Date())
            return (
              <Button
                key={p.etiqueta}
                size="sm"
                variant={activo ? 'default' : 'secondary'}
                aria-pressed={activo}
                onClick={() => {
                  setDesde(fmt(p.desde()))
                  setHasta(fmt(new Date()))
                }}
              >
                {p.etiqueta}
              </Button>
            )
          })}
        </div>
      </Card>

      <Tabs defaultValue="resumen">
        <TabsList>
          <TabsTrigger value="resumen">
            <ClipboardList />
            Resumen
          </TabsTrigger>
          <TabsTrigger value="hallazgos">
            <AlertTriangle />
            Hallazgos
          </TabsTrigger>
          <TabsTrigger value="citas">
            <CalendarCheck />
            Citas y pases
          </TabsTrigger>
          <TabsTrigger value="cobros">
            <Receipt />
            Cobros
          </TabsTrigger>
          <TabsTrigger value="arqueos">
            <Wallet />
            Arqueos
          </TabsTrigger>
          <TabsTrigger value="consultas">
            <Stethoscope />
            Consultas
          </TabsTrigger>
          <TabsTrigger value="planes">
            <HeartPulse />
            Planes
          </TabsTrigger>
          <TabsTrigger value="comunicacion">
            <MessageCircle />
            Comunicación
          </TabsTrigger>
          <TabsTrigger value="bitacora">
            <History />
            Bitácora
          </TabsTrigger>
          <TabsTrigger value="cuentas">
            <CircleDollarSign />
            Cuentas
          </TabsTrigger>
        </TabsList>
        <TabsContent value="resumen">
          <ResumenTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="hallazgos">
          <HallazgosTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="citas">
          <CitasTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="cobros">
          <CobrosTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="arqueos">
          <ArqueosTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="consultas">
          <ConsultasTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="planes">
          <PlanesTab />
        </TabsContent>
        <TabsContent value="comunicacion">
          <ComunicacionTab />
        </TabsContent>
        <TabsContent value="bitacora">
          <BitacoraTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="cuentas">
          <CuentasTab desde={desde} hasta={hasta} />
        </TabsContent>
      </Tabs>

      <ExportarCuentasDialogo
        key={`${desde}-${hasta}`}
        abierto={exportarAbierto}
        alCerrar={() => setExportarAbierto(false)}
        desdeInicial={desde}
        hastaInicial={hasta}
      />
    </>
  )
}
