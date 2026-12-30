import { FormDialog } from './FormDialog'
import { api, toFormData } from '@/services/api'

/** Bukti diunggah dahulu sebagai dokumen program, lalu ditautkan ke realisasi. */
export async function uploadEvidence(file, type, id, title) {
  if (!file) return null
  const { data } = await api.post('/documents', toFormData({ title, file, visibility: 'unit', folder: 'Bukti', documentable_type: type, documentable_id: id }))
  return data.data.id
}
export function EvidenceDialog({ type, id, evidenceKey, evidenceTitle, ...props }) {
  return <FormDialog {...props} prepare={async ({ file, ...values }) => ({ ...values, [evidenceKey]: await uploadEvidence(file, type, id, evidenceTitle(values)) })} />
}
