import { useState } from 'react'
import { AlertTriangle, Archive, RotateCcw } from 'lucide-react'

import { Cargando, ErrorCarga } from '@/components/layout/Estados'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { useArchivarCitas, useResumenArchivo } from '@/features/agenda/useCitas'
import { useRestablecerDatos } from '@/features/configuracion/useRestablecerDatos'
import { formatearNumero } from '@/lib/formato'

export function Avanzado() {
  const resumen = useResumenArchivo()
  const archivar = useArchivarCitas()
  const restablecer = useRestablecerDatos()
  const [accion, setAccion] = useState<{ anio: number; archivar: boolean } | null>(null)
  const [resetAbierto, setResetAbierto] = useState(false)
  const anioActual = new Date().getFullYear()

  if (resumen.isPending) return <Cargando filas={4} />
  if (resumen.isError)
    return <ErrorCarga error={resumen.error} reintentar={() => resumen.refetch()} />

  const ejecutar = () => {
    if (!accion) return
    archivar.mutate(accion, {
      onSuccess: (n) => {
        toast.exito(
          accion.archivar ? 'Citas archivadas' : 'Citas restauradas',
          `${formatearNumero(n)} citas de ${accion.anio} y anteriores.`,
        )
        setAccion(null)
      },
      onError: (e) => toast.error('No se pudo actualizar el archivo', e.message),
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Archivo de citas</CardTitle>
          <CardDescription>
            Conserva el historial completo. Las citas archivadas no aparecen en la agenda ni en la
            operación diaria, pero siguen disponibles en reportes y expedientes.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="pb-3 font-medium">
                  Año
                </th>
                <th scope="col" className="pb-3 font-medium">
                  Total
                </th>
                <th scope="col" className="pb-3 font-medium">
                  Archivadas
                </th>
                <th scope="col" className="pb-3 text-right font-medium">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {resumen.data.map((r) => {
                const activas = r.total - r.archivadas
                const esActual = r.anio === anioActual
                return (
                  <tr key={r.anio}>
                    <td className="py-3 pr-4 font-semibold text-navy">{r.anio}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{r.total}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={r.archivadas > 0 ? 'neutral' : 'default'}>
                        {r.archivadas}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {!esActual && activas > 0 && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setAccion({ anio: r.anio, archivar: true })}
                          >
                            <Archive />
                            Archivar
                          </Button>
                        )}
                        {r.archivadas > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setAccion({ anio: r.anio, archivar: false })}
                          >
                            <RotateCcw />
                            Restaurar
                          </Button>
                        )}
                        {esActual && (
                          <span className="text-xs text-muted-foreground">Año en curso</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          El año en curso no se puede archivar desde aquí para no afectar la operación diaria.
        </p>
      </Card>

      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="text-red-700">Restablecer datos</CardTitle>
          <CardDescription>
            Borra los cambios realizados en este dispositivo y vuelve a la información inicial de la
            clínica. Esta acción no se puede deshacer.
          </CardDescription>
        </CardHeader>
        <Button
          variant="secondary"
          className="w-fit text-red-700"
          onClick={() => setResetAbierto(true)}
        >
          <AlertTriangle />
          Restablecer datos
        </Button>
      </Card>

      <Dialog open={!!accion} onOpenChange={(v) => !v && setAccion(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {accion?.archivar ? 'Archivar citas' : 'Restaurar citas'} de {accion?.anio}
            </DialogTitle>
            <DialogDescription>
              {accion?.archivar
                ? 'Las citas de ese año y anteriores dejarán de aparecer en la agenda. No se eliminan.'
                : 'Las citas archivadas volverán a la operación diaria.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancelar</Button>
            </DialogClose>
            <Button onClick={ejecutar} disabled={archivar.isPending}>
              {archivar.isPending ? 'Guardando…' : 'Confirmar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetAbierto} onOpenChange={setResetAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Restablecer los datos?</DialogTitle>
            <DialogDescription>
              Se perderán las citas, cobros, notas y cambios guardados en este navegador. La
              información inicial de la clínica se generará de nuevo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancelar</Button>
            </DialogClose>
            <Button
              className="bg-red-600 hover:bg-red-700"
              disabled={restablecer.isPending}
              onClick={() =>
                restablecer.mutate(undefined, {
                  onSettled: () => setResetAbierto(false),
                })
              }
            >
              {restablecer.isPending ? 'Restableciendo…' : 'Sí, restablecer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
