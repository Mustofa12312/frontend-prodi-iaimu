import { useMemo, useState } from 'react'
import { FileDown, Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, Empty, Facts, IconButton, Modal, Notice, PageHeader, StatStrip, StatusBadge, Tabs } from '@/components/ui'
import { StatusBar } from '@/components/charts'
import { Discussion } from '@/components/Discussion'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useOptions, useUnitFields, useUnitFilters } from '@/components/unitFields'
import { pick } from '@/constants/labels'
import { useAction, useCan, useDownload, useGet } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { date, dateTime, number, percent } from '@/utils/format'

export default function AccreditationPage() {
  const [state, set] = useListState()
  const can = useCan()
  const tab = state.tab ?? 'documents'
  return (
    <>
      <PageHeader title="Kesiapan akreditasi" description="Kelengkapan dan validitas dokumen berdasarkan instrumen akreditasi." />
      <Tabs value={tab} onChange={(v) => set({ tab: v })} tabs={[{ value: 'documents', label: 'Dokumen' }, { value: 'schemes', label: 'Instrumen' }]} />
      {tab === 'documents' ? <Documents state={state} set={set} manage={can('accreditation.manage')} /> : <Schemes manage={can('accreditation.template')} />}
    </>
  )
}

function Documents({ state, set, manage }) {
  const filters = useUnitFilters()
  const units = useUnitFields({ requireProgram: true })
  const o = useOptions()
  const download = useDownload()
  const criteria = useGet('/accreditation/criteria').data?.data ?? []
  const query = useGet('/accreditation/documents', { ...state, tab: undefined })
  const [dialog, setDialog] = useState(null)
  const fields = useMemo(() => [...units, { name: 'accreditation_scheme_id', label: 'Instrumen', type: 'select', required: true, options: o.schemes, span: 2 }], [units, o])
  return (
    <>
      <Async query={query}>{({ data, meta, summary: s }) => <>
        <StatStrip items={[{ label: 'Kesiapan', value: percent(s.readiness) }, { label: 'Total dokumen', value: number(s.total) }, { label: 'Valid', value: number(s.statuses.valid ?? 0) }, { label: 'Belum tersedia', value: number(s.statuses.missing ?? 0) }, { label: 'Perlu revisi', value: number(s.statuses.revision ?? 0) }, { label: 'Berakhir ≤ 60 hari', value: number(s.expiring), alert: s.expiring > 0 }]} />
        {s.total > 0 && <div className="panel mb-5 p-4"><StatusBar counts={s.statuses} /></div>}
        <FilterBar state={state} set={set} filters={[{ name: 'status', label: 'Semua status', options: pick(['missing', 'in_process', 'awaiting', 'revision', 'valid', 'expired']) }, { name: 'criterion_id', label: 'Semua kriteria', options: criteria.map((c) => ({ value: c.id, label: `${c.code} ${c.name}` })) }, ...filters(state)]}>
          <span className="ml-auto flex gap-2"><Button icon={FileDown} onClick={() => download('/accreditation/documents/export', { ...state, tab: undefined })}>Ekspor</Button>{manage && <Button variant="primary" icon={Plus} onClick={() => setDialog('init')}>Siapkan dokumen</Button>}</span>
        </FilterBar>
        <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => setDialog(r.id)} empty={<Empty title="Belum ada dokumen akreditasi">{manage ? 'Pilih “Siapkan dokumen” untuk membuat daftar dokumen prodi dari instrumen aktif.' : 'Daftar dokumen dibuat oleh Kaprodi dari instrumen aktif.'}</Empty>} columns={[
          { key: 'element', label: 'Dokumen', render: (d) => <Cell title={`${d.element.code} ${d.element.name}`} sub={`${d.element.criterion.name} · ${d.study_program?.name}`} /> }, { key: 'pic', label: 'Penanggung jawab', render: (d) => d.pic?.name ?? 'Belum ada' },
          { key: 'due', label: 'Tenggat', render: (d) => date(d.due_date) }, { key: 'expires', label: 'Berlaku sampai', render: (d) => date(d.expires_at) }, { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status} /> },
        ]} />
      </>}</Async>
      {dialog === 'init' && <FormDialog title="Siapkan dokumen akreditasi" fields={fields} url="/accreditation/initialize" submitLabel="Siapkan" success="Daftar dokumen disiapkan." onClose={() => setDialog(null)}><p className="text-muted">Butir yang sudah ada tidak akan digandakan.</p></FormDialog>}
      {typeof dialog === 'number' && <DocumentDrawer id={dialog} onClose={() => setDialog(null)} />}
    </>
  )
}

const UPLOAD = [{ name: 'file', label: 'Berkas', type: 'file', required: true }, { name: 'expires_at', label: 'Berlaku sampai', type: 'date' }, { name: 'note', label: 'Keterangan versi' }]
const ASSIGN = [{ name: 'pic_id', label: 'Penanggung jawab', type: 'person' }, { name: 'due_date', label: 'Tenggat', type: 'date' }]

function DocumentDrawer({ id, onClose }) {
  const query = useGet(`/accreditation/documents/${id}`)
  const act = useAction()
  const download = useDownload()
  const [dialog, setDialog] = useState(null)
  const verify = async (status) => { const ok = await confirmAction({ title: status === 'valid' ? 'Nyatakan dokumen valid?' : 'Minta revisi dokumen?', action: status === 'valid' ? 'Valid' : 'Minta revisi', note: status === 'valid' ? 'optional' : 'required' }); if (ok) act('post', `/accreditation/documents/${id}/verify`, { status, note: ok.note }, { success: 'Verifikasi tersimpan.' }) }
  return (
    <Modal open side title="Dokumen akreditasi" onClose={onClose}>
      <Async query={query}>{({ data: d, abilities: a }) => (
        <div className="space-y-6">
          <div><p className="text-base font-bold">{d.element.code} {d.element.name}</p><p className="mt-1 flex items-center gap-2 text-muted"><StatusBadge value={d.status} />{d.study_program?.name}</p>{d.element.guidance && <p className="mt-2 text-muted">{d.element.guidance}</p>}</div>
          {d.reviewer_note && d.status === 'revision' && <Notice><strong>Catatan pemeriksa:</strong> {d.reviewer_note}</Notice>}
          <Facts items={[['Kriteria', `${d.element.criterion.code} ${d.element.criterion.name}`], ['Penanggung jawab', d.pic?.name ?? 'Belum ada'], ['Tenggat', date(d.due_date)], ['Berlaku sampai', date(d.expires_at)]]} />
          <div className="flex flex-wrap gap-2">{a.upload && <Button variant="primary" onClick={() => setDialog('upload')}>{d.document ? 'Unggah versi baru' : 'Unggah dokumen'}</Button>}{a.manage && <Button onClick={() => setDialog('assign')}>Atur penanggung jawab</Button>}{a.verify && <><Button onClick={() => verify('revision')}>Minta revisi</Button><Button variant="primary" onClick={() => verify('valid')}>Nyatakan valid</Button></>}</div>
          <section><h3 className="mb-2 font-bold">Riwayat dokumen</h3><ul className="divide-y divide-line">{d.document?.versions.map((v) => <li key={v.id} className="flex items-center justify-between gap-3 py-2"><div className="min-w-0"><p className="truncate font-medium">v{v.version} · {v.original_name}</p><p className="text-xs text-muted">{v.uploader?.name} · {dateTime(v.created_at)}{v.note && ` · ${v.note}`}</p></div><Button small onClick={() => download(`/documents/${d.document.id}/download`, { version: v.version })}>Unduh</Button></li>)}{!d.document && <li className="text-muted">Belum ada berkas.</li>}</ul></section>
          <section><h3 className="mb-2 font-bold">Riwayat validasi</h3><ul className="space-y-2.5">{d.verifications.map((v) => <li key={v.id}><p className="flex flex-wrap items-center gap-2"><StatusBadge value={v.status_after} /><span className="text-xs text-muted">{v.user?.name} · {dateTime(v.created_at)}</span></p>{v.note && <p>{v.note}</p>}</li>)}{!d.verifications.length && <li className="text-muted">Belum ada.</li>}</ul></section>
          <section><h3 className="mb-2 font-bold">Diskusi</h3><Discussion type="accreditation_document" id={d.id} /></section>
          {dialog === 'upload' && <FormDialog title="Unggah dokumen" fields={UPLOAD} multipart url="/accreditation/documents" transform={(v) => ({ ...v, accreditation_document_id: id })} submitLabel="Unggah" success="Dokumen dikirim untuk verifikasi." onClose={() => setDialog(null)} />}
          {dialog === 'assign' && <FormDialog title="Atur penanggung jawab" fields={ASSIGN} values={d} method="put" url={`/accreditation/documents/${id}`} onClose={() => setDialog(null)} />}
        </div>
      )}</Async>
    </Modal>
  )
}

const NODE = [{ name: 'code', label: 'Kode', required: true }, { name: 'name', label: 'Nama', required: true }]
const ELEMENT = [...NODE, { name: 'guidance', label: 'Panduan pengisian', type: 'textarea' }]
function Schemes({ manage }) {
  const query = useGet('/accreditation/schemes')
  const o = useOptions()
  const act = useAction()
  const [dialog, setDialog] = useState(null)
  const fields = useMemo(() => [{ name: 'name', label: 'Nama instrumen', required: true, span: 2 }, { name: 'agency', label: 'Lembaga', required: true }, { name: 'version', label: 'Versi', required: true }, { name: 'field_id', label: 'Bidang penanggung jawab', type: 'select', required: true, options: o.fields }, { name: 'is_active', label: 'Aktif digunakan', type: 'checkbox', default: true }], [o])
  const remove = async (url, body) => { if (await confirmAction({ title: 'Arsipkan butir ini?', body, action: 'Arsipkan', danger: true })) act('delete', url) }
  return (
    <>
      {manage && <Button variant="primary" icon={Plus} className="mb-4" onClick={() => setDialog({ title: 'Tambah instrumen', fields, url: '/accreditation/schemes' })}>Tambah instrumen</Button>}
      <Async query={query}>{({ data }) => <div className="space-y-5">{data.map((s) => (
        <section key={s.id} className="panel">
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3"><div className="flex-1"><h2 className="font-bold">{s.name}</h2><p className="text-xs text-muted">{s.agency} · versi {s.version}</p></div><StatusBadge value={s.is_active ? 'active' : 'inactive'} />{manage && <><Button small onClick={() => setDialog({ title: 'Ubah instrumen', fields, values: s, method: 'put', url: `/accreditation/schemes/${s.id}` })}>Ubah</Button><Button small icon={Plus} onClick={() => setDialog({ title: 'Tambah kriteria', fields: NODE, url: `/accreditation/schemes/${s.id}/criteria` })}>Kriteria</Button><IconButton icon={Trash2} label={`Arsipkan ${s.name}`} onClick={() => remove(`/accreditation/schemes/${s.id}`, s.name)} /></>}</div>
          <ul className="divide-y divide-line">{s.criteria.map((c) => <li key={c.id} className="px-4 py-3"><div className="flex items-center gap-2"><p className="flex-1 font-semibold">{c.parent_id && '↳ '}{c.code} {c.name}</p>{manage && <><Button small variant="ghost" onClick={() => setDialog({ title: 'Tambah subkriteria', fields: NODE, url: `/accreditation/schemes/${s.id}/criteria`, transform: (v) => ({ ...v, parent_id: c.id }) })}>+ Subkriteria</Button><Button small variant="ghost" onClick={() => setDialog({ title: 'Tambah elemen', fields: ELEMENT, url: `/accreditation/criteria/${c.id}/elements` })}>+ Elemen</Button><IconButton icon={Pencil} label={`Ubah ${c.code}`} onClick={() => setDialog({ title: 'Ubah kriteria', fields: NODE, values: c, method: 'put', url: `/accreditation/criteria/${c.id}` })} /><IconButton icon={Trash2} label={`Arsipkan ${c.code}`} onClick={() => remove(`/accreditation/criteria/${c.id}`, `${c.code} ${c.name}`)} /></>}</div><ul className="mt-1 text-muted">{c.elements.map((e) => <li key={e.id} className="flex items-center gap-1 pl-4"><span className="flex-1 py-0.5">{e.code} {e.name}</span>{manage && <><IconButton icon={Pencil} label={`Ubah ${e.code}`} onClick={() => setDialog({ title: 'Ubah elemen', fields: ELEMENT, values: e, method: 'put', url: `/accreditation/elements/${e.id}` })} /><IconButton icon={Trash2} label={`Arsipkan ${e.code}`} onClick={() => remove(`/accreditation/elements/${e.id}`, `${e.code} ${e.name}`)} /></>}</li>)}</ul></li>)}</ul>
        </section>))}{!data.length && <div className="panel"><Empty title="Belum ada instrumen">Super Admin dapat menambahkan instrumen sesuai ketentuan lembaga akreditasi.</Empty></div>}</div>}</Async>
      {dialog && <FormDialog {...dialog} onClose={() => setDialog(null)} />}
    </>
  )
}
