import { useState } from 'react'
import { Async, Button, Notice, PageHeader, Panel } from '@/components/ui'
import { FormDialog } from '@/components/forms/FormDialog'
import { roleName } from '@/constants/labels'
import { useAction, useGet } from '@/hooks/useApi'
import { cx } from '@/utils/format'

const MODULE = { scope: 'Cakupan data', dashboard: 'Dashboard', organization: 'Struktur organisasi', users: 'Pengguna', roles: 'Hak akses', settings: 'Pengaturan', workflows: 'Alur persetujuan', programs: 'Program kerja', budgets: 'Anggaran', evaluations: 'Evaluasi dan kinerja', indicators: 'Indikator', strategic: 'Rencana strategis', events: 'Agenda', follow_ups: 'Tindak lanjut', accreditation: 'Akreditasi', quality_audits: 'Audit mutu', reports: 'Laporan', approvals: 'Persetujuan', instructions: 'Instruksi', decisions: 'Keputusan pimpinan', documents: 'Dokumen', comments: 'Diskusi', audit: 'Riwayat aktivitas' }
const ACTION = { view: 'Lihat', manage: 'Kelola', progress: 'Perbarui progres', realize: 'Input realisasi', target: 'Tetapkan target', validate: 'Validasi', verify: 'Verifikasi', upload: 'Unggah', publish: 'Bagikan ke institusi', template: 'Kelola instrumen', plan: 'Rencanakan', conduct: 'Laksanakan audit', act: 'Beri keputusan', create: 'Buat', forward: 'Disposisi', global: 'Lihat semua unit', manage_all: 'Kelola semua unit', assigned_only: 'Hanya data yang ditugaskan' }
const NEW = [{ name: 'name', label: 'Nama role', required: true, span: 2, hint: 'Huruf kecil, angka, dan garis bawah. Contoh: kepala_lpm' }]

export default function RolesPage() {
  const query = useGet('/roles')
  const [chosen, setChosen] = useState('rektor')
  const [open, setOpen] = useState(false)
  return (
    <>
      <PageHeader title="Hak akses" description="Perubahan berlaku langsung pada permintaan berikutnya dan tercatat di riwayat aktivitas." actions={<Button onClick={() => setOpen(true)}>Tambah role</Button>} />
      <Async query={query}>{({ data, permissions }) => { const role = data.find((r) => r.name === chosen) ?? data[0]; return (
        <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <ul className="panel flex flex-wrap gap-1 p-2 lg:block lg:space-y-0.5">{data.map((r) => <li key={r.id}><button type="button" aria-pressed={r.id === role.id} onClick={() => setChosen(r.name)} className={cx('flex items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium capitalize transition-colors lg:w-full', r.id === role.id ? 'bg-primary-tint text-primary-text' : 'text-ink hover:bg-surface-container')}>{roleName(r.name)}<span className="tabular-nums opacity-70">{r.users_count}</span></button></li>)}</ul>
          <Editor key={`${role.id}-${role.permissions.length}`} role={role} permissions={permissions} />
        </div>) }}</Async>
      {open && <FormDialog title="Tambah role" fields={NEW} url="/roles" onSaved={(r) => setChosen(r.data.name)} onClose={() => setOpen(false)} />}
    </>
  )
}

function Editor({ role, permissions }) {
  const act = useAction()
  const [selected, setSelected] = useState(() => new Set(role.permissions))
  const locked = role.name === 'super_admin'
  const dirty = selected.size !== role.permissions.length || role.permissions.some((p) => !selected.has(p))
  const groups = Object.groupBy(permissions, (p) => p.split('.')[0])
  const toggle = (p) => { const next = new Set(selected); if (!next.delete(p)) next.add(p); setSelected(next) }
  return (
    <Panel title={`Izin ${roleName(role.name)}`} actions={!locked && <Button small variant="primary" disabled={!dirty} onClick={() => act('put', `/roles/${role.id}`, { permissions: [...selected] }, { success: 'Hak akses diperbarui.' })}>Simpan</Button>}>
      {locked && <div className="mb-4"><Notice>Hak akses Super Admin dikunci agar sistem selalu memiliki pengelola.</Notice></div>}
      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">{Object.entries(groups).sort(([a], [b]) => (a === 'scope' ? -1 : b === 'scope' ? 1 : 0)).map(([g, list]) => <fieldset key={g}><legend className="mb-1.5 font-semibold text-ink">{MODULE[g] ?? g}</legend>{list.map((p) => <label key={p} className="flex items-center gap-2.5 py-1 text-[13px]"><input type="checkbox" className="size-4 accent-apple-blue" disabled={locked} checked={selected.has(p)} onChange={() => toggle(p)} />{ACTION[p.split('.')[1]] ?? p}</label>)}</fieldset>)}</div>
    </Panel>
  )
}
