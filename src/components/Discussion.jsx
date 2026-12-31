import { useRef, useState } from 'react'
import { Paperclip, Trash2 } from 'lucide-react'
import { Async, Button, IconButton } from '@/components/ui'
import { useAction, useCan, useDownload, useGet } from '@/hooks/useApi'
import { useSession } from '@/stores/session'
import { toFormData } from '@/services/api'
import { ago } from '@/utils/format'

/** Diskusi yang selalu melekat pada satu objek (program, dokumen, instruksi, dan seterusnya). */
export function Discussion({ type, id }) {
  const query = useGet('/comments', { type, id })
  const people = useGet('/people', undefined, { staleTime: 60_000 }).data?.data ?? []
  const me = useSession((s) => s.user.id)
  const act = useAction()
  const can = useCan()
  const download = useDownload()
  const [body, setBody] = useState('')
  const [mentions, setMentions] = useState([])
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)

  const send = async (e) => {
    e.preventDefault()
    setBusy(true)
    let documentId = null
    if (file) {
      const uploaded = await act('post', '/documents', toFormData({ title: file.name, visibility: 'unit', folder: 'Lampiran diskusi', file, ...(type !== 'document' && { documentable_type: type, documentable_id: id }) }))
      if (!uploaded) return setBusy(false)
      documentId = uploaded.data.id
    }
    const saved = await act('post', '/comments', { type, id, body, mentions, document_id: documentId })
    setBusy(false)
    if (saved) { setBody(''); setMentions([]); setFile(null); if (fileRef.current) fileRef.current.value = '' }
    return undefined
  }

  return (
    <div>
      <Async query={query}>{({ data }) => (
        <ul className="space-y-4">
          {data.map((c) => (
            <li key={c.id} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-tint text-xs font-semibold text-primary-text">{c.user?.name[0]}</span>
              <div className="min-w-0 flex-1">
                <p><strong className="font-semibold">{c.user?.name}</strong> <span className="text-xs text-muted">{ago(c.created_at)}</span></p>
                <p className="whitespace-pre-wrap break-words">{c.body}</p>
                {c.document && <button type="button" className="link mt-1 inline-flex items-center gap-1.5" onClick={() => download(`/documents/${c.document.id}/download`)}><Paperclip size={14} />{c.document.title}</button>}
              </div>
              {c.user_id === me && <IconButton icon={Trash2} label="Hapus komentar" onClick={() => act('delete', `/comments/${c.id}`)} />}
            </li>
          ))}
          {!data.length && <li className="text-muted">Belum ada diskusi. Tulis komentar pertama di bawah.</li>}
        </ul>
      )}</Async>
      {can('comments.create') && (
        <form onSubmit={send} className="mt-4 space-y-2 border-t border-line pt-4">
          <textarea aria-label="Komentar" rows={2} className="input" placeholder="Tulis komentar…" value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Sebut pengguna" className="input w-full py-1.5 sm:w-auto sm:max-w-52" value="" onChange={(e) => setMentions([...new Set([...mentions, Number(e.target.value)])])}><option value="">@ Sebut…</option>{people.filter((p) => p.id !== me).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            {mentions.map((m) => <button key={m} type="button" title="Hapus sebutan" className="rounded-full bg-primary-tint px-2.5 py-1 text-xs font-medium text-primary-text" onClick={() => setMentions(mentions.filter((x) => x !== m))}>@{people.find((p) => p.id === m)?.name} ×</button>)}
            {can('documents.upload') && <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-muted hover:bg-surface-container"><Paperclip size={15} />{file?.name ?? 'Lampirkan'}<input ref={fileRef} type="file" className="sr-only" onChange={(e) => setFile(e.target.files[0] ?? null)} /></label>}
            <Button type="submit" small variant="primary" className="ml-auto" busy={busy} disabled={!body.trim()}>Kirim</Button>
          </div>
        </form>
      )}
    </div>
  )
}
