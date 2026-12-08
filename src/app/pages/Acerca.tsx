import {
  Code2,
  HeartPulse,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { IconCircle } from '@/components/layout/IconCircle'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const EQUIPO = [
  'Chávez Martínez Adrián Uxue',
  'Márquez Bailón Elías Manuel',
  'Díaz Barroso Juan José',
  'Martínez Vázquez Leonardo',
]

function Bloque({
  icono,
  titulo,
  descripcion,
  children,
}: {
  icono: LucideIcon
  titulo: string
  descripcion?: string
  children?: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <IconCircle icon={icono} />
        <CardTitle>{titulo}</CardTitle>
        {descripcion && <CardDescription>{descripcion}</CardDescription>}
      </CardHeader>
      {children}
    </Card>
  )
}

export function Acerca() {
  return (
    <>
      <PageHeader
        titulo="Acerca de MediCore"
        descripcion="Plataforma de gestión clínica de Yocoyasoft."
        acciones={<Badge variant="neutral">v1.0.0</Badge>}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Bloque
          icono={HeartPulse}
          titulo="Nuestra misión"
          descripcion="Simplificar la operación de las clínicas privadas para que el equipo dedique más tiempo a sus pacientes."
        >
          <p className="text-sm text-muted-foreground">
            MediCore integra agenda, expediente clínico, seguimiento, caja y reportes en una
            experiencia consistente para administración, médicos y recepción.
          </p>
        </Bloque>
        <Bloque
          icono={ShieldCheck}
          titulo="Seguridad y control"
          descripcion="Cada acción importante deja rastro."
        >
          <ul className="grid gap-2 text-sm text-muted-foreground">
            <li>Acceso por roles y permisos por módulo.</li>
            <li>Bitácora de cambios por paciente.</li>
            <li>Pase de llegada y validación del médico.</li>
            <li>Auditoría de cuentas y arqueo de caja.</li>
          </ul>
        </Bloque>
        <Bloque
          icono={Code2}
          titulo="Tecnología"
          descripcion="Una base moderna, preparada para crecer."
        >
          <p className="text-sm text-muted-foreground">
            React, TypeScript y Vite, con una capa de servicios que permite conectar un backend
            seguro sin rehacer las pantallas.
          </p>
        </Bloque>
        <Bloque
          icono={Sparkles}
          titulo="Lo que sigue"
          descripcion="MediCore evoluciona con la operación de la clínica."
        >
          <p className="text-sm text-muted-foreground">
            Recordatorios automáticos, tableros de desempeño, facturación y control operativo en una
            sola plataforma.
          </p>
        </Bloque>
        <Bloque icono={Mail} titulo="Soporte" descripcion="Estamos para ayudarte.">
          <p className="text-sm text-muted-foreground">
            Escríbenos a{' '}
            <a
              className="font-semibold text-brand-hover hover:underline"
              href="mailto:soporte@medicore.mx"
            >
              soporte@medicore.mx
            </a>{' '}
            o llama al 55 5555 0101.
          </p>
        </Bloque>
        <Card className="lg:col-span-2">
          <CardHeader>
            <IconCircle icon={Users} />
            <CardTitle>Equipo</CardTitle>
            <CardDescription>Yocoyasoft</CardDescription>
          </CardHeader>
          <ul className="grid gap-2 text-navy sm:grid-cols-2">
            {EQUIPO.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
