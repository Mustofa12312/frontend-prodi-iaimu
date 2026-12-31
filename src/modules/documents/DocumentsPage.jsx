import { useMemo, useState } from 'react'
import { Download, Eye, Plus } from 'lucide-react'
import { Async, Button, Empty, Facts, IconButton, Modal, PageHeader, StatusBadge } from '@/components/ui'
import { Discussion } from '@/components/Discussion'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useOptions, useUnitFields, useUnitFilters } from '@/components/unitFields'
import { SUBJECT } from '@/constants/labels'
import { useAction, useCan, useDownload, useGet } from '@/hooks/useApi'
import { API_ORIGIN } from '@/services/api'
import { confirmAction } from '@/stores/feedback'
import { useSession } from '@/stores/session'
import { date, dateTime, fileSize, today, unitName } from '@/utils/format'

const VISIBILITY = { institution: 'Seluruh institusi', unit: 'Unit terkait', confidential: 'Rahasia' }
const PREVIEW = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain']

function useDocumentFields(edit) {
  const units = useUnitFields({ institution: true })
  const o = useOptions()
  const can = useCan()
  return useMemo(() => [
    { name: 'title', label: 'Judul', required: true, span: 2 }, !edit && { name: 'file', label: 'Berkas', type: 'file', required: true, hint: 'PDF, Office, gambar, atau ZIP; maksimal 20 MB.' }, ...units,
    { name: 'document_category_id', label: 'Kategori', type: 'select', options: o.documentCategories }, { name: 'folder', label: 'Folder', placeholder: 'Mis. SK / 2026' }, { name: 'expires_at', label: 'Berlaku sampai', type: 'date' },
    { name: 'visibility', label: 'Hak akses', type: 'select', required: true, default: 'unit', options: Object.entries(VISIBILITY).filter(([k]) => k !== 'institution' || can('documents.publish')).map(([value, label]) => ({ value, label })) },
    { name: 'tags', label: 'Tag', type: 'lines', rows: 2, hint: 'Satu tag per baris.' }, { name: 'description', label: 'Keterangan', type: 'textarea' },
  ].filter(Boolean), [units, o, can, edit])
}

export default function DocumentsPage() {
  const [state, set] = useListState()
  const can = useCan()
  const o = useOptions()
  const filters = useUnitFilters()
  const download = useDownload()
  const fields = useDocumentFields(false)
  const folders = useGet('/documents/folders').data?.data ?? []
  const query = useGet('/documents', state)
  const [dialog, setDialog] = useState(null)
  return (
    <>
      <PageHeader title="Pusat dokumen" description="Dokumen tersimpan privat dan hanya dapat diunduh sesuai hak akses." actions={can('documents.upload') && <Button variant="primary" icon={Plus} onClick={() => setDialog('create')}>Unggah dokumen</Button>} />
      <FilterBar state={state} set={set} filters={[{ name: 'folder', label: 'Semua folder', options: folders.map((f) => ({ value: f.folder, label: `${f.folder} (${f.total})` })) }, { name: 'document_category_id', label: 'Semua kategori', options: o.documentCategories }, { name: 'documentable_type', label: 'Semua keterkaitan', options: ['program', 'accreditation_document', 'report', 'evaluation', 'event', 'follow_up', 'instruction'].map((v) => ({ value: v, label: SUBJECT[v] })) }, ...filters(state)]}>
        {state.tag && <Button small onClick={() => set({ tag: '' })}>Tag: {state.tag} ×</Button>}
      </FilterBar>
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => setDialog(r.id)} empty={<Empty title="Belum ada dokumen">Unggah dokumen unit atau lampirkan dari halaman program, agenda, dan akreditasi.</Empty>} columns={[
        { key: 'title', label: 'Dokumen', sort: 'title', render: (d) => <Cell title={d.title} sub={[d.folder, d.documentable_type && SUBJECT[d.documentable_type], unitName(d)].filter(Boolean).join(' · ')} /> }, { key: 'version', label: 'Versi', render: (d) => `v${d.current_version} · ${fileSize(d.latest_version?.size)}` }, { key: 'creator', label: 'Pengunggah', render: (d) => <Cell title={d.creator?.name} sub={date(d.created_at)} /> },
        { key: 'expires', label: 'Berlaku sampai', sort: 'expires_at', render: (d) => <span className={d.expires_at && d.expires_at < today() ? 'font-semibold text-red-700' : ''}>{date(d.expires_at)}</span> }, { key: 'access', label: 'Akses', render: (d) => VISIBILITY[d.visibility] }, { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status} /> },
        { key: 'dl', label: '', align: 'right', render: (d) => <IconButton icon={Download} label={`Unduh ${d.title}`} onClick={() => download(`/documents/${d.id}/download`)} /> },
      ]} />}</Async>
      {dialog === 'create' && <FormDialog title="Unggah dokumen" fields={fields} multipart url="/documents" submitLabel="Unggah" success="Dokumen diunggah." onClose={() => setDialog(null)} />}
      {typeof dialog === 'number' && <Drawer id={dialog} onClose={() => setDialog(null)} onTag={(tag) => { set({ tag }); setDialog(null) }} />}
    </>
  )
}

const VERSION = [{ name: 'file', label: 'Berkas', type: 'file', required: true }, { name: 'note', label: 'Keterangan perubahan' }]
function Drawer({ id, onClose, onTag }) {
  const query = useGet(`/documents/${id}`)
  const act = useAction()
  const download = useDownload()
  const me = useSession((s) => s.user.id)
  const can = useCan()
  const fields = useDocumentFields(true)
  const [dialog, setDialog] = useState(null)
  const remove = async () => { if (await confirmAction({ title: 'Arsipkan dokumen?', action: 'Arsipkan', danger: true }) && await act('delete', `/documents/${id}`, null, { success: 'Dokumen diarsipkan.' })) onClose() }
  return (
    <Modal open side title="Detail dokumen" onClose={onClose}>
      <Async query={query}>{({ data: d }) => { const mine = can('documents.upload') && (d.created_by === me || can('scope.manage_all', 'accreditation.manage')); return (
        <div className="space-y-6">
          <div><p className="text-base font-bold">{d.title}</p><p className="mt-1 flex items-center gap-2"><StatusBadge value={d.status} /><span className="text-muted">{VISIBILITY[d.visibility]}</span></p>{d.description && <p className="mt-2 whitespace-pre-wrap">{d.description}</p>}</div>
          <Facts items={[['Unit', unitName(d)], ['Kategori', d.category?.name], ['Folder', d.folder], ['Berlaku sampai', date(d.expires_at)], ['Terkait', d.documentable_type ? SUBJECT[d.documentable_type] : '–'], ['Tag', d.tags?.length ? <span key="t" className="flex flex-wrap gap-1.5">{d.tags.map((t) => <button key={t} type="button" className="link" onClick={() => onTag(t)}>{t}</button>)}</span> : '–']]} />
          <div className="flex flex-wrap gap-2"><Button variant="primary" icon={Download} onClick={() => download(`/documents/${id}/download`)}>Unduh</Button>{PREVIEW.includes(d.latest_version?.mime) && <a className="inline-flex min-h-9.5 items-center gap-2 rounded-[10px] bg-white px-4 text-[13px] font-medium text-ink shadow-xs ring-1 ring-line transition-colors hover:bg-surface-container" href={`${API_ORIGIN}/api/v1/documents/${id}/download?inline=1`} target="_blank" rel="noreferrer"><Eye size={15} />Pratinjau</a>}{mine && <><Button onClick={() => setDialog('version')}>Versi baru</Button><Button onClick={() => setDialog('edit')}>Ubah</Button>{['draft', 'revision'].includes(d.status) && <Button onClick={() => act('post', `/documents/${id}/submit`, null, { success: 'Dokumen diajukan.' })}>Ajukan persetujuan</Button>}<Button onClick={remove}>Arsipkan</Button></>}</div>
          <section><h3 className="mb-2 font-bold">Riwayat versi</h3><ul className="divide-y divide-line">{d.versions.map((v) => <li key={v.id} className="flex items-center justify-between gap-3 py-2"><div className="min-w-0"><p className="truncate font-medium">v{v.version} · {v.original_name}</p><p className="text-xs text-muted">{v.uploader?.name} · {dateTime(v.created_at)} · {fileSize(v.size)}{v.note && ` · ${v.note}`}</p></div><Button small onClick={() => download(`/documents/${id}/download`, { version: v.version })}>Unduh</Button></li>)}</ul></section>
          <section><h3 className="mb-2 font-bold">Diskusi</h3><Discussion type="document" id={id} /></section>
          {dialog === 'version' && <FormDialog title="Unggah versi baru" fields={VERSION} multipart url={`/documents/${id}/versions`} submitLabel="Unggah" onClose={() => setDialog(null)} />}{dialog === 'edit' && <FormDialog title="Ubah dokumen" fields={fields} values={d} method="put" url={`/documents/${id}`} onClose={() => setDialog(null)} />}
        </div>) }}</Async>
    </Modal>
  )
}
