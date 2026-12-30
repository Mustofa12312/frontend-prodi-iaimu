import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { FeedbackHost } from '@/components/ui'
import { api, setUnauthorizedHandler } from '@/services/api'
import { useSession } from '@/stores/session'

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 20_000, retry: (count, error) => !error.response && count < 2, refetchOnWindowFocus: true } },
})

setUnauthorizedHandler(() => { client.clear(); useSession.getState().setUser(null) })

export function AppProviders({ children }) {
  const setUser = useSession((s) => s.setUser)
  useEffect(() => {
    api.get('/auth/me').then((r) => setUser(r.data.data)).catch(() => setUser(null))
  }, [setUser])
  return <QueryClientProvider client={client}>{children}<FeedbackHost /></QueryClientProvider>
}
