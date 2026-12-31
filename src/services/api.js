import axios from 'axios'

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

export const api = axios.create({
  baseURL: `${API_ORIGIN}/api/v1`,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

export const refreshCsrf = () => axios.get(`${API_ORIGIN}/sanctum/csrf-cookie`, { withCredentials: true })

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (handler) => { onUnauthorized = handler }

api.interceptors.response.use(undefined, async (error) => {
  const { response, config } = error
  if (response?.status === 419 && !config._retried) {
    config._retried = true
    await refreshCsrf()
    return api(config)
  }
  if (response?.status === 401 && !config.url.startsWith('/auth/')) onUnauthorized()
  // Unduhan memakai blob; ubah kembali ke JSON agar pesan galat terbaca.
  if (response?.data instanceof Blob && response.data.type.includes('json')) {
    response.data = JSON.parse(await response.data.text())
  }
  throw error
})

export function errorMessage(error) {
  const { response } = error ?? {}
  if (!response) return 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.'
  if (response.status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  if (response.status === 413) return 'Ukuran berkas terlalu besar.'
  if (response.status >= 500) return 'Terjadi gangguan pada server. Coba lagi beberapa saat.'
  const errors = Object.values(response.data?.errors ?? {}).flat()
  return errors.length ? errors.slice(0, 5).join(' ') : response.data?.message || 'Permintaan gagal diproses.'
}

export async function download(url, params, fallbackName = 'unduhan') {
  const response = await api.get(url, { params, responseType: 'blob' })
  if (response.data.type.includes('json')) return JSON.parse(await response.data.text())
  const name = /filename="?([^";]+)"?/.exec(response.headers['content-disposition'] ?? '')?.[1] ?? fallbackName
  const href = URL.createObjectURL(response.data)
  const anchor = Object.assign(document.createElement('a'), { href, download: name })
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(href), 10_000)
  return null
}

export function toFormData(values) {
  const form = new FormData()
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === '') continue
    if (Array.isArray(value)) value.forEach((item) => form.append(`${key}[]`, item))
    else form.append(key, typeof value === 'boolean' ? Number(value) : value)
  }
  return form
}
