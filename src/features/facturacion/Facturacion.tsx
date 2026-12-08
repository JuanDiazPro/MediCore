import { useMemo, useState } from 'react'
import { addDays, format, parseISO, startOfMonth, subMonths } from 'date-fns'
import {
  AlertTriangle,
  ArrowRight,
  CircleDollarSign,
  FileDown,
  Receipt,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router'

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
import { ExportarCuentasDialogo } from '@/features/facturacion/ExportarCuentasDialogo'
import { useDatosAuditoria, useDatosFacturacion } from '@/features/facturacion/useFacturacion'
import { useArqueos } from '@/features/caja/usePagos'
import { useClinica } from '@/hooks/useCatalogos'
import { ETIQUETA_HALLAZGO, type Severidad } from '@/lib/auditoria'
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

function Tabla({
  columnas,
  filas,
  vacio,
}: {
  columnas: string[]
  filas: string[][]
  vacio: string
}) {
  if (filas.length === 0) return <Vacio icono={Receipt} titulo={vacio} />
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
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

function CuentasTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(
    () => ({
      desde: parseISO(desde).toISOString(),
      hasta: addDays(parseISO(hasta), 1).toISOString(),
    }),
    [desde, hasta],
  )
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

function AuditoriaTab({ desde, hasta }: { desde: string; hasta: string }) {
  const rango = useMemo(
    () => ({
      desde: parseISO(desde).toISOString(),
      hasta: addDays(parseISO(hasta), 1).toISOString(),
    }),
    [desde, hasta],
  )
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
        <StatCard
          icono={ShieldCheck}
          valor={String(hallazgos.length)}
          etiqueta="Hallazgos del periodo"
        />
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

function ArqueosTab() {
  const arqueos = useArqueos()
  if (arqueos.isPending) return <Cargando filas={5} />
  if (arqueos.isError)
    return <ErrorCarga error={arqueos.error} reintentar={() => arqueos.refetch()} />

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Cierres de caja</CardTitle>
            <CardDescription>Efectivo esperado contra el efectivo contado.</CardDescription>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link to="/caja">
              Ir a caja
              <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        <Tabla
          columnas={['Fecha', 'Esperado', 'Contado', 'Diferencia', 'Usuario']}
          filas={(arqueos.data ?? []).map((a) => [
            fechaCorta(`${a.fecha}T12:00:00`),
            formatearMoneda(a.esperado),
            formatearMoneda(a.contado),
            formatearMoneda(a.diferencia),
            a.usuario,
          ])}
          vacio="Sin cierres de caja"
        />
      </Card>
    </div>
  )
}

export function Facturacion() {
  const [desde, setDesde] = useState(() => fmt(startOfMonth(new Date())))
  const [hasta, setHasta] = useState(() => fmt(new Date()))
  const [exportarAbierto, setExportarAbierto] = useState(false)

  return (
    <>
      <PageHeader
        titulo="Facturación"
        descripcion="Cuentas para el contador, auditoría operativa y arqueo de caja."
        acciones={
          <Button onClick={() => setExportarAbierto(true)}>
            <FileDown />
            Exportar cuentas
          </Button>
        }
      />

      <Card className="mb-6 flex-col gap-4 p-5 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-desde">Desde</Label>
          <Input
            id="f-desde"
            type="date"
            value={desde}
            max={hasta}
            onChange={(e) => e.target.value && setDesde(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-hasta">Hasta</Label>
          <Input
            id="f-hasta"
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

      <Tabs defaultValue="cuentas">
        <TabsList>
          <TabsTrigger value="cuentas">
            <CircleDollarSign />
            Cuentas
          </TabsTrigger>
          <TabsTrigger value="auditoria">
            <ShieldCheck />
            Auditoría
          </TabsTrigger>
          <TabsTrigger value="arqueos">
            <Wallet />
            Arqueos
          </TabsTrigger>
        </TabsList>
        <TabsContent value="cuentas">
          <CuentasTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="auditoria">
          <AuditoriaTab desde={desde} hasta={hasta} />
        </TabsContent>
        <TabsContent value="arqueos">
          <ArqueosTab />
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
