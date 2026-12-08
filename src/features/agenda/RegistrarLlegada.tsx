import { useState } from 'react'
import { Camera, CheckCircle2, UserRound, X } from 'lucide-react'

import { Avatar } from '@/components/layout/Avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Campo, Select } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useRegistrarLlegada } from '@/features/agenda/useCitas'
import { useDescargarPase } from '@/features/agenda/useDescargarPase'
import { useRegistrarPago } from '@/features/caja/usePagos'
import { ETIQUETA_METODO } from '@/lib/estados'
import { formatearMoneda } from '@/lib/formato'
import { comprimirImagen } from '@/lib/imagen'
import type { Cita, MetodoPago, Paciente, Pago, Servicio } from '@/types'

export function RegistrarLlegada({
  cita,
  paciente,
  servicio,
  pagada,
  alCerrar,
}: {
  cita: Cita | null
  paciente?: Paciente
  servicio?: Servicio
  pagada: boolean
  alCerrar: () => void
}) {
  return (
    <Dialog open={!!cita} onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent className="max-w-xl">
        {cita && (
          <FormularioLlegada
            key={cita.id}
            cita={cita}
            paciente={paciente}
            servicio={servicio}
            pagada={pagada}
            alCerrar={alCerrar}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function FormularioLlegada({
  cita,
  paciente,
  servicio,
  pagada,
  alCerrar,
}: {
  cita: Cita
  paciente?: Paciente
  servicio?: Servicio
  pagada: boolean
  alCerrar: () => void
}) {
  const registrarLlegada = useRegistrarLlegada()
  const registrarPago = useRegistrarPago()
  const descargarPase = useDescargarPase()
  const [foto, setFoto] = useState<string | undefined>()
  const [cobrar, setCobrar] = useState(!pagada)
  const [metodo, setMetodo] = useState<MetodoPago>('efectivo')
  const [monto, setMonto] = useState(servicio ? String(servicio.precio) : '')
  const [error, setError] = useState<string | null>(null)

  const cargarFoto = async (file: File | undefined) => {
    if (!file) return
    try {
      setFoto(await comprimirImagen(file))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo procesar la foto.')
    }
  }

  const enviar = async () => {
    if (!paciente || !servicio) return
    setError(null)
    try {
      const actualizada = await registrarLlegada.mutateAsync({ id: cita.id, foto })
      let pago: Pago | undefined
      if (cobrar && !pagada) {
        const valor = Number(monto)
        if (!(valor > 0)) throw new Error('Escribe un monto válido.')
        try {
          pago = await registrarPago.mutateAsync({
            pacienteId: cita.pacienteId,
            servicioId: cita.servicioId,
            medicoId: cita.medicoId,
            citaId: cita.id,
            monto: valor,
            metodo,
          })
        } catch (e) {
          void descargarPase(actualizada)
          toast.error(
            'Llegada registrada, cobro pendiente',
            e instanceof Error ? e.message : 'Cobra desde Caja.',
          )
          alCerrar()
          return
        }
      }
      void descargarPase(actualizada, pago)
      toast.exito('Llegada registrada', `Pase de consulta: ${actualizada.pase}`)
      alCerrar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar la llegada.')
    }
  }

  const pendiente = registrarLlegada.isPending || registrarPago.isPending

  return (
    <>
      <DialogHeader>
        <DialogTitle>Registrar llegada</DialogTitle>
        <DialogDescription>
          Genera el pase de consulta y, si corresponde, registra el cobro.
        </DialogDescription>
      </DialogHeader>

      {paciente && servicio && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-2xl bg-muted p-4">
            <Avatar nombre={`${paciente.nombre} ${paciente.apellidos}`} className="bg-white" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-navy">
                {paciente.nombre} {paciente.apellidos}
              </p>
              <p className="text-sm text-muted-foreground">
                {servicio.nombre} · {formatearMoneda(servicio.precio)}
              </p>
            </div>
            <BadgePago pagada={pagada} />
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-dashed border-border p-4">
            {foto ? (
              <img
                src={foto}
                alt="Foto de llegada del paciente"
                className="size-24 rounded-2xl object-cover"
              />
            ) : (
              <span className="grid size-24 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <UserRound className="size-10" strokeWidth={1.5} />
              </span>
            )}
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-navy">Foto de verificación (opcional)</p>
              <p className="text-xs text-muted-foreground">
                Se guarda como miniatura en el expediente de esta visita.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild type="button" size="sm" variant="secondary">
                  <label className="cursor-pointer">
                    <Camera />
                    Tomar o subir foto
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={(e) => void cargarFoto(e.target.files?.[0])}
                    />
                  </label>
                </Button>
                {foto && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setFoto(undefined)}
                  >
                    <X />
                    Quitar
                  </Button>
                )}
              </div>
            </div>
          </div>

          {!pagada && (
            <div className="flex flex-col gap-3 rounded-2xl bg-brand-soft/40 p-4">
              <label className="flex items-center gap-2 font-semibold text-navy">
                <input
                  type="checkbox"
                  className="size-4 accent-[#14B8A6]"
                  checked={cobrar}
                  onChange={(e) => setCobrar(e.target.checked)}
                />
                Cobrar en este momento
              </label>
              {cobrar && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Campo etiqueta="Método" htmlFor="ll-metodo">
                    <Select
                      id="ll-metodo"
                      value={metodo}
                      onChange={(e) => setMetodo(e.target.value as MetodoPago)}
                    >
                      {(Object.keys(ETIQUETA_METODO) as MetodoPago[]).map((m) => (
                        <option key={m} value={m}>
                          {ETIQUETA_METODO[m]}
                        </option>
                      ))}
                    </Select>
                  </Campo>
                  <Campo etiqueta="Monto (MXN)" htmlFor="ll-monto">
                    <Input
                      id="ll-monto"
                      type="number"
                      step="0.01"
                      value={monto}
                      onChange={(e) => setMonto(e.target.value)}
                    />
                  </Campo>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Si no cobras ahora, la cuenta aparecerá en Caja y en la auditoría.
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      )}

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="secondary">
            Cancelar
          </Button>
        </DialogClose>
        <Button onClick={() => void enviar()} disabled={pendiente || !paciente}>
          <CheckCircle2 />
          {pendiente ? 'Registrando…' : 'Registrar llegada'}
        </Button>
      </DialogFooter>
    </>
  )
}

function BadgePago({ pagada }: { pagada: boolean }) {
  return (
    <span
      className={
        pagada
          ? 'rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-green-700'
          : 'rounded-full bg-warning-soft px-3 py-1 text-xs font-semibold text-amber-700'
      }
    >
      {pagada ? 'Pagado' : 'Por cobrar'}
    </span>
  )
}
