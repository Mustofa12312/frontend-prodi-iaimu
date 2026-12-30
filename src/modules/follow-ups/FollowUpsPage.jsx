import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Pencil, Plus } from 'lucide-react'
import { Async, Button, Facts, Notice, PageHeader, Panel, PriorityBadge, StatusBadge } from '@/components/ui'
import { Discussion } from '@/components/Discussion'
import { AuditTrail } from '@/components/AuditTrail'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { EvidenceDialog } from '@/components/forms/EvidenceDialog'
import { useUnitFields, useUnitFilters } from '@/components/unitFields'
import { PRIORITY, SOURCE, pick, toOptions } from '@/constants/labels'
import { useAction, useCan, useDownload, useGet } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { cx, date, dateTime, today, unitName } from '@/utils/format'

function useFollowUpFields() {
  const units = useUnitFields()
  return useMemo(() => [
    { name: 'title', label: 'Tindak lanjut', required: true, span: 2 }, { name: 'description', label: 'Uraian', type: 'textarea' }, ...units,
    { name: 'source_type_label', label: 'Sumber', type: 'select', required: true, options: toOptions(SOURCE), default: 'meeting' }, { name: 'priority', label: 'Prioritas', type: 'select', required: true, options: toOptions(PRIORITY), default: 'medium' },
    { name: 'pic_id', label: 'PIC', type: 'person' }, { name: 'due_date', label: 'Tenggat', type: 'date', required: true },
  ], [units])
}

export default function FollowUpsPage() {
  const [state, set] = useListState()
  const can = useCan()
  const navigate = useNavigate()
  const filters = useUnitFilters()
  const fields = useFollowUpFields()
  const query = useGet('/follow-ups', state)
  const [open, setOpen] = useState(false)
  return (
    <>
      <PageHeader title="Tindak lanjut" description="Semua tindak lanjut evaluasi, audit, rapat, dan keputusan hingga diverifikasi." actions={can('follow_ups.manage') && <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>Tambah tindak lanjut</Button>} />
      <FilterBar state={state} set={set} filters={[{ name: 'status', label: 'Semua status', options: pick(['new', 'assigned', 'in_progress', 'awaiting_verification', 'returned', 'late', 'completed']) }, { name: 'priority', label: 'Semua prioritas', options: toOptions(PRIORITY) }, { name: 'source_type_label', label: 'Semua sumber', options: toOptions(SOURCE) }, { name: 'mine', label: 'Semua PIC', options: [{ value: '1', label: 'Ditugaskan ke saya' }] }, ...filters(state)]} />
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => navigate(`/follow-ups/${r.id}`)} columns={[
        { key: 'title', label: 'Tindak lanjut', sort: 'title', render: (f) => <Cell title={f.title} sub={`${SOURCE[f.source_type_label]} · ${unitName(f)}`} /> }, { key: 'pic', label: 'PIC', render: (f) => f.pic?.name ?? 'Belum ada' },
        { key: 'due', label: 'Tenggat', sort: 'due_date', render: (f) => <span className={cx('whitespace-nowrap', f.status !== 'completed' && f.due_date < today() && 'font-semibold text-red-700')}>{date(f.due_date)}</span> },
        { key: 'priority', label: 'Prioritas', render: (f) => <PriorityBadge value={f.priority} /> }, { key: 'status', label: 'Status', render: (f) => <StatusBadge value={f.status} /> },
      ]} />}</Async>
      {open && <FormDialog title="Tambah tindak lanjut" fields={fields} url="/follow-ups" onClose={() => setOpen(false)} />}
    </>
  )
}

const SUBMIT = [{ name: 'completion_note', label: 'Hasil penyelesaian', type: 'textarea', required: true }, { name: 'file', label: 'Bukti penyelesaian', type: 'file' }]

export function FollowUpDetailPage() {
  const { id } = useParams()
  const query = useGet(`/follow-ups/${id}`, undefined, { placeholderData: undefined })
  const can = useCan()
  const audit = useGet('/audit-logs', { type: 'follow_up', id }, { enabled: can('audit.view') }).data?.data
  const act = useAction()
  const download = useDownload()
  const fields = useFollowUpFields()
  const [dialog, setDialog] = useState(null)
  const verify = async (approved) => { const ok = await confirmAction({ title: approved ? 'Nyatakan selesai?' : 'Kembalikan tindak lanjut?', action: approved ? 'Selesai' : 'Kembalikan', danger: !approved, note: approved ? 'optional' : 'required' }); if (ok) act('post', `/follow-ups/${id}/verify`, { approved, note: ok.note }, { success: 'Verifikasi tersimpan.' }) }
  const escalate = async () => { const ok = await confirmAction({ title: 'Eskalasi ke atasan?', body: 'Prioritas menjadi mendesak dan atasan berikutnya menerima notifikasi.', action: 'Eskalasi', note: 'required' }); if (ok) act('post', `/follow-ups/${id}/escalate`, ok, { success: 'Tindak lanjut dieskalasi.' }) }
  return (
    <Async query={query}>{({ data: f, abilities: a }) => (
      <>
        <PageHeader back={{ to: '/follow-ups', label: 'Tindak lanjut' }} title={f.title} description={<span className="flex flex-wrap items-center gap-2"><StatusBadge value={f.status} /><PriorityBadge value={f.priority} />{unitName(f)}</span>}
          actions={<>{a.manage && <Button icon={Pencil} onClick={() => setDialog('edit')}>Ubah</Button>}{a.escalate && <Button onClick={escalate}>Eskalasi</Button>}{a.start && <Button onClick={() => act('post', `/follow-ups/${id}/start`, null, { success: 'Pengerjaan dimulai.' })}>Mulai kerjakan</Button>}{a.submit && <Button variant="primary" onClick={() => setDialog('submit')}>Laporkan selesai</Button>}{a.verify && <><Button onClick={() => verify(false)}>Kembalikan</Button><Button variant="primary" onClick={() => verify(true)}>Verifikasi selesai</Button></>}</>} />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-5">
            <Panel title="Rincian"><p className="mb-4 whitespace-pre-wrap">{f.description ?? 'Tidak ada uraian.'}</p><Facts items={[['PIC', f.pic?.name ?? 'Belum ada'], ['Tenggat', date(f.due_date)], ['Sumber', SOURCE[f.source_type_label]], ['Dibuat oleh', f.creator?.name], f.escalated_at && ['Dieskalasi', dateTime(f.escalated_at)], f.completed_at && ['Diverifikasi', `${f.verifier?.name}, ${dateTime(f.completed_at)}`]]} />
              {f.completion_note && <div className="mt-4"><Notice><strong>Hasil:</strong> {f.completion_note}{f.evidence && <> <button type="button" className="link" onClick={() => download(`/documents/${f.evidence.id}/download`)}>Unduh bukti</button></>}</Notice></div>}</Panel>
            <Panel title="Diskusi"><Discussion type="follow_up" id={Number(id)} /></Panel>
          </div>
          {can('audit.view') && <Panel title="Riwayat penyelesaian"><AuditTrail logs={audit} /></Panel>}
        </div>
        {dialog === 'edit' && <FormDialog title="Ubah tindak lanjut" fields={fields} values={f} method="put" url={`/follow-ups/${id}`} onClose={() => setDialog(null)} />}
        {dialog === 'submit' && <EvidenceDialog title="Laporkan penyelesaian" fields={SUBMIT} url={`/follow-ups/${id}/submit`} type="follow_up" id={id} evidenceKey="evidence_document_id" evidenceTitle={() => `Bukti: ${f.title}`.slice(0, 240)} submitLabel="Kirim" success="Dikirim untuk verifikasi." onClose={() => setDialog(null)} />}
      </>
    )}</Async>
  )
}
