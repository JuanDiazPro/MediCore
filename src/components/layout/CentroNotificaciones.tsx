import { useState } from 'react'
import { Bell, BellRing, CalendarDays, Receipt } from 'lucide-react'
import { Link } from 'react-router'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useNotificaciones } from '@/features/notificaciones/useNotificaciones'
import { cn } from '@/lib/utils'

const FILAS = [
  {
    clave: 'citasHoy' as const,
    titulo: 'Citas de hoy',
    detalle: 'Agenda del día',
    ruta: '/agenda',
    icono: CalendarDays,
  },
  {
    clave: 'porCobrar' as const,
    titulo: 'Cuentas por cobrar',
    detalle: 'Citas atendidas sin pago',
    ruta: '/caja',
    icono: Receipt,
  },
  {
    clave: 'recordatorios' as const,
    titulo: 'Recordatorios de mañana',
    detalle: 'Pacientes por confirmar',
    ruta: '/seguimiento',
    icono: BellRing,
  },
]

export function CentroNotificaciones() {
  const [abierto, setAbierto] = useState(false)
  const resumen = useNotificaciones()

  return (
    <>
      <button
        type="button"
        aria-label={`Notificaciones${resumen.total ? `: ${resumen.total} pendientes` : ''}`}
        onClick={() => setAbierto(true)}
        className="relative grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-navy focus-visible:ring-4 focus-visible:ring-ring/30 focus-visible:outline-none"
      >
        <Bell className="size-5" strokeWidth={1.75} />
        {resumen.total > 0 && (
          <span className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] leading-4 font-bold text-white">
            {resumen.total > 9 ? '9+' : resumen.total}
          </span>
        )}
      </button>

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Notificaciones</DialogTitle>
            <DialogDescription>
              Resumen operativo de la clínica. Se actualiza con la agenda y la caja.
            </DialogDescription>
          </DialogHeader>
          <div className="divide-y divide-border">
            {FILAS.map(({ clave, titulo, detalle, ruta, icono: Icono }) => (
              <Link
                key={clave}
                to={ruta}
                onClick={() => setAbierto(false)}
                className="flex items-center gap-3 py-3 transition-colors hover:text-brand-hover"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-hover">
                  <Icono aria-hidden className="size-5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-navy">{titulo}</span>
                  <span className="block text-sm text-muted-foreground">{detalle}</span>
                </span>
                <span
                  className={cn(
                    'text-lg font-bold',
                    resumen[clave] > 0 ? 'text-navy' : 'text-muted-foreground',
                  )}
                >
                  {resumen.cargando ? '…' : resumen[clave]}
                </span>
              </Link>
            ))}
          </div>
          {!resumen.cargando && resumen.total === 0 && (
            <p className="rounded-xl bg-success-soft px-4 py-3 text-sm text-green-700">
              Todo al día. No hay pendientes operativos.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
