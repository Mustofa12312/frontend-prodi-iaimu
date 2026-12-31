import { useMemo, useRef, useState } from 'react'
import { Trash2, Upload } from 'lucide-react'
import { Async, Button, Facts, PageHeader, Panel, StatusBadge, Tabs } from '@/components/ui'
import { Letterhead } from '@/components/Letterhead'
import { Cell, useListState } from '@/components/tables/DataTable'
import { CrudTable } from '@/components/tables/CrudTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useOptions } from '@/components/unitFields'
import { ROLE, SEMESTERS, SUBJECT, roleName, toOptions } from '@/constants/labels'
import { useAction, useGet } from '@/hooks/useApi'
import { toFormData } from '@/services/api'
import { confirmAction } from '@/stores/feedback'
import { cx, date, rupiah, semesterName } from '@/utils/format'

const TABS = [
  ['general', 'Umum'],
  ['letterhead', 'Kop surat'],
  ['periods', 'Periode'],
  ['workflows', 'Alur persetujuan'],
  ['categories', 'Kategori program'],
  ['fields', 'Bidang'],
  ['positions', 'Jabatan'],
  ['documents', 'Kategori dokumen'],
]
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
      {tab === 'letterhead' && <LetterheadTab />}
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

function LetterheadTab() {
  const query = useGet('/letterhead')
  return <Async query={query}>{({ data }) => <LetterheadEditor key={JSON.stringify(data)} initial={data} />}</Async>
}

const ROLE_SAMPLE_UNIT = {
  super_admin: '',
  rektor: '',
  wakil_rektor: 'Bidang Akademik',
  dekan: 'Fakultas Syariah',
  kaprodi: 'Program Studi Hukum Keluarga Islam',
  operator: 'Program Studi Hukum Keluarga Islam',
  auditor: 'Lembaga Penjaminan Mutu',
}

function LetterheadEditor({ initial }) {
  const act = useAction()
  const o = useOptions()
  const logoRef = useRef(null)
  const [form, setForm] = useState({
    parent_organization: initial.parent_organization ?? '',
    institution_title: initial.institution_title ?? '',
    address_line: initial.address_line ?? '',
    contact_line: initial.contact_line ?? '',
    footer_note: initial.footer_note ?? '',
    logo_position: initial.logo_position ?? 'left',
    border_style: initial.border_style ?? 'double',
    accent_color: initial.accent_color ?? '#12305c',
    uppercase_title: Boolean(initial.uppercase_title ?? true),
    show_unit_subhead: Boolean(initial.show_unit_subhead ?? true),
    role_subtitles: initial.role_subtitles ?? {},
  })
  const [previewRole, setPreviewRole] = useState('dekan')
  const [previewUnit, setPreviewUnit] = useState(o.faculties[0]?.label ?? ROLE_SAMPLE_UNIT.dekan)

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setRoleSubtitle = (r, v) => setForm((f) => ({ ...f, role_subtitles: { ...f.role_subtitles, [r]: v } }))

  const pickRole = (role) => {
    setPreviewRole(role)
    if (role === 'dekan') setPreviewUnit(o.faculties[0]?.label ?? ROLE_SAMPLE_UNIT.dekan)
    else if (role === 'kaprodi' || role === 'operator') setPreviewUnit(o.studyPrograms[0]?.label ?? ROLE_SAMPLE_UNIT[role])
    else if (role === 'wakil_rektor') setPreviewUnit(o.fields[0]?.label ? `Bidang ${o.fields[0].label}` : ROLE_SAMPLE_UNIT.wakil_rektor)
    else setPreviewUnit(ROLE_SAMPLE_UNIT[role] ?? '')
  }

  const previewData = useMemo(() => {
    const rawTitle = form.institution_title.trim() || initial.resolved_title || 'INSTITUT AGAMA ISLAM MIFTAHUL ULUM PAMEKASAN'
    const resolvedTitle = form.uppercase_title ? rawTitle.toUpperCase() : rawTitle
    const roleSub = (form.role_subtitles[previewRole] ?? '').trim()
    const unit = form.show_unit_subhead && previewUnit.trim() && previewUnit.trim() !== 'Institusi' ? previewUnit.trim() : ''
    let sub = roleSub || unit
    if (roleSub && unit) sub = unit.toLowerCase().includes(roleSub.toLowerCase()) ? unit : `${roleSub} — ${unit}`
    if (form.uppercase_title && sub) sub = sub.toUpperCase()
    return {
      ...form,
      logo_data_uri: initial.logo_data_uri,
      resolved_title: resolvedTitle,
      resolved_subhead: sub,
      resolved_address: form.address_line.trim() || initial.resolved_address,
      resolved_contact: form.contact_line.trim() || initial.resolved_contact,
    }
  }, [form, initial, previewRole, previewUnit])

  const save = (e) => {
    e.preventDefault()
    act('put', '/letterhead', form, { success: 'Pengaturan kop surat disimpan.' })
  }

  const uploadLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    await act('post', '/letterhead/logo', toFormData({ logo: file }), { success: 'Logo kop surat diperbarui.' })
    if (logoRef.current) logoRef.current.value = ''
  }

  const removeLogo = async () => {
    if (await confirmAction({ title: 'Hapus logo kop surat?', action: 'Hapus', danger: true })) {
      act('delete', '/letterhead/logo', null, { success: 'Logo dihapus.' })
    }
  }

  return (
    <div className="grid max-w-6xl items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <form onSubmit={save} className="space-y-5">
        <Panel title="Kop surat terpadu" actions={<Button type="submit" small variant="primary">Simpan kop surat</Button>}>
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">Logo institusi</p>
              <div className="flex flex-wrap items-center gap-3">
                {initial.logo_data_uri ? (
                  <img src={initial.logo_data_uri} alt="Logo kop" className="h-12 w-12 rounded-[10px] border border-line bg-surface-low object-contain p-1" />
                ) : (
                  <div className="grid h-12 w-12 place-items-center rounded-[10px] border border-dashed border-line text-xs text-muted">Logo</div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-3.5 py-2 text-[13px] font-medium text-ink shadow-xs ring-1 ring-line hover:bg-surface-container">
                  <Upload size={15} />
                  {initial.logo_data_uri ? 'Ganti logo' : 'Unggah logo'}
                  <input ref={logoRef} type="file" accept="image/png,image/jpeg" className="sr-only" onChange={uploadLogo} />
                </label>
                {initial.logo_data_uri && (
                  <Button small icon={Trash2} onClick={removeLogo}>Hapus</Button>
                )}
              </div>
              <p className="mt-1 text-xs text-muted">Format PNG atau JPG, maksimal 2 MB. Dipakai seragam di laporan PDF, AMI, instruksi, dan pratinjau web.</p>
            </div>

            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">Lembaga / yayasan naungan (opsional)</span>
              <input className="input" placeholder="Mis. YAYASAN MIFTAHUL ULUM PAMEKASAN" value={form.parent_organization} onChange={(e) => setField('parent_organization', e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">Nama institusi di kop</span>
              <input className="input" placeholder="Kosongkan untuk memakai nama institusi dari Pengaturan Umum" value={form.institution_title} onChange={(e) => setField('institution_title', e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">Baris alamat</span>
              <input className="input" placeholder="Kosongkan untuk memakai alamat dari Identitas Institusi" value={form.address_line} onChange={(e) => setField('address_line', e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">Baris kontak (telepon, email, situs)</span>
              <input className="input" placeholder="Kosongkan untuk menggabungkan kontak dari Identitas Institusi" value={form.contact_line} onChange={(e) => setField('contact_line', e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-ink">Catatan kaki dokumen resmi</span>
              <input className="input" value={form.footer_note} onChange={(e) => setField('footer_note', e.target.value)} />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-ink">Posisi logo</span>
                <select className="input" value={form.logo_position} onChange={(e) => setField('logo_position', e.target.value)}>
                  <option value="left">Kiri (standar)</option>
                  <option value="center">Tengah (atas)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-ink">Garis kop</span>
                <select className="input" value={form.border_style} onChange={(e) => setField('border_style', e.target.value)}>
                  <option value="double">Ganda resmi</option>
                  <option value="single">Tunggal</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-ink">Warna aksen</span>
                <div className="flex items-center gap-2">
                  <input type="color" className="h-9.5 w-11 cursor-pointer rounded-[10px] border border-line bg-white p-1" value={form.accent_color} onChange={(e) => setField('accent_color', e.target.value)} />
                  <input className="input font-mono text-xs" value={form.accent_color} onChange={(e) => setField('accent_color', e.target.value)} />
                </div>
              </label>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="flex items-center gap-2 text-[13px] font-medium text-ink">
                <input type="checkbox" className="size-4 accent-apple-blue" checked={form.uppercase_title} onChange={(e) => setField('uppercase_title', e.target.checked)} />
                Judul huruf kapital
              </label>
              <label className="flex items-center gap-2 text-[13px] font-medium text-ink">
                <input type="checkbox" className="size-4 accent-apple-blue" checked={form.show_unit_subhead} onChange={(e) => setField('show_unit_subhead', e.target.checked)} />
                Tampilkan unit/fakultas/prodi otomatis
              </label>
            </div>
          </div>
        </Panel>

        <Panel title="Sub-kop tiap role">
          <p className="mb-3 text-xs text-muted">Menyeragamkan baris identitas jabatan/unit di bawah nama kampus saat dokumen diterbitkan oleh tiap role.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.keys(ROLE).map((r) => (
              <label key={r} className="block">
                <span className="mb-1 block text-xs font-medium text-muted">{roleName(r)}</span>
                <input
                  className="input"
                  placeholder="Kosongkan bila tanpa label role"
                  value={form.role_subtitles[r] ?? ''}
                  onChange={(e) => setRoleSubtitle(r, e.target.value)}
                />
              </label>
            ))}
          </div>
        </Panel>
      </form>

      <div className="space-y-4 xl:sticky xl:top-20">
        <Panel title="Pratinjau kop surat">
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Simulasi role penerbit</span>
              <select className="input" value={previewRole} onChange={(e) => pickRole(e.target.value)}>
                {Object.keys(ROLE).map((r) => <option key={r} value={r}>{roleName(r)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Simulasi unit / fakultas / prodi</span>
              <input className="input" value={previewUnit} onChange={(e) => setPreviewUnit(e.target.value)} placeholder="Kosong = tingkat institusi" />
            </label>
          </div>
          <div className="rounded-[12px] border border-line bg-white p-4 shadow-xs sm:p-6">
            <Letterhead data={previewData} />
            <div className="space-y-2 text-xs text-muted">
              <p className="font-semibold text-ink">CONTOH DOKUMEN RESMI</p>
              <p>Nomor: LAP/DEMO/2026/001</p>
              <div className="h-2.5 w-full rounded bg-surface-container" />
              <div className="h-2.5 w-5/6 rounded bg-surface-container" />
              <div className="h-2.5 w-2/3 rounded bg-surface-container" />
            </div>
            {form.footer_note && (
              <p className="mt-6 border-t border-line pt-2 text-[11px] text-muted">{form.footer_note}</p>
            )}
          </div>
        </Panel>
      </div>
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
      <fieldset><legend className="mb-2 font-semibold">Bobot penilaian kinerja (%)</legend>{Object.entries(data.weight_labels).map(([k, label]) => <label key={k} className="flex items-center justify-between gap-4 py-1"><span className="min-w-0">{label}</span><input type="number" min="0" max="100" className="input w-20 shrink-0 text-right sm:w-24" value={performance_weights[k]} onChange={(e) => setForm({ ...form, performance_weights: { ...performance_weights, [k]: Number(e.target.value) } })} /></label>)}<p className={cx('mt-1 text-right font-semibold', total !== 100 && 'text-red-700')}>Total {total}%{total !== 100 && ', harus 100%'}</p></fieldset>
      <label className="mt-4 flex items-center justify-between gap-4 font-semibold"><span className="min-w-0">Pengingat deadline (hari sebelumnya)</span><input type="number" min="1" max="60" className="input w-20 shrink-0 text-right sm:w-24" value={reminder_days} onChange={(e) => setForm({ ...form, reminder_days: Number(e.target.value) })} /></label>
      {[['report_introduction', 'Template pengantar laporan'], ['report_closing', 'Template penutup laporan']].map(([k, label]) => <label key={k} className="mt-4 block"><span className="mb-1 block font-semibold">{label}</span><textarea rows={3} className="input" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>)}
    </Panel></form>
  )
}
