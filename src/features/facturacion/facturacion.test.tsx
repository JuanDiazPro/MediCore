import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useSesion } from '@/features/auth/sesion'
import { generarBaseDatos } from '@/mocks/generador'
import { establecerBD } from '@/services/db'
import { configurarLatencia } from '@/services/latencia'
import { renderApp } from '@/test/utils'

beforeAll(() => configurarLatencia(0))
beforeEach(() => {
  const bd = generarBaseDatos({ hoy: new Date(2026, 11, 8), pacientes: 40 })
  establecerBD(bd)
  useSesion.getState().iniciar(bd.usuarios[0])
})

it('administración ve cuentas, auditoría y arqueos', async () => {
  const usuario = userEvent.setup()
  renderApp('/facturacion')
  expect(await screen.findByRole('heading', { name: /facturación/i })).toBeInTheDocument()
  expect(await screen.findByText('Pagos del periodo')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /auditoría/i }))
  expect(await screen.findByText('Hallazgos', { selector: 'h3' })).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /arqueos/i }))
  expect(await screen.findByText('Cierres de caja')).toBeInTheDocument()
})
