import type { ReactNode } from 'react'

/** Contenedor de páginas públicas: contenido centrado y pie de producto. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {children}
      </main>
      <footer className="px-4 pb-8 text-center text-xs text-muted-foreground">
        © 2026 Yocoyasoft · MediCore v1.0.0 · Soporte: soporte@medicore.mx
      </footer>
    </div>
  )
}
