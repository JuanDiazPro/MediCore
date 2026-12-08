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

it('administración audita citas, pases, cobros, bitácora y cuentas', async () => {
  const usuario = userEvent.setup()
  renderApp('/auditoria')
  expect(await screen.findByRole('heading', { name: /auditoría/i })).toBeInTheDocument()
  expect(await screen.findByText('Qué puedes auditar')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /hallazgos/i }))
  expect(await screen.findByText('Hallazgos', { selector: 'h3' })).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /citas y pases/i }))
  expect(await screen.findByText('Citas, llegadas y pases')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /cobros/i }))
  expect(await screen.findByText('Cobros del periodo')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /planes/i }))
  expect(await screen.findByText('Planes de seguimiento')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /comunicación/i }))
  expect(await screen.findByText('Mensajes enviados')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /bitácora/i }))
  expect(await screen.findByText('Bitácora de cambios')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /^cuentas$/i }))
  expect(await screen.findByText('Pagos del periodo')).toBeInTheDocument()

  await usuario.click(screen.getByRole('tab', { name: /arqueos/i }))
  expect(await screen.findByText('Cierres de caja')).toBeInTheDocument()
})
