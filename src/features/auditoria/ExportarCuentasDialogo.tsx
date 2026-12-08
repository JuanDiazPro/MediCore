import { useMemo, useState } from 'react'
import { addDays, format, parseISO, startOfMonth, subMonths } from 'date-fns'
import { FileDown, FileSpreadsheet, FileText } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useDatosFacturacion } from '@/features/auditoria/useFacturacion'
import { useClinica } from '@/hooks/useCatalogos'
import { formatearMoneda } from '@/lib/formato'

const fmt = (d: Date) => format(d, 'yyyy-MM-dd')

const PRESETS: { etiqueta: string; desde: () => Date; hasta?: () => Date }[] = [
  { etiqueta: 'Este mes', desde: () => startOfMonth(new Date()) },
  {
    etiqueta: 'Mes pasado',
    desde: () => startOfMonth(subMonths(new Date(), 1)),
    hasta: () => startOfMonth(new Date()),
  },
  { etiqueta: 'Últimos 3 meses', desde: () => subMonths(new Date(), 3) },
]

export function ExportarCuentasDialogo({
  abierto,
  alCerrar,
  desdeInicial,
  hastaInicial,
}: {
  abierto: boolean
  alCerrar: () => void
  desdeInicial?: string
  hastaInicial?: string
}) {
  const hoy = new Date()
  const [desde, setDesde] = useState(() => desdeInicial ?? fmt(startOfMonth(hoy)))
  const [hasta, setHasta] = useState(() => hastaInicial ?? fmt(hoy))
  const [exportando, setExportando] = useState<'pdf' | 'excel' | null>(null)
  const { data: clinica } = useClinica()
  const rango = useMemo(
    () => ({
      desde: parseISO(desde).toISOString(),
      hasta: addDays(parseISO(hasta), 1).toISOString(),
    }),
    [desde, hasta],
  )
  const { datos, cargando } = useDatosFacturacion(rango.desde, rango.hasta)

  const exportar = async (tipo: 'pdf' | 'excel') => {
    if (!clinica) return
    setExportando(tipo)
    try {
      if (tipo === 'pdf') {
        const { crearCuentasPdf, descargar } = await import('@/lib/pdf')
        descargar(
          crearCuentasPdf(clinica, datos, desde, hasta),
          `auditoria-${desde}-a-${hasta}.pdf`,
        )
      } else {
        const { descargarCuentasExcel } = await import('@/lib/excel')
        await descargarCuentasExcel(datos, clinica, desde, hasta)
      }
      toast.exito(
        tipo === 'pdf' ? 'PDF generado' : 'Excel generado',
        `${datos.resumen.numeroPagos} pagos y ${datos.resumen.porCobrarNumero} ${
          datos.resumen.porCobrarNumero === 1 ? 'cuenta por cobrar' : 'cuentas por cobrar'
        }.`,
      )
      alCerrar()
    } catch (e) {
      toast.error('No se pudo generar el documento', e instanceof Error ? e.message : undefined)
    } finally {
      setExportando(null)
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Exportar reporte de auditoría</DialogTitle>
          <DialogDescription>
            Incluye pagos, cuentas por cobrar y resumen por médico y servicio del periodo.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ex-desde">Desde</Label>
            <Input
              id="ex-desde"
              type="date"
              value={desde}
              max={hasta}
              onChange={(e) => e.target.value && setDesde(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ex-hasta">Hasta</Label>
            <Input
              id="ex-hasta"
              type="date"
              value={hasta}
              min={desde}
              onChange={(e) => e.target.value && setHasta(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button
              key={p.etiqueta}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setDesde(fmt(p.desde()))
                setHasta(fmt(p.hasta?.() ?? new Date()))
              }}
            >
              {p.etiqueta}
            </Button>
          ))}
        </div>

        <div className="grid gap-3 rounded-2xl bg-muted p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Total cobrado</p>
            <p className="text-lg font-bold text-navy">
              {cargando ? '…' : formatearMoneda(datos.resumen.total)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Pagos</p>
            <p className="text-lg font-bold text-navy">
              {cargando ? '…' : datos.resumen.numeroPagos}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Por cobrar</p>
            <p className="text-lg font-bold text-navy">
              {cargando ? '…' : formatearMoneda(datos.resumen.porCobrarTotal)}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            type="button"
            size="lg"
            className="h-16 flex-col gap-1"
            disabled={cargando || !!exportando || !clinica}
            onClick={() => exportar('pdf')}
          >
            <FileText className="size-5" />
            <span>{exportando === 'pdf' ? 'Generando…' : 'Descargar PDF'}</span>
            <span className="text-xs font-normal opacity-80">Resumen y detalle</span>
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            className="h-16 flex-col gap-1"
            disabled={cargando || !!exportando || !clinica}
            onClick={() => exportar('excel')}
          >
            <FileSpreadsheet className="size-5" />
            <span>{exportando === 'excel' ? 'Generando…' : 'Descargar Excel'}</span>
            <span className="text-xs font-normal opacity-80">4 hojas de trabajo</span>
          </Button>
        </div>

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <FileDown aria-hidden className="size-4" />
          El PDF incluye el desglose de IVA; el Excel está listo para el contador.
        </p>
      </DialogContent>
    </Dialog>
  )
}
