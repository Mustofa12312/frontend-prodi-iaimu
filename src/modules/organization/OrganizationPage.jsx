import { useMemo } from 'react'
import { PageHeader, StatusBadge, Tabs } from '@/components/ui'
import { Cell, useListState } from '@/components/tables/DataTable'
import { CrudTable } from '@/components/tables/CrudTable'
import { useOptions } from '@/components/unitFields'
import { useCan } from '@/hooks/useApi'
import { date } from '@/utils/format'

const ACTIVE = { name: 'is_active', label: 'Aktif', type: 'checkbox', default: true }
const BASIC = [{ name: 'code', label: 'Kode', required: true }, { name: 'name', label: 'Nama', required: true }, { name: 'description', label: 'Keterangan', type: 'textarea' }, ACTIVE]
const status = { key: 'active', label: 'Status', render: (r) => <StatusBadge value={r.is_active ? 'active' : 'inactive'} /> }

export default function OrganizationPage() {
  const [state, set] = useListState()
  const can = useCan()
  const o = useOptions()
  const tab = state.tab ?? 'study-programs'
  const prodi = useMemo(() => [
    { name: 'faculty_id', label: 'Fakultas', type: 'select', required: true, options: o.faculties }, { name: 'code', label: 'Kode', required: true }, { name: 'name', label: 'Nama program studi', required: true }, { name: 'degree', label: 'Jenjang', type: 'select', required: true, default: 'S1', options: ['D3', 'D4', 'S1', 'S2', 'S3', 'Profesi'].map((v) => ({ value: v, label: v })) },
    { name: 'accreditation_grade', label: 'Peringkat akreditasi' }, { name: 'accreditation_expires_at', label: 'Akreditasi berlaku sampai', type: 'date' }, ACTIVE,
  ], [o])
  return (
    <>
      <PageHeader title="Struktur organisasi" description="Unit yang diarsipkan tetap tercantum pada data historisnya." />
      <Tabs value={tab} onChange={(v) => set({ tab: v, search: '', faculty_id: '', sort: '' })} tabs={[{ value: 'study-programs', label: 'Program studi' }, { value: 'faculties', label: 'Fakultas' }, { value: 'units', label: 'Unit kerja' }]} />
      {tab === 'study-programs' && <CrudTable key={tab} url="/study-programs" noun="program studi" manage={can('organization.manage')} fields={prodi} filters={[o.faculties.length > 1 && { name: 'faculty_id', label: 'Semua fakultas', options: o.faculties }]} columns={[{ key: 'name', label: 'Program studi', sort: 'name', render: (r) => <Cell title={`${r.name} (${r.degree})`} sub={r.code} /> }, { key: 'faculty', label: 'Fakultas', render: (r) => r.faculty?.name }, { key: 'acc', label: 'Akreditasi', render: (r) => <Cell title={r.accreditation_grade ?? 'Belum tercatat'} sub={r.accreditation_expires_at && `s.d. ${date(r.accreditation_expires_at)}`} /> }, status]} />}
      {tab === 'faculties' && <CrudTable key={tab} url="/faculties" noun="fakultas" manage={can('organization.manage')} fields={BASIC} columns={[{ key: 'name', label: 'Fakultas', sort: 'name', render: (r) => <Cell title={r.name} sub={r.code} /> }, { key: 'count', label: 'Program studi', align: 'right', render: (r) => r.study_programs_count }, status]} />}
      {tab === 'units' && <CrudTable key={tab} url="/organizational-units" noun="unit kerja" manage={can('settings.manage')} fields={BASIC} columns={[{ key: 'name', label: 'Unit kerja', sort: 'name', render: (r) => <Cell title={r.name} sub={r.code} /> }, { key: 'description', label: 'Keterangan' }, status]} />}
    </>
  )
}
