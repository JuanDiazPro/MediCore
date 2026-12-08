import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  HeartPulse,
  LockKeyhole,
  LogIn,
  Wallet,
} from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'

import { Logo } from '@/components/layout/Logo'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Campo } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useSesion } from '@/features/auth/sesion'
import { authService } from '@/services'

const esquema = z.object({
  correo: z.email('Escribe un correo válido.'),
  contrasena: z.string().min(1, 'Escribe la contraseña.'),
})
type Datos = z.infer<typeof esquema>

const BENEFICIOS = [
  { icono: CalendarDays, texto: 'Agenda por médico, sin empalmes.' },
  { icono: ClipboardList, texto: 'Expediente clínico y notas SOAP.' },
  { icono: HeartPulse, texto: 'Seguimiento activo de pacientes.' },
  { icono: Wallet, texto: 'Cobros, cortes y cuentas claras.' },
]

export function Login() {
  const { usuario, iniciar } = useSesion()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [recordar, setRecordar] = useState(true)
  const destino = (ubicacion.state as { desde?: string } | null)?.desde ?? '/tablero'
  const correoGuardado = (() => {
    try {
      return localStorage.getItem('medicore:ultimo-correo')
    } catch {
      return null
    }
  })()

  const form = useForm<Datos>({
    resolver: zodResolver(esquema),
    defaultValues: { correo: correoGuardado ?? '', contrasena: '' },
  })

  const entrar = useMutation({
    mutationFn: (d: Datos) => authService.iniciarSesion(d.correo, d.contrasena),
    onSuccess: (u) => {
      try {
        if (recordar) localStorage.setItem('medicore:ultimo-correo', u.correo)
        else localStorage.removeItem('medicore:ultimo-correo')
      } catch {
        /* sin almacenamiento: no pasa nada */
      }
      iniciar(u)
      navegar(destino, { replace: true })
    },
  })

  if (usuario) return <Navigate to={destino} replace />

  return (
    <PageShell>
      <div className="grid flex-1 items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <section className="relative hidden overflow-hidden rounded-3xl bg-navy p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden
            className="absolute -top-24 -right-20 size-72 rounded-full bg-brand/20 blur-2xl"
          />
          <div className="relative">
            <Logo tone="light" />
            <p className="mt-10 text-sm font-semibold tracking-[0.2em] text-brand uppercase">
              Gestión clínica integral
            </p>
            <h1 className="mt-4 max-w-md text-4xl leading-tight font-bold text-white">
              La operación de tu clínica, en orden.
            </h1>
            <p className="mt-4 max-w-md text-white/70">
              Agenda, expediente, seguimiento, caja y reportes en una sola plataforma para tu
              equipo.
            </p>
          </div>
          <ul className="relative mt-10 grid gap-3">
            {BENEFICIOS.map(({ icono: Icono, texto }) => (
              <li key={texto} className="flex items-center gap-3 text-sm text-white/85">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-brand">
                  <Icono aria-hidden className="size-4" strokeWidth={1.75} />
                </span>
                {texto}
              </li>
            ))}
          </ul>
          <p className="relative mt-10 text-xs text-white/40">
            © 2026 Yocoyasoft · MediCore v1.0.0
          </p>
        </section>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex justify-center lg:hidden">
            <Logo />
          </div>
          <Card className="gap-6">
            <CardHeader>
              <div className="mb-2 inline-flex w-fit items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-hover">
                <LockKeyhole aria-hidden className="size-3.5" />
                Acceso seguro
              </div>
              <CardTitle className="text-2xl">Iniciar sesión</CardTitle>
              <CardDescription>Ingresa con tu cuenta de la clínica.</CardDescription>
            </CardHeader>
            <form
              noValidate
              className="flex flex-col gap-4"
              onSubmit={form.handleSubmit((d) => entrar.mutate(d))}
            >
              <Campo
                etiqueta="Correo electrónico"
                htmlFor="correo"
                error={form.formState.errors.correo?.message}
              >
                <Input
                  id="correo"
                  type="email"
                  autoComplete="username"
                  placeholder="nombre@medicore.mx"
                  aria-invalid={!!form.formState.errors.correo}
                  {...form.register('correo')}
                />
              </Campo>
              <Campo
                etiqueta="Contraseña"
                htmlFor="contrasena"
                error={form.formState.errors.contrasena?.message}
              >
                <Input
                  id="contrasena"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  aria-invalid={!!form.formState.errors.contrasena}
                  {...form.register('contrasena')}
                />
              </Campo>
              <div className="flex items-center justify-between gap-4 text-sm">
                <label className="flex items-center gap-2 text-muted-foreground">
                  <input
                    type="checkbox"
                    className="size-4 accent-[#14B8A6]"
                    checked={recordar}
                    onChange={(e) => setRecordar(e.target.checked)}
                  />
                  Recordarme
                </label>
                <button
                  type="button"
                  className="font-semibold text-brand-hover hover:underline"
                  onClick={() =>
                    toast.info(
                      'Recuperación de contraseña',
                      'Contacta al administrador del sistema para restablecer tu acceso.',
                    )
                  }
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              {entrar.isError && (
                <p
                  role="alert"
                  className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-red-700"
                >
                  {entrar.error.message}
                </p>
              )}
              <Button type="submit" size="lg" disabled={entrar.isPending}>
                <LogIn />
                {entrar.isPending ? 'Entrando…' : 'Entrar'}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                ¿No tienes acceso? Contacta a la administración de la clínica.
                <ArrowRight aria-hidden className="ml-1 inline size-3" />
              </p>
            </form>
          </Card>
        </div>
      </div>
    </PageShell>
  )
}
