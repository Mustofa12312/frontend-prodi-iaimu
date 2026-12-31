import { useMemo, useState } from 'react'
import { Async, Button, Facts, PageHeader, Panel, StatusBadge, Tabs } from '@/components/ui'
import { Cell, useListState } from '@/components/tables/DataTable'
import { CrudTable } from '@/components/tables/CrudTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useOptions } from '@/components/unitFields'
import { SEMESTERS, SUBJECT, roleName, toOptions } from '@/constants/labels'
import { useAction, useGet } from '@/hooks/useApi'
import { cx, date, rupiah, semesterName } from '@/utils/format'

const TABS = [['general', 'Umum'], ['periods', 'Periode'], ['workflows', 'Alur persetujuan'], ['categories', 'Kategori program'], ['fields', 'Bidang'], ['positions', 'Jabatan'], ['documents', 'Kategori dokumen']]
const PERIOD = [{ name: 'name', label: 'Nama periode', required: true, span: 2 }, { name: 'year', label: 'Tahun akademik', type: 'number', required: true }, { name: 'semester', label: 'Semester', type: 'select', required: true, options: SEMESTERS }, { name: 'starts_at', label: 'Mulai', type: 'date', required: true }, { name: 'ends_at', label: 'Selesai', type: 'date', required: true }, { name: 'report_opens_at', label: 'Pelaporan dibuka', type: 'date' }, { name: 'report_due_at', label: 'Batas pelaporan', type: 'date' }, { name: 'is_active', label: 'Periode aktif', type: 'checkbox' }]
const LEVELS = { institution: 'Institusi', faculty: 'Fakultas', study_program: 'Program studi', unit: 'Unit kerja' }
const POSITION = [{ name: 'name', label: 'Nama jabatan', required: true }, { name: 'level', label: 'Tingkat', type: 'select', required: true, options: toOptions(LEVELS) }]
const FIELD = [{ name: 'code', label: 'Kode', required: true }, { name: 'name', label: 'Nama bidang', required: true }, { name: 'description', label: 'Cakupan', type: 'textarea' }]
const NAME = [{ name: 'name', label: 'Nama', required: true, span: 2 }]
const name = (label) => ({ key: 'name', label, sort: 'name', render: (r) => <Cell title={r.name} sub={r.code} /> })

export default function SettingsPage() {
  const [state, set] = useListState()
  const tab = state.tab ?? 'general'
  const o = useOptions()
  const roles = useGet('/roles').data?.data
  const parents = useGet('/lookups').data?.data.program_categories.filter((c) => !c.parent_id)
  const category = useMemo(() => [{ name: 'name', label: 'Nama kategori', required: true, span: 2 }, { name: 'field_id', label: 'Bidang', type: 'select', required: true, options: o.fields, hint: 'Menentukan Wakil Rektor yang memantau.' }, { name: 'parent_id', label: 'Induk (subkategori)', type: 'select', options: parents?.map((p) => ({ value: p.id, label: p.name })) }], [o, parents])
  const workflow = useMemo(() => [
    { name: 'name', label: 'Nama alur', required: true }, { name: 'subject_type', label: 'Jenis pengajuan', type: 'select', required: true, options: ['program', 'budget', 'report', 'document', 'event', 'target_change'].map((v) => ({ value: v, label: SUBJECT[v] })) }, { name: 'min_amount', label: 'Nilai minimum (Rp)', type: 'money', min: 0 }, { name: 'max_amount', label: 'Nilai maksimum (Rp)', type: 'money', min: 0 },
    { name: 'faculty_id', label: 'Khusus fakultas', type: 'select', options: o.faculties, placeholder: 'Semua fakultas' }, { name: 'priority', label: 'Prioritas', type: 'number', default: 0, required: true, hint: 'Angka lebih besar dipilih lebih dulu.' }, { name: 'is_active', label: 'Aktif', type: 'checkbox', default: true },
    { name: 'steps', label: 'Langkah', type: 'rows', required: true, fields: [{ name: 'name', label: 'Nama langkah', required: true }, { name: 'role_name', label: 'Disetujui oleh', type: 'select', required: true, options: roles?.map((r) => ({ value: r.name, label: roleName(r.name) })) }] },
  ], [o, roles])
  const props = { manage: true }
  return (
    <>
      <PageHeader title="Pengaturan sistem" />
      <Tabs value={tab} onChange={(v) => set({ tab: v, search: '', sort: '' })} tabs={TABS.map(([value, label]) => ({ value, label }))} />
      {tab === 'general' && <General />}
      {tab === 'periods' && <CrudTable {...props} url="/academic-periods" noun="periode" fields={PERIOD} columns={[name('Periode'), { key: 's', label: 'Semester', render: (p) => `${semesterName(p.semester)} ${p.year}` }, { key: 'range', label: 'Rentang', render: (p) => `${date(p.starts_at)} – ${date(p.ends_at)}` }, { key: 'due', label: 'Batas laporan', render: (p) => date(p.report_due_at) }, { key: 'a', label: 'Status', render: (p) => <StatusBadge value={p.is_active ? 'active' : 'inactive'} /> }]} />}
      {tab === 'workflows' && <CrudTable {...props} url="/workflows" noun="alur" fields={workflow} columns={[{ key: 'name', label: 'Alur', render: (w) => <Cell title={w.name} sub={w.faculty?.name ?? 'Semua fakultas'} /> }, { key: 'type', label: 'Pengajuan', render: (w) => SUBJECT[w.subject_type] }, { key: 'amount', label: 'Nilai', render: (w) => (w.min_amount || w.max_amount ? `${w.min_amount ? rupiah(w.min_amount) : 'Rp0'} – ${w.max_amount ? rupiah(w.max_amount) : 'tanpa batas'}` : 'Semua') }, { key: 'steps', label: 'Langkah', render: (w) => w.steps.map((s) => roleName(s.role_name)).join(' → ') }, { key: 'a', label: 'Status', render: (w) => <StatusBadge value={w.is_active ? 'active' : 'inactive'} /> }]} />}
      {tab === 'categories' && <CrudTable {...props} url="/program-categories" noun="kategori" fields={category} columns={[name('Kategori'), { key: 'parent', label: 'Induk', render: (c) => c.parent?.name ?? '–' }, { key: 'field', label: 'Bidang', render: (c) => c.field?.name ?? '–' }]} />}
      {tab === 'fields' && <CrudTable {...props} url="/fields" noun="bidang" fields={FIELD} columns={[name('Bidang'), { key: 'description', label: 'Cakupan' }]} />}
      {tab === 'positions' && <CrudTable {...props} url="/positions" noun="jabatan" fields={POSITION} columns={[name('Jabatan'), { key: 'level', label: 'Tingkat', render: (p) => LEVELS[p.level] }]} />}
      {tab === 'documents' && <CrudTable {...props} url="/document-categories" noun="kategori dokumen" fields={NAME} columns={[name('Kategori')]} />}
    </>
  )
}

const INSTITUTION = [{ name: 'name', label: 'Nama institusi', required: true, span: 2 }, { name: 'short_name', label: 'Nama singkat' }, { name: 'email', label: 'Email' }, { name: 'phone', label: 'Telepon' }, { name: 'website', label: 'Situs web' }, { name: 'address', label: 'Alamat', type: 'textarea', rows: 2 }]

function General() {
  const settings = useGet('/settings')
  const institution = useGet('/institutions').data?.data[0]
  const [open, setOpen] = useState(false)
  return (
    <div className="grid max-w-5xl items-start gap-5 lg:grid-cols-2">
      <Panel title="Identitas institusi" actions={<Button small disabled={!institution} onClick={() => setOpen(true)}>Ubah</Button>}>
        <Facts columns="sm:grid-cols-2" items={[['Nama resmi', institution?.name], ['Nama singkat', institution?.short_name], ['Email', institution?.email], ['Telepon', institution?.phone], ['Situs web', institution?.website], ['Alamat', institution?.address ?? 'Belum diisi (dipakai pada kop laporan)']]} />
      </Panel>
      <Async query={settings}>{({ data }) => <SettingsForm key={JSON.stringify(data)} data={data} />}</Async>
      {open && <FormDialog title="Identitas institusi" fields={INSTITUTION} values={institution} method="put" url={`/institutions/${institution.id}`} onClose={() => setOpen(false)} />}
    </div>
  )
}

function SettingsForm({ data }) {
  const act = useAction()
  const [form, setForm] = useState(data)
  const total = Object.values(form.performance_weights).reduce((s, v) => s + Number(v), 0)
  const { performance_weights, reminder_days, report_introduction, report_closing } = form
  const save = (e) => { e.preventDefault(); act('put', '/settings', { performance_weights, reminder_days, report_introduction, report_closing }, { success: 'Pengaturan disimpan.' }) }
  return (
    <form onSubmit={save} className="lg:row-span-2"><Panel title="Penilaian, pengingat, dan laporan" actions={<Button type="submit" small variant="primary" disabled={total !== 100}>Simpan</Button>}>
      <fieldset><legend className="mb-2 font-semibold">Bobot penilaian kinerja (%)</legend>{Object.entries(data.weight_labels).map(([k, label]) => <label key={k} className="flex items-center justify-between gap-4 py-1">{label}<input type="number" min="0" max="100" className="input w-24 text-right" value={performance_weights[k]} onChange={(e) => setForm({ ...form, performance_weights: { ...performance_weights, [k]: Number(e.target.value) } })} /></label>)}<p className={cx('mt-1 text-right font-semibold', total !== 100 && 'text-red-700')}>Total {total}%{total !== 100 && ', harus 100%'}</p></fieldset>
      <label className="mt-4 flex items-center justify-between gap-4 font-semibold">Pengingat deadline (hari sebelumnya)<input type="number" min="1" max="60" className="input w-24 text-right" value={reminder_days} onChange={(e) => setForm({ ...form, reminder_days: Number(e.target.value) })} /></label>
      {[['report_introduction', 'Template pengantar laporan'], ['report_closing', 'Template penutup laporan']].map(([k, label]) => <label key={k} className="mt-4 block"><span className="mb-1 block font-semibold">{label}</span><textarea rows={3} className="input" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>)}
    </Panel></form>
  )
}
