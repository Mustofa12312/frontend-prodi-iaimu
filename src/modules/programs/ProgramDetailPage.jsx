import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Ban, Copy, Pencil, Plus, Send, Trash2 } from 'lucide-react'
import { Async, Button, Empty, Facts, IconButton, Notice, PageHeader, Panel, Progress, StatusBadge, Tabs } from '@/components/ui'
import { FormDialog } from '@/components/forms/FormDialog'
import { Discussion } from '@/components/Discussion'
import { Attachments } from '@/components/Attachments'
import { ApprovalTimeline } from '@/components/ApprovalTimeline'
import { AuditTrail } from '@/components/AuditTrail'
import { SEMESTERS } from '@/constants/labels'
import { useAction, useGet } from '@/hooks/useApi'
import { useSession } from '@/stores/session'
import { confirmAction } from '@/stores/feedback'
import { date, dateTime, number, percent, rupiah, semesterName, unitName } from '@/utils/format'
import { programValues, useProgramFields } from './programFields'

const TASK_FIELDS = [
  { name: 'title', label: 'Tugas', required: true, span: 2 }, { name: 'description', label: 'Uraian', type: 'textarea' }, { name: 'assignee_id', label: 'Penanggung jawab', type: 'person', required: true },
  { name: 'due_date', label: 'Deadline', type: 'date', required: true }, { name: 'weight', label: 'Bobot', type: 'number', default: 1, min: 1, max: 100, required: true, hint: 'Pengaruh tugas terhadap progres program.' },
]
const COPY_FIELDS = [
  { name: 'name', label: 'Nama program', required: true, span: 2 }, { name: 'year', label: 'Tahun akademik', type: 'number', required: true }, { name: 'semester', label: 'Semester', type: 'select', options: SEMESTERS, required: true },
  { name: 'start_date', label: 'Tanggal mulai', type: 'date', required: true }, { name: 'end_date', label: 'Tanggal selesai', type: 'date', required: true }, { name: 'as_template', label: 'Simpan sebagai template', type: 'checkbox' },
]

export function ProgressDialog({ program, task, onClose }) {
  const fields = useMemo(() => [
    { name: 'progress', label: 'Progres (%)', type: 'number', required: true, min: 0, max: 100 },
    { name: 'note', label: 'Yang sudah dikerjakan', type: 'textarea', required: true }, { name: 'obstacle', label: 'Kendala', type: 'textarea', rows: 2 },
  ], [])
  return <FormDialog title={task ? `Progres: ${task.title}` : 'Perbarui progres program'} fields={fields} values={{ progress: task?.progress ?? program.progress }} url={`/programs/${program.id}/progress`} transform={(v) => ({ ...v, task_id: task?.id })} success="Progres diperbarui." onClose={onClose} />
}

export default function ProgramDetailPage() {
  const { id } = useParams()
  const query = useGet(`/programs/${id}`, undefined, { placeholderData: undefined })
  return <Async query={query}>{({ data, abilities }) => <Detail p={data} can={abilities} />}</Async>
}

function Detail({ p, can }) {
  const me = useSession((s) => s.user.id)
  const act = useAction()
  const navigate = useNavigate()
  const history = useGet(`/programs/${p.id}/history`).data?.data
  const [tab, setTab] = useState('tasks')
  const [dialog, setDialog] = useState(null)
  const locked = !['draft', 'revision'].includes(p.status)
  const fields = useProgramFields(locked)
  const lastReview = history?.approvals?.[0]?.approvals.findLast((a) => a.note && a.status === 'revision')

  const submit = async () => { const ok = await confirmAction({ title: 'Ajukan program kerja?', body: 'Program akan dikirim ke pejabat penyetuju dan tidak dapat diubah selama proses.', action: 'Ajukan', note: 'optional' }); if (ok) act('post', `/programs/${p.id}/submit`, ok, { success: 'Program diajukan.' }) }
  const cancel = async () => { const ok = await confirmAction({ title: 'Batalkan program?', body: 'Program yang dibatalkan tidak dapat diaktifkan kembali.', action: 'Batalkan program', danger: true, note: 'required', noteLabel: 'Alasan' }); if (ok) act('post', `/programs/${p.id}/cancel`, { reason: ok.note }, { success: 'Program dibatalkan.' }) }
  const remove = async () => { if (await confirmAction({ title: 'Arsipkan program ini?', body: p.name, action: 'Arsipkan', danger: true }) && await act('delete', `/programs/${p.id}`, null, { success: 'Program diarsipkan.' })) navigate('/programs') }
  const removeTask = async (t) => { if (await confirmAction({ title: 'Arsipkan tugas ini?', body: t.title, action: 'Arsipkan', danger: true })) act('delete', `/programs/${p.id}/tasks/${t.id}`) }
  const realized = p.budget?.realizations?.reduce((s, r) => s + r.amount, 0) ?? 0

  return (
    <>
      <PageHeader back={{ to: '/programs', label: 'Program kerja' }} title={p.name} description={<span className="flex flex-wrap items-center gap-2.5"><StatusBadge value={p.status} />{p.is_template && <strong>Template</strong>}<span>{p.code} · {unitName(p)}</span></span>}
        actions={<>
          {can.manage && <Button icon={Copy} onClick={() => setDialog('copy')}>Duplikasi</Button>}
          {can.manage && !['pending', 'cancelled'].includes(p.status) && <Button icon={Pencil} onClick={() => setDialog('edit')}>Ubah</Button>}
          {can.manage && ['draft', 'revision', 'cancelled'].includes(p.status) && <Button icon={Trash2} onClick={remove}>Arsipkan</Button>}
          {can.cancel && <Button icon={Ban} onClick={cancel}>Batalkan</Button>}
          {can.submit && !p.is_template && <Button variant="primary" icon={Send} onClick={submit}>Ajukan</Button>}
          {can.progress && !p.tasks.length && <Button variant="primary" onClick={() => setDialog('progress')}>Perbarui progres</Button>}
        </>} />
      {p.status === 'revision' && lastReview && <div className="mb-4"><Notice><strong>Catatan revisi dari {lastReview.actor?.name}:</strong> {lastReview.note}</Notice></div>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 xl:order-1">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'tasks', label: 'Tugas', count: p.tasks.length }, { value: 'targets', label: 'Target' }, { value: 'documents', label: 'Dokumen', count: p.documents.length }, { value: 'discussion', label: 'Diskusi' }, { value: 'progress', label: 'Riwayat progres' }, { value: 'approvals', label: 'Persetujuan' }, { value: 'audit', label: 'Perubahan data' }]} />
          <div className="panel p-4">
            {tab === 'tasks' && <>
              <ul className="divide-y divide-line">{p.tasks.map((t) => (
                <li key={t.id} className="grid items-center gap-x-4 gap-y-2 py-3 first:pt-0 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
                  <div><p className="font-semibold">{t.title}</p><p className="text-xs text-muted">{t.assignee?.name} · {date(t.due_date)} · bobot {t.weight}</p></div>
                  <Progress value={t.progress} />
                  <div className="flex items-center">{['approved', 'not_started', 'in_progress', 'late', 'completed'].includes(p.status) && (t.assignee_id === me || can.manage) && <Button small onClick={() => setDialog({ task: t })}>Perbarui</Button>}{can.manage && <><IconButton icon={Pencil} label="Ubah tugas" onClick={() => setDialog({ editTask: t })} /><IconButton icon={Trash2} label="Arsipkan tugas" onClick={() => removeTask(t)} /></>}</div>
                </li>))}</ul>
              {!p.tasks.length && <Empty title="Belum ada tugas">Bagi program menjadi tugas agar progres dihitung otomatis dari pekerjaan tiap PIC.</Empty>}
              {can.manage && p.status !== 'cancelled' && <Button small icon={Plus} className="mt-2" onClick={() => setDialog('task')}>Tambah tugas</Button>}
            </>}
            {tab === 'targets' && <div className="space-y-4">
              <ul className="divide-y divide-line">{p.targets.map((t) => <li key={t.id} className="flex justify-between gap-4 py-2"><span>{t.description}</span><span className="shrink-0 font-semibold tabular-nums">{number(t.realized_value)} / {number(t.target_value)} {t.unit}</span></li>)}{!p.targets.length && <li className="text-muted">Belum ada target.</li>}</ul>
              {p.success_indicator && <div><h3 className="font-semibold">Indikator keberhasilan</h3><p className="whitespace-pre-wrap text-muted">{p.success_indicator}</p></div>}
              {p.goals.length > 0 && <div><h3 className="font-semibold">Sasaran strategis</h3><ul className="text-muted">{p.goals.map((g) => <li key={g.id}>{g.code} — {g.description}</li>)}</ul></div>}
            </div>}
            {tab === 'documents' && <Attachments documents={p.documents} type="program" id={p.id} />}
            {tab === 'discussion' && <Discussion type="program" id={p.id} />}
            {tab === 'progress' && <ul className="space-y-4">{history?.progress.map((l) => <li key={l.id}><p><strong className="font-semibold">{percent(l.progress_before)} → {percent(l.progress_after)}</strong> <span className="text-xs text-muted">{l.user?.name} · {dateTime(l.created_at)}</span></p>{l.task && <p className="text-xs text-muted">{l.task.title}</p>}<p>{l.note}</p>{l.obstacle && <p className="text-amber-900">Kendala: {l.obstacle}</p>}</li>)}{!history?.progress.length && <li className="text-muted">Belum ada pembaruan progres.</li>}</ul>}
            {tab === 'approvals' && <ApprovalTimeline instances={history?.approvals} />}
            {tab === 'audit' && <AuditTrail logs={history?.audit} />}
          </div>
        </div>
        <Panel className="xl:order-2" title="Ringkasan">
          <Progress value={p.progress} className="mb-4" />
          <Facts columns="grid-cols-2" items={[['Periode', `${semesterName(p.semester)} ${p.year}`], ['Pelaksanaan', `${date(p.start_date)} – ${date(p.end_date)}`], ['Kategori', p.category?.name], ['Bidang', p.field?.name], ['Penanggung jawab', p.responsible?.name], ['PIC', p.pics.map((x) => x.name).join(', ') || '–'],
            ['Anggaran diajukan', rupiah(p.budget?.proposed_amount)], ['Anggaran disetujui', rupiah(p.budget?.approved_amount)], ['Realisasi', rupiah(realized)], ['Sisa', p.budget?.approved_amount == null ? '–' : rupiah(p.budget.approved_amount - realized)]]} />
          {p.description && <p className="mt-4 border-t border-line pt-4 whitespace-pre-wrap text-muted">{p.description}</p>}
        </Panel>
      </div>
      {dialog === 'edit' && <FormDialog title="Ubah program kerja" fields={fields} values={programValues(p)} method="put" url={`/programs/${p.id}`} size="max-w-3xl" onClose={() => setDialog(null)} />}
      {dialog === 'copy' && <FormDialog title="Duplikasi program" fields={COPY_FIELDS} values={{ ...p, name: p.name }} url={`/programs/${p.id}/duplicate`} submitLabel="Duplikasi" success="Salinan dibuat sebagai draft." onSaved={(r) => navigate(`/programs/${r.data.id}`)} onClose={() => setDialog(null)} />}
      {dialog === 'task' && <FormDialog title="Tambah tugas" fields={TASK_FIELDS} url={`/programs/${p.id}/tasks`} onClose={() => setDialog(null)} />}
      {dialog?.editTask && <FormDialog title="Ubah tugas" fields={TASK_FIELDS} values={dialog.editTask} method="put" url={`/programs/${p.id}/tasks/${dialog.editTask.id}`} onClose={() => setDialog(null)} />}
      {(dialog === 'progress' || dialog?.task) && <ProgressDialog program={p} task={dialog.task} onClose={() => setDialog(null)} />}
    </>
  )
}
