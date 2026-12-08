import { addDays, parseISO, startOfDay } from 'date-fns'

import { calcularCorte, siguienteFolio } from '@/lib/caja'
import { formatearMoneda } from '@/lib/formato'
import { obtenerUsuarioActual } from '@/services/contexto'
import { nuevoId, obtenerBD, persistir } from '@/services/db'
import { ErrorServicio, simularLatencia } from '@/services/latencia'
import { registrarBitacora } from '@/services/pacientes/pacientes.mock'
import type { ArqueoCaja, Pago } from '@/types'

import type { PagosService } from './pagos.service'

const centavos = (n: number) => Math.round(n * 100)

export const pagosService: PagosService = {
  async listar(filtro = {}) {
    await simularLatencia()
    return structuredClone(
      (await obtenerBD()).pagos
        .filter(
          (p) =>
            (!filtro.desde || p.fecha >= filtro.desde) &&
            (!filtro.hasta || p.fecha < filtro.hasta) &&
            (!filtro.pacienteId || p.pacienteId === filtro.pacienteId) &&
            (!filtro.medicoId || p.medicoId === filtro.medicoId) &&
            (!filtro.citaId || p.citaId === filtro.citaId),
        )
        .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    )
  },
  async registrar(datos) {
    await simularLatencia()
    const bd = await obtenerBD()
    if (!(datos.monto > 0)) throw new ErrorServicio('El monto debe ser mayor a cero.')
    if (datos.citaId && bd.pagos.some((p) => p.citaId === datos.citaId)) {
      throw new ErrorServicio('Esta cita ya fue cobrada.')
    }
    const pago: Pago = {
      ...datos,
      monto: Math.round(datos.monto * 100) / 100,
      id: nuevoId('pag'),
      folio: siguienteFolio(bd.pagos),
      fecha: new Date().toISOString(),
      registradoPor: obtenerUsuarioActual(),
    }
    bd.pagos.push(pago)
    registrarBitacora(bd, pago.pacienteId, `Cobro ${pago.folio} por ${formatearMoneda(pago.monto)}`)
    persistir()
    return { ...pago }
  },
  async listarArqueos() {
    await simularLatencia()
    return structuredClone(
      (await obtenerBD()).arqueos.sort((a, b) => b.fecha.localeCompare(a.fecha)),
    )
  },
  async obtenerArqueo(fecha) {
    await simularLatencia()
    const arqueo = (await obtenerBD()).arqueos.find((a) => a.fecha === fecha)
    return arqueo ? structuredClone(arqueo) : null
  },
  async guardarArqueo({ fecha, contado }) {
    await simularLatencia()
    const bd = await obtenerBD()
    const inicio = startOfDay(parseISO(fecha))
    const fin = addDays(inicio, 1)
    const efectivo = bd.pagos.filter(
      (p) =>
        p.metodo === 'efectivo' && p.fecha >= inicio.toISOString() && p.fecha < fin.toISOString(),
    )
    const esperado = calcularCorte(efectivo).total
    const arqueo: ArqueoCaja = {
      id: bd.arqueos.find((a) => a.fecha === fecha)?.id ?? nuevoId('arq'),
      fecha,
      esperado,
      contado: Math.round(contado * 100) / 100,
      diferencia: (centavos(contado) - centavos(esperado)) / 100,
      usuario: obtenerUsuarioActual(),
      creadoEn: new Date().toISOString(),
    }
    const indice = bd.arqueos.findIndex((a) => a.fecha === fecha)
    if (indice >= 0) bd.arqueos[indice] = arqueo
    else bd.arqueos.push(arqueo)
    persistir()
    return { ...arqueo }
  },
}
