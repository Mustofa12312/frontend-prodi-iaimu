import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { FileDown, Plus } from 'lucide-react'
import { Async, Button, Empty, IconButton, PageHeader, StatusBadge } from '@/components/ui'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useOptions, useUnitFilters } from '@/components/unitFields'
import { REPORT_TYPE, SEMESTERS, pick, toOptions } from '@/constants/labels'
import { useCan, useDownload, useGet, usePeriod } from '@/hooks/useApi'
import { useSession } from '@/stores/session'
import { date, semesterName, unitName } from '@/utils/format'

const DEFAULT_TYPE = { kaprodi: 'study_program', dekan: 'faculty', wakil_rektor: 'field', rektor: 'executive' }

export default function ReportsPage() {
  const [state, set] = useListState()
  const { year, semester } = usePeriod()
  const role = useSession((s) => s.user.primary_role)
  const can = useCan()
  const o = useOptions()
  const filters = useUnitFilters()
  const navigate = useNavigate()
  const download = useDownload()
  const query = useGet('/reports', { year, ...state })
  const [open, setOpen] = useState(false)
  const fields = useMemo(() => [
    { name: 'type', label: 'Jenis laporan', type: 'select', required: true, options: toOptions(REPORT_TYPE), default: DEFAULT_TYPE[role], span: 2 }, { name: 'title', label: 'Judul', hint: 'Kosongkan untuk judul standar.', span: 2 },
    { name: 'year', label: 'Tahun akademik', type: 'number', required: true, default: year }, { name: 'semester', label: 'Periode', type: 'select', required: true, default: semester || 'annual', options: [...SEMESTERS, { value: 'annual', label: 'Tahunan' }] },
    { name: 'faculty_id', label: 'Fakultas', type: 'select', options: o.faculties, required: (v) => v.type === 'faculty', default: role === 'dekan' ? o.faculties[0]?.value : undefined, when: (v) => !['executive', 'field'].includes(v.type) },
    { name: 'study_program_id', label: 'Program studi', type: 'select', options: (v) => o.programsOf(v.faculty_id), required: (v) => v.type === 'study_program', default: o.studyPrograms.length === 1 ? o.studyPrograms[0].value : undefined, when: (v) => !['faculty', 'executive', 'field'].includes(v.type) },
    { name: 'field_id', label: 'Bidang', type: 'select', required: true, options: o.fields, when: (v) => v.type === 'field' },
  ], [o, role, year, semester])
  return (
    <>
      <PageHeader title="Laporan" description="Data laporan diambil dari sistem; penyusun melengkapi narasi lalu mengirimkannya untuk disahkan." actions={can('reports.manage') && <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>Buat laporan</Button>} />
      <FilterBar state={state} set={set} filters={[{ name: 'type', label: 'Semua jenis', options: toOptions(REPORT_TYPE) }, { name: 'semester', label: 'Semua periode', options: [...SEMESTERS, { value: 'annual', label: 'Tahunan' }] }, { name: 'status', label: 'Semua status', options: pick(['draft', 'pending', 'revision', 'approved', 'rejected']) }, ...filters(state)]} />
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => navigate(`/reports/${r.id}`)} empty={<Empty title="Belum ada laporan">Laporan prodi, fakultas, bidang, dan institusi untuk tahun {year} akan tampil di sini.</Empty>} columns={[
        { key: 'title', label: 'Laporan', sort: 'title', render: (r) => <Cell title={r.title} sub={`${r.number} · ${unitName(r)}`} /> }, { key: 'period', label: 'Periode', render: (r) => `${semesterName(r.semester)} ${r.year}` }, { key: 'creator', label: 'Penyusun', render: (r) => r.creator?.name }, { key: 'submitted', label: 'Dikirim', render: (r) => date(r.submitted_at) },
        { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> }, { key: 'pdf', label: '', align: 'right', render: (r) => <IconButton icon={FileDown} label={`Unduh PDF ${r.title}`} onClick={() => download(`/reports/${r.id}/export`, { format: 'pdf' })} /> },
      ]} />}</Async>
      {open && <FormDialog title="Buat laporan" fields={fields} url="/reports" submitLabel="Buat dan ambil data" success="Laporan dibuat dari data sistem." onSaved={(r) => navigate(`/reports/${r.data.id}`)} onClose={() => setOpen(false)} />}
    </>
  )
}
