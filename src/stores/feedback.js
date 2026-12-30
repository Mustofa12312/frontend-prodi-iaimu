import { create } from 'zustand'

export const useFeedback = create(() => ({ toasts: [], confirmation: null }))

let counter = 0
export function toast(message, tone = 'success') {
  const id = ++counter
  useFeedback.setState((s) => ({ toasts: [...s.toasts, { id, message, tone }] }))
  setTimeout(() => dismissToast(id), tone === 'error' ? 8000 : 4500)
}
export const dismissToast = (id) => useFeedback.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))

/**
 * Minta konfirmasi. Mengembalikan null bila dibatalkan, atau { note } bila disetujui.
 * note: false | 'optional' | 'required'
 */
export const confirmAction = (options) =>
  new Promise((resolve) => {
    useFeedback.setState({ confirmation: { note: false, action: 'Lanjutkan', ...options, resolve } })
  })
