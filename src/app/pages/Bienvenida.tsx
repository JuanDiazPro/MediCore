import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  HeartPulse,
  ShieldCheck,
  type LucideIcon,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router'

import { IconCircle } from '@/components/layout/IconCircle'
import { Logo } from '@/components/layout/Logo'
import { PageShell } from '@/components/layout/PageShell'
import { Badge, type badgeVariants } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { VariantProps } from 'class-variance-authority'

const modulos: { icon: LucideIcon; titulo: string; texto: string }[] = [
  { icon: CalendarDays, titulo: 'Agenda', texto: 'Citas por médico, sin empalmes.' },
  { icon: ClipboardList, titulo: 'Expediente', texto: 'Historia clínica y notas SOAP.' },
  { icon: HeartPulse, titulo: 'Seguimiento', texto: 'Recordatorios para que regresen.' },
  { icon: Wallet, titulo: 'Caja y reportes', texto: 'Cobros, cortes y cuentas claras.' },
]

type Estado = NonNullable<VariantProps<typeof badgeVariants>['variant']>

const citasEjemplo: { hora: string; paciente: string; estado: Estado; etiqueta: string }[] = [
  { hora: '09:00', paciente: 'María González', estado: 'confirmada', etiqueta: 'Confirmada' },
  { hora: '10:30', paciente: 'José Ramírez', estado: 'pendiente', etiqueta: 'Pendiente' },
  { hora: '12:00', paciente: 'Ana Torres', estado: 'asistio', etiqueta: 'Asistió' },
  { hora: '13:30', paciente: 'Luis Hernández', estado: 'no_asistio', etiqueta: 'No asistió' },
]

export function Bienvenida() {
  const irAModulos = () =>
    document.getElementById('modulos')?.scrollIntoView({ behavior: 'smooth' })
  return (
    <PageShell>
      <header className="mb-10 flex items-center justify-between gap-4 sm:mb-14">
        <Logo />
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-green-700 sm:inline-flex">
            <span className="size-2 rounded-full bg-success" />
            Sistema en línea
          </span>
          <Button asChild variant="secondary" size="sm">
            <Link to="/login">
              Iniciar sesión
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </header>

      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="space-y-6">
          <Badge>Plataforma de gestión clínica</Badge>
          <h1 className="text-4xl leading-[1.1] sm:text-5xl">
            La gestión de tu clínica, <span className="text-brand">en un solo lugar.</span>
          </h1>
          <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
            MediCore reúne agenda, expediente clínico, seguimiento de pacientes, caja y reportes
            para que tu equipo trabaje con orden y tus pacientes reciban una mejor atención.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to="/login">
                Iniciar sesión
                <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" onClick={irAModulos}>
              Conocer MediCore
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck aria-hidden className="size-4 text-brand" />
              Acceso por roles
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck aria-hidden className="size-4 text-brand" />
              Bitácora de cambios
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck aria-hidden className="size-4 text-brand" />
              Control de llegada
            </span>
          </div>
        </div>

        <Card className="gap-4" aria-label="Vista previa de la agenda">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Citas de hoy</CardTitle>
              <CardDescription>Clínica MediCore · agenda del día</CardDescription>
            </div>
            <IconCircle icon={CalendarDays} className="size-10 [&>svg]:size-5" />
          </CardHeader>
          <table className="w-full text-sm">
            <caption className="sr-only">Ejemplo de citas con su estado</caption>
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="pb-2 font-medium">
                  Hora
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Paciente
                </th>
                <th scope="col" className="pb-2 text-right font-medium">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {citasEjemplo.map((c) => (
                <tr key={c.hora}>
                  <td className="py-3 pr-4 font-semibold text-navy">{c.hora}</td>
                  <td className="py-3 text-navy">{c.paciente}</td>
                  <td className="py-3 text-right">
                    <Badge variant={c.estado}>{c.etiqueta}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      <section aria-labelledby="modulos" className="mt-16 sm:mt-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="modulos" className="text-2xl">
              Todo el equipo, una sola plataforma
            </h2>
            <p className="mt-1 text-muted-foreground">
              Cada rol ve lo que necesita para hacer su trabajo.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/login">
              Entrar al sistema
              <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {modulos.map((m) => (
            <Card key={m.titulo} className="gap-4 transition-shadow hover:shadow-lift">
              <IconCircle icon={m.icon} />
              <div className="space-y-1">
                <h3 className="text-lg">{m.titulo}</h3>
                <p className="text-sm text-muted-foreground">{m.texto}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </PageShell>
  )
}
