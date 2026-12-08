import { generarBaseDatos } from '@/mocks/generador'
import { VERSION_ESQUEMA } from '@/mocks/version'
import { migrarBaseDatos } from '@/services/db'

describe('migración de datos v4 al esquema actual', () => {
  it('conserva los datos y actualiza nombres, correos y campos de control', () => {
    const viejo = structuredClone(generarBaseDatos({ hoy: new Date(2026, 11, 8), pacientes: 5 }))
    viejo.version = 4
    viejo.clinica.nombre = 'Clínica Integral Demo'
    viejo.clinica.correo = 'contacto@demo.medicore'
    delete (viejo.clinica as unknown as Record<string, unknown>).controlLlegadaDesde
    delete (viejo.clinica as unknown as Record<string, unknown>).exigirPase
    viejo.usuarios[0].correo = 'admin@demo.medicore'
    viejo.pacientes[0].correo = 'paciente@demo.medicore'
    viejo.medicos[0].cedula = 'DEMO-1234567'
    for (const cita of viejo.citas) {
      delete (cita as unknown as Record<string, unknown>).archivada
    }
    delete (viejo as unknown as Record<string, unknown>).arqueos

    const migrado = migrarBaseDatos(viejo)
    expect(migrado).not.toBeNull()
    expect(migrado!.version).toBe(VERSION_ESQUEMA)
    expect(migrado!.clinica.nombre).toBe('Clínica MediCore')
    expect(migrado!.clinica.correo).toBe('contacto@medicore.mx')
    expect(migrado!.clinica.controlLlegadaDesde).toBeTruthy()
    expect(migrado!.clinica.exigirPase).toBe(true)
    expect(migrado!.usuarios[0].correo).toBe('admin@medicore.mx')
    expect(migrado!.pacientes[0].correo).toContain('@pacientes.medicore.mx')
    expect(migrado!.medicos[0].cedula).not.toContain('DEMO')
    expect(migrado!.citas.every((c) => c.archivada === false)).toBe(true)
    expect(migrado!.arqueos).toEqual([])
    expect(migrado!.pacientes.length).toBe(viejo.pacientes.length)
  })

  it('devuelve null si la versión no es migrable', () => {
    expect(migrarBaseDatos({ version: 3 })).toBeNull()
  })
})
