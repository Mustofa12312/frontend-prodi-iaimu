import { useState } from 'react'
import { Download, FileText, Upload } from 'lucide-react'
import { Button, IconButton } from '@/components/ui'
import { FormDialog } from '@/components/forms/FormDialog'
import { useCan, useDownload } from '@/hooks/useApi'
import { ago, fileSize } from '@/utils/format'

const FIELDS = [
  { name: 'title', label: 'Judul', required: true, span: 2 }, { name: 'file', label: 'Berkas', type: 'file', required: true, hint: 'PDF, Office, gambar, atau ZIP; maksimal 20 MB.' },
  { name: 'visibility', label: 'Akses', type: 'select', required: true, default: 'unit', options: [{ value: 'unit', label: 'Unit dan pihak terkait' }, { value: 'confidential', label: 'Rahasia (pengelola unit)' }], span: 2 },
]

export function Attachments({ documents = [], type, id, canUpload = true }) {
  const [open, setOpen] = useState(false)
  const can = useCan()
  const download = useDownload()
  return (
    <div>
      <ul className="divide-y divide-line">
        {documents.map((d) => <li key={d.id} className="flex items-center gap-3 py-2.5"><FileText size={18} strokeWidth={1.6} className="shrink-0 text-primary-text" /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{d.title}</p><p className="text-xs text-muted">v{d.current_version} · {fileSize(d.latest_version?.size)} · {ago(d.created_at)}</p></div><IconButton icon={Download} label={`Unduh ${d.title}`} onClick={() => download(`/documents/${d.id}/download`)} /></li>)}
        {!documents.length && <li className="py-2 text-muted">Belum ada dokumen.</li>}
      </ul>
      {canUpload && can('documents.upload') && <Button small icon={Upload} className="mt-3" onClick={() => setOpen(true)}>Unggah dokumen</Button>}
      {open && <FormDialog title="Unggah dokumen" fields={FIELDS} url="/documents" multipart submitLabel="Unggah" success="Dokumen diunggah." transform={(v) => ({ ...v, documentable_type: type, documentable_id: id })} onClose={() => setOpen(false)} />}
    </div>
  )
}
