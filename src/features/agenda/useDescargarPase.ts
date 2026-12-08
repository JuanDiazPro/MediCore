import { toast } from '@/components/ui/toast'
import { useClinica, useMedicos, usePacientesIndice, useServicios } from '@/hooks/useCatalogos'
import type { Cita, Pago } from '@/types'

export function useDescargarPase() {
  const { data: clinica } = useClinica()
  const { porId: pacientes } = usePacientesIndice()
  const { porId: medicos } = useMedicos()
  const { porId: servicios } = useServicios()

  return async (cita: Cita, pago?: Pago) => {
    const paciente = pacientes.get(cita.pacienteId)
    const medico = medicos.get(cita.medicoId)
    if (!clinica || !paciente || !medico) return toast.error('Aún se cargan los datos')
    const { crearComprobantePasePdf, descargar } = await import('@/lib/pdf')
    descargar(
      crearComprobantePasePdf({
        clinica,
        cita,
        paciente,
        medico,
        servicio: servicios.get(cita.servicioId),
        pago,
      }),
      `pase-${cita.pase ?? cita.id}.pdf`,
    )
    toast.exito('Pase descargado', 'El paciente puede conservar este comprobante.')
  }
}
