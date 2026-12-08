import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useSesion } from '@/features/auth/sesion'
import { generarBaseDatos } from '@/mocks/generador'
import { establecerBD } from '@/services/db'
import { configurarLatencia } from '@/services/latencia'
import { renderApp } from '@/test/utils'

beforeAll(() => {
  configurarLatencia(0)
  establecerBD(generarBaseDatos({ hoy: new Date(2026, 10, 17), pacientes: 30 }))
})
beforeEach(() => useSesion.setState({ usuario: null }))

describe('rutas', () => {
  it('muestra la bienvenida de producto', () => {
    renderApp('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/gestión de tu clínica/i)
    expect(screen.queryByText(/versión demostrativa/i)).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /iniciar sesión/i })[0]).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it('muestra "no encontrado" en rutas desconocidas', () => {
    renderApp('/ruta-que-no-existe')
    expect(screen.getByRole('heading', { name: /página no encontrada/i })).toBeInTheDocument()
    expect(screen.queryByText(/versión demostrativa/i)).not.toBeInTheDocument()
  })

  it('las rutas internas piden iniciar sesión', () => {
    renderApp('/agenda')
    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument()
  })

  it('el login con credenciales de recepción muestra su menú', async () => {
    const usuario = userEvent.setup()
    renderApp('/login')
    await usuario.type(screen.getByLabelText('Correo electrónico'), 'recepcion@medicore.mx')
    await usuario.type(screen.getByLabelText('Contraseña'), 'Recepcion2026!')
    await usuario.click(screen.getByRole('button', { name: /^entrar$/i }))
    const menu = await screen.findAllByRole('navigation', { name: /menú principal/i })
    const enlaces = within(menu[0])
      .getAllByRole('link')
      .map((a) => a.textContent)
    expect(enlaces).toContain('Caja')
    expect(enlaces).not.toContain('Reportes')
  })

  it('un rol sin permiso ve el aviso correspondiente', async () => {
    const bd = generarBaseDatos({ hoy: new Date(2026, 10, 17), pacientes: 30 })
    useSesion.getState().iniciar(bd.usuarios[1])
    renderApp('/caja')
    expect(await screen.findByText(/no tiene acceso/i)).toBeInTheDocument()
  })

  it('administración solo ve auditoría, reportes y configuración', async () => {
    const bd = generarBaseDatos({ hoy: new Date(2026, 10, 17), pacientes: 30 })
    useSesion.getState().iniciar(bd.usuarios[0])
    renderApp('/tablero')
    const menu = await screen.findAllByRole('navigation', { name: /menú principal/i })
    const enlaces = within(menu[0])
      .getAllByRole('link')
      .map((a) => a.textContent)
    expect(enlaces).toEqual(
      expect.arrayContaining(['Tablero', 'Pacientes', 'Reportes', 'Auditar', 'Configuración']),
    )
    expect(enlaces).not.toContain('Agenda')
    expect(enlaces).not.toContain('Caja')
    expect(enlaces).not.toContain('Seguimiento')
  })

  it('administración no puede entrar a la agenda', async () => {
    const bd = generarBaseDatos({ hoy: new Date(2026, 10, 17), pacientes: 30 })
    useSesion.getState().iniciar(bd.usuarios[0])
    renderApp('/agenda')
    expect(await screen.findByText(/no tiene acceso/i)).toBeInTheDocument()
  })

  it('el médico no puede crear citas desde la agenda', async () => {
    const bd = generarBaseDatos({ hoy: new Date(2026, 10, 17), pacientes: 30 })
    useSesion.getState().iniciar(bd.usuarios[1])
    renderApp('/agenda')
    expect(
      await screen.findByRole('heading', { name: /agenda/i }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /nueva cita/i })).not.toBeInTheDocument()
  })

  it('el médico no ve las tareas de recepción en seguimiento', async () => {
    const bd = generarBaseDatos({ hoy: new Date(2026, 10, 17), pacientes: 30 })
    useSesion.getState().iniciar(bd.usuarios[1])
    renderApp('/seguimiento')
    expect(
      await screen.findByRole('heading', { name: /seguimiento activo/i }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /citas de mañana/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /bandeja/i })).not.toBeInTheDocument()
  })

  it('administración ve el archivo de citas en Configuración', async () => {
    const bd = generarBaseDatos({ hoy: new Date(2026, 10, 17), pacientes: 30 })
    useSesion.getState().iniciar(bd.usuarios[0])
    const usuario = userEvent.setup()
    renderApp('/configuracion')
    expect(
      await screen.findByRole('heading', { name: /configuración/i }, { timeout: 5000 }),
    ).toBeInTheDocument()
    await usuario.click(await screen.findByRole('tab', { name: /avanzado/i }, { timeout: 5000 }))
    expect(
      await screen.findByText('Archivo de citas', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
  })
})
