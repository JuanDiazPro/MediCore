import { useMutation, useQueryClient } from '@tanstack/react-query'

import { toast } from '@/components/ui/toast'
import { clinicaService } from '@/services'

export function useRestablecerDatos() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => clinicaService.restablecerDatos(),
    onSuccess: async () => {
      await qc.resetQueries()
      toast.exito('Datos restablecidos', 'Se restauró la información inicial de la clínica.')
    },
    onError: () => toast.error('No se pudieron restablecer los datos'),
  })
}
