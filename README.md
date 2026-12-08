# MediCore

**MediCore** es una plataforma SaaS para la gestión integral de clínicas privadas: agenda de citas, expediente clínico electrónico, consultas, seguimiento activo de pacientes, caja, auditoría y reportes. Es un proyecto de **Yocoyasoft**.

- 🌐 **Sitio:** https://juandiazpro.github.io/MediCore/
- 🎤 **Guion de presentación:** [`docs/GUION-PRESENTACION.md`](docs/GUION-PRESENTACION.md)
- 🗺️ **Plan de construcción:** [`docs/ETAPAS.md`](docs/ETAPAS.md)
- 📄 **Documentación:** [`docs/`](docs/)

> **Nota de desarrollo:** esta instalación funciona con datos simulados y almacenamiento local. No debe usarse para registrar información médica real. Las credenciales están en [`credenciales.txt`](credenciales.txt).

![Tablero de administración](docs/capturas/tablero.png)

## Cómo probarlo

Entra al sistema con uno de los 3 usuarios autorizados:

| Rol            | Usuario                 | Contraseña       | Qué puede hacer                                                              |
| -------------- | ----------------------- | ---------------- | ---------------------------------------------------------------------------- |
| Administración | `admin@medicore.mx`     | `Admin2026!`     | Auditar, reportes, configuración y consulta del padrón (solo lectura)        |
| Médico         | `medico@medicore.mx`    | `Medico2026!`    | Su agenda (solo lectura), sus pacientes, expediente, consultas y seguimiento |
| Recepción      | `recepcion@medicore.mx` | `Recepcion2026!` | Agenda, pacientes, llegadas, cobros, caja y recordatorios                    |

Los cambios se guardan en este navegador y se comparten entre pestañas. En **Configuración → Avanzado** se pueden restablecer los datos.

## Módulos

| Módulo                | Qué muestra                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Tablero               | Indicadores y gráficas según el rol; impacto de los recordatorios en la inasistencia     |
| Agenda                | Recepción agenda y mueve; el médico consulta su agenda en modo lectura                   |
| Pacientes             | Recepción da alta y edita; médico y administración consultan según su alcance            |
| Expediente y consulta | Historia clínica, nota SOAP, CIE-10, receta en PDF, línea de tiempo y bitácora           |
| Seguimiento           | El médico crea y cierra planes; recepción envía recordatorios, campañas y agenda         |
| Caja                  | Cobros, recibo en PDF con folio, corte del día y arqueo                                  |
| Reportes              | Ingresos por médico y servicio, inasistencias por mes, exportación a PDF                 |
| Auditar               | Auditoría de hallazgos, citas y pases, cobros, consultas, planes, comunicación y cuentas |
| Configuración         | Datos de la clínica, horarios, servicios, archivo de citas y restablecimiento de datos   |

| Agenda                              | Consulta                                    | Seguimiento                                   |
| ----------------------------------- | ------------------------------------------- | --------------------------------------------- |
| ![Agenda](docs/capturas/agenda.png) | ![Consulta](docs/capturas/consulta.png)     | ![Seguimiento](docs/capturas/seguimiento.png) |
| **Caja**                            | **Bienvenida**                              | **Celular**                                   |
| ![Caja](docs/capturas/caja.png)     | ![Bienvenida](docs/capturas/bienvenida.png) | ![Celular](docs/capturas/movil.png)           |

## Correrlo en tu computadora

Requiere Node.js 22 o superior.

```bash
npm install          # instalar dependencias
npm run dev          # servidor local (http://localhost:5173/MediCore/)
npm run lint         # ESLint
npm run format       # Prettier
npm run test         # Vitest (modo watch); una sola vez: npm run test -- --run
npm run build        # build de producción en dist/
npm run preview      # previsualizar el build
```

Cada push a `main` corre lint, formato, pruebas y build en GitHub Actions y publica el demo en GitHub Pages.

## Cómo está hecho

- **Sin servidor:** una capa de servicios (`src/services/*/*.mock.ts`) responde con latencia simulada y guarda en `localStorage`. Para conectar un backend real solo se cambia `src/services/index.ts`.
- **Datos semilla deterministas** con Faker `es_MX`: 1 clínica, 6 médicos, 250 pacientes y 6 meses de citas, consultas y pagos, más una muestra histórica para el archivado.
- **Control operativo:** pase de llegada con folio, foto opcional, validación del médico, auditoría de cuentas y arqueo de caja.
- **Stack:** TypeScript · React · Vite · Tailwind CSS · shadcn/ui (Radix) · Lucide · React Router (HashRouter) · TanStack Query · Zustand · React Hook Form + Zod · FullCalendar · Recharts · date-fns · jsPDF · write-excel-file · Vitest + Testing Library · ESLint + Prettier.

## Equipo

- Chávez Martínez Adrián Uxue
- Márquez Bailón Elías Manuel
- Díaz Barroso Juan José
- Martínez Vázquez Leonardo
