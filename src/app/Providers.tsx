import { useEffect, useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { crearQueryClient } from '@/app/queryClient'
import { Toaster } from '@/components/ui/toast'
import { refrescarBD } from '@/services/db'

function Sincronizacion({ client }: { client: QueryClient }) {
  useEffect(() => {
    const alCambiarAlmacen = async (evento: StorageEvent) => {
      if (evento.key !== 'medicore:db') return
      await refrescarBD()
      await client.invalidateQueries()
    }
    window.addEventListener('storage', alCambiarAlmacen)
    return () => window.removeEventListener('storage', alCambiarAlmacen)
  }, [client])
  return null
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(crearQueryClient)
  return (
    <QueryClientProvider client={client}>
      <Sincronizacion client={client} />
      {children}
      <Toaster />
    </QueryClientProvider>
  )
}
