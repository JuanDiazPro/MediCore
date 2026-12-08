import { useMemo } from 'react'
import { addDays, startOfDay, startOfMonth } from 'date-fns'

import { useCitas } from '@/features/agenda/useCitas'
import { useUsuario } from '@/features/auth/sesion'
import { usePagos } from '@/features/caja/usePagos'

export function useNotificaciones() {
  const usuario = useUsuario()
  const esRecepcion = usuario.rol === 'recepcion'
  const medicoId = usuario.rol === 'medico' ? usuario.medicoId : undefined
  const hoy = startOfDay(new Date())
  const manana = addDays(hoy, 1)
  const pasado = addDays(hoy, 2)
  const mes = startOfMonth(hoy)

  const citasHoy = useCitas({
    desde: hoy.toISOString(),
    hasta: manana.toISOString(),
    medicoId,
  })
  const citasManana = useCitas(
    {
      desde: manana.toISOString(),
      hasta: pasado.toISOString(),
      medicoId,
    },
    esRecepcion,
  )
  const citasMes = useCitas(
    {
      desde: mes.toISOString(),
      hasta: manana.toISOString(),
      medicoId,
      estados: ['asistio'],
    },
    esRecepcion,
  )
  const pagosMes = usePagos(
    { desde: mes.toISOString(), hasta: manana.toISOString(), medicoId },
    esRecepcion,
  )

  return useMemo(() => {
    const citasDeHoy = (citasHoy.data ?? []).filter((c) => c.estado !== 'cancelada')
    const cobradas = new Set((pagosMes.data ?? []).map((p) => p.citaId).filter(Boolean))
    const porCobrar = (citasMes.data ?? []).filter((c) => !cobradas.has(c.id))
    const recordatorios = (citasManana.data ?? []).filter(
      (c) => c.estado !== 'cancelada' && !c.recordatorioEnviado,
    )
    const pasesPendientes = citasDeHoy.filter((c) => c.llegadaEn && !c.paseValidadoEn).length
    return {
      citasHoy: citasDeHoy.length,
      porCobrar: esRecepcion ? porCobrar.length : 0,
      recordatorios: esRecepcion ? recordatorios.length : 0,
      pasesPendientes,
      total: esRecepcion ? porCobrar.length + recordatorios.length : pasesPendientes,
      cargando:
        citasHoy.isPending ||
        (esRecepcion && (citasManana.isPending || citasMes.isPending || pagosMes.isPending)),
    }
  }, [
    citasHoy.data,
    citasHoy.isPending,
    citasManana.data,
    citasManana.isPending,
    citasMes.data,
    citasMes.isPending,
    pagosMes.data,
    pagosMes.isPending,
    esRecepcion,
  ])
}
