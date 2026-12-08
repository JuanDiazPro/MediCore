import { useMemo } from 'react'

import { useCitas } from '@/features/agenda/useCitas'
import { useArqueos, usePagos } from '@/features/caja/usePagos'
import { useConsultasTodas } from '@/features/consultas/useConsultas'
import { useClinica, useMedicos, usePacientesIndice, useServicios } from '@/hooks/useCatalogos'
import { detectarHallazgos } from '@/lib/auditoria'
import { construirFacturacion } from '@/lib/facturacion'

export function useDatosFacturacion(desde: string, hasta: string) {
  const pagos = usePagos({ desde, hasta })
  const citas = useCitas({ desde, hasta, incluirArchivadas: true })
  const pacientes = usePacientesIndice()
  const servicios = useServicios()
  const medicos = useMedicos()

  const datos = useMemo(
    () =>
      construirFacturacion(
        pagos.data ?? [],
        citas.data ?? [],
        { pacientes: pacientes.porId, servicios: servicios.porId, medicos: medicos.porId },
        desde,
        hasta,
      ),
    [pagos.data, citas.data, pacientes.porId, servicios.porId, medicos.porId, desde, hasta],
  )

  return {
    datos,
    cargando:
      pagos.isPending ||
      citas.isPending ||
      pacientes.isPending ||
      servicios.isPending ||
      medicos.isPending,
    error: pagos.error ?? citas.error ?? pacientes.error ?? servicios.error ?? medicos.error,
    reintentar: () => {
      void pagos.refetch()
      void citas.refetch()
    },
  }
}

export function useDatosAuditoria(desde: string, hasta: string) {
  const citas = useCitas({ desde, hasta, incluirArchivadas: true })
  const consultas = useConsultasTodas({ desde, hasta })
  const pagos = usePagos({ desde, hasta })
  const arqueos = useArqueos()
  const clinica = useClinica()

  const hallazgos = useMemo(
    () =>
      detectarHallazgos({
        citas: citas.data ?? [],
        consultas: consultas.data ?? [],
        pagos: pagos.data ?? [],
        arqueos: arqueos.data ?? [],
        desde,
        hasta,
        controlLlegadaDesde: clinica.data?.controlLlegadaDesde ?? desde,
      }),
    [citas.data, consultas.data, pagos.data, arqueos.data, clinica.data, desde, hasta],
  )

  return {
    hallazgos,
    citas: citas.data ?? [],
    consultas: consultas.data ?? [],
    pagos: pagos.data ?? [],
    arqueos: arqueos.data ?? [],
    clinica: clinica.data,
    cargando:
      citas.isPending ||
      consultas.isPending ||
      pagos.isPending ||
      arqueos.isPending ||
      clinica.isPending,
    error: citas.error ?? consultas.error ?? pagos.error ?? arqueos.error ?? clinica.error,
    reintentar: () => {
      void citas.refetch()
      void consultas.refetch()
      void pagos.refetch()
      void arqueos.refetch()
    },
  }
}
