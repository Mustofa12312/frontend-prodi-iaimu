import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, download, errorMessage } from '@/services/api'
import { usePeriodStore, useSession } from '@/stores/session'
import { toast } from '@/stores/feedback'

const clean = (params) => Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false))

/** Data penuh respons (data, meta, summary, abilities). */
export function useGet(url, params, options) {
  const query = clean(params)
  return useQuery({
    queryKey: [url, query],
    queryFn: ({ signal }) => api.get(url, { params: query, signal }).then((r) => r.data),
    // Data lama hanya dipertahankan saat filter berubah, bukan saat sumbernya berganti.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[0] === url ? previous : undefined),
    ...options,
  })
}

/** Jalankan mutasi, tampilkan hasilnya, dan segarkan seluruh data yang sedang tampil. */
export function useAction() {
  const client = useQueryClient()
  return useCallback(async (method, url, data, { success, silent, rethrow } = {}) => {
    try {
      const response = await api.request({ method, url, data })
      if (success) toast(success)
      await client.invalidateQueries()
      return response.data
    } catch (error) {
      if (rethrow) throw error
      if (!silent) toast(errorMessage(error), 'error')
      return null
    }
  }, [client])
}

export function useDownload() {
  return useCallback(async (url, params, name) => {
    try {
      const result = await download(url, clean(params), name)
      if (result?.message) toast(result.message)
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }, [])
}

export const useCan = () => {
  const permissions = useSession((s) => s.user?.permissions)
  return (...names) => names.some((name) => permissions?.includes(name))
}

const EMPTY = { faculties: [], study_programs: [], organizational_units: [], fields: [], program_categories: [], document_categories: [], periods: [], strategic_goals: [], accreditation_schemes: [] }
export const useLookups = () => useGet('/lookups', undefined, { staleTime: 300_000 }).data?.data ?? EMPTY

export function usePeriod() {
  const { periods } = useLookups()
  const { selected, setSelected } = usePeriodStore()
  const active = periods.find((p) => p.is_active) ?? periods[0]
  const now = new Date()
  const fallback = { year: now.getFullYear(), semester: 'odd' }
  const current = selected ?? (active ? { year: active.year, semester: active.semester } : fallback)
  return { year: current.year, semester: current.semester, periods, setPeriod: setSelected }
}
