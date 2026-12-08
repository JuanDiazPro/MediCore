import { useMemo } from 'react'
import { addDays, startOfDay, startOfMonth } from 'date-fns'

import { useCitas } from '@/features/agenda/useCitas'
import { useUsuario } from '@/features/auth/sesion'
import { usePagos } from '@/features/caja/usePagos'

export function useNotificaciones() {
  const usuario = useUsuario()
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
  const citasManana = useCitas({
    desde: manana.toISOString(),
    hasta: pasado.toISOString(),
    medicoId,
  })
  const citasMes = useCitas({
    desde: mes.toISOString(),
    hasta: manana.toISOString(),
    medicoId,
    estados: ['asistio'],
  })
  const pagosMes = usePagos({ desde: mes.toISOString(), hasta: manana.toISOString(), medicoId })

  return useMemo(() => {
    const cobradas = new Set((pagosMes.data ?? []).map((p) => p.citaId).filter(Boolean))
    const porCobrar = (citasMes.data ?? []).filter((c) => !cobradas.has(c.id))
    const recordatorios = (citasManana.data ?? []).filter(
      (c) => c.estado !== 'cancelada' && !c.recordatorioEnviado,
    )
    const citasDeHoy = (citasHoy.data ?? []).filter((c) => c.estado !== 'cancelada')
    return {
      citasHoy: citasDeHoy.length,
      porCobrar: porCobrar.length,
      recordatorios: recordatorios.length,
      total: porCobrar.length + recordatorios.length,
      cargando:
        citasHoy.isPending || citasManana.isPending || citasMes.isPending || pagosMes.isPending,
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
  ])
}
