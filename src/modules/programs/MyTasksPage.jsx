import { useState } from 'react'
import { Link } from 'react-router'
import { Async, Button, Empty, PageHeader, Progress, StatusBadge } from '@/components/ui'
import { DataTable } from '@/components/tables/DataTable'
import { useGet } from '@/hooks/useApi'
import { cx, date, today } from '@/utils/format'
import { ProgressDialog } from './ProgramDetailPage'

const RUNNING = ['approved', 'not_started', 'in_progress', 'late', 'completed']

export default function MyTasksPage() {
  const query = useGet('/my-tasks')
  const [task, setTask] = useState(null)
  return (
    <>
      <PageHeader title="Tugas saya" description="Tugas program kerja yang ditugaskan kepada Anda. Kendala yang dicatat terlihat oleh pengelola program." />
      <Async query={query}>{({ data }) => <DataTable rows={data} empty={<Empty title="Belum ada tugas">Anda akan menerima notifikasi saat Kaprodi memberikan tugas.</Empty>} columns={[
        { key: 'title', label: 'Tugas', render: (t) => <div><p className="font-semibold">{t.title}</p><Link className="link text-xs" to={`/programs/${t.program_id}`}>{t.program?.name}</Link></div> },
        { key: 'due', label: 'Deadline', render: (t) => <span className={cx(t.status !== 'done' && t.due_date < today() && 'font-semibold text-red-700')}>{date(t.due_date)}</span> },
        { key: 'progress', label: 'Progres', render: (t) => <Progress value={t.progress} className="w-28 sm:w-36" /> },
        { key: 'status', label: 'Status', render: (t) => <StatusBadge value={t.status} /> },
        { key: 'act', label: '', align: 'right', render: (t) => RUNNING.includes(t.program?.status) ? <Button small onClick={() => setTask(t)}>Perbarui</Button> : <span className="text-xs text-muted">Program belum aktif</span> },
      ]} />}</Async>
      {task && <ProgressDialog program={{ id: task.program_id }} task={task} onClose={() => setTask(null)} />}
    </>
  )
}
