import { useState } from 'react'
import { Link } from 'react-router'
import { Async, Button, Empty, Modal, PageHeader, Panel, StatusBadge, Tabs } from '@/components/ui'
import { ApprovalTimeline } from '@/components/ApprovalTimeline'
import { Cell, DataTable, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { SUBJECT } from '@/constants/labels'
import { useAction, useCan, useGet } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { useSession } from '@/stores/session'
import { ago, date, rupiah, today, unitName } from '@/utils/format'

const LINK = { program: (id) => `/programs/${id}`, report: (id) => `/reports/${id}`, budget: () => '/budgets', event: () => '/agenda', document: () => '/documents', indicator_target: () => '/indicators' }
const DELEGATE = [{ name: 'to_user_id', label: 'Penerima delegasi', type: 'person', required: true, span: 2 }, { name: 'starts_at', label: 'Mulai', type: 'date', required: true, default: today() }, { name: 'ends_at', label: 'Selesai', type: 'date', required: true }, { name: 'reason', label: 'Alasan', type: 'textarea' }]

export default function ApprovalsPage() {
  const [state, set] = useListState()
  const can = useCan()
  const canAct = can('approvals.act')
  const box = state.box ?? (canAct ? 'inbox' : 'submitted')
  const query = useGet('/approvals', { box, page: state.page }, { enabled: box !== 'delegation' })
  const act = useAction()
  const [open, setOpen] = useState(null)
  const decide = async (i, action) => {
    const [title, label] = { approved: ['Setujui pengajuan?', 'Setujui'], revision: ['Kembalikan untuk revisi?', 'Kembalikan'], rejected: ['Tolak pengajuan?', 'Tolak'] }[action]
    const ok = await confirmAction({ title, body: i.subject_label, action: label, danger: action === 'rejected', note: action === 'approved' ? 'optional' : 'required' })
    if (ok && await act('post', `/approvals/${i.id}/act`, { action, note: ok.note }, { success: 'Keputusan tersimpan.' })) setOpen(null)
  }
  return (
    <>
      <PageHeader title="Persetujuan" description="Pengajuan mengikuti alur aktif sesuai jenis, unit, dan nilai anggaran." />
      <Tabs value={box} onChange={(v) => set({ box: v })} tabs={[canAct && { value: 'inbox', label: 'Perlu keputusan', count: box === 'inbox' ? query.data?.meta.total : 0 }, { value: 'submitted', label: 'Pengajuan saya' }, { value: 'all', label: 'Semua di unit saya' }, canAct && { value: 'delegation', label: 'Delegasi' }]} />
      {box === 'delegation' ? <Delegations /> : <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={setOpen} empty={<Empty title={box === 'inbox' ? 'Tidak ada pengajuan yang menunggu' : 'Belum ada pengajuan'} />} columns={[
        { key: 'subject', label: 'Pengajuan', render: (i) => <Cell title={i.subject_label} sub={`${SUBJECT[i.subject_type]} · ${unitName(i)}`} /> }, { key: 'by', label: 'Pengaju', render: (i) => <Cell title={i.submitter?.name} sub={ago(i.created_at)} /> }, { key: 'amount', label: 'Nilai', align: 'right', render: (i) => (i.amount ? rupiah(i.amount) : '–') },
        { key: 'step', label: 'Langkah', render: (i) => i.approvals.find((a) => a.status === 'pending')?.name ?? 'Selesai' }, { key: 'status', label: 'Status', render: (i) => <StatusBadge value={i.status} /> },
        box === 'inbox' && { key: 'act', label: '', align: 'right', render: (i) => <Button small variant="primary" onClick={() => decide(i, 'approved')}>Setujui</Button> },
      ]} />}</Async>}
      {open && <Modal open side title="Detail pengajuan" onClose={() => setOpen(null)} footer={box === 'inbox' && <><Button variant="danger" onClick={() => decide(open, 'rejected')}>Tolak</Button><Button onClick={() => decide(open, 'revision')}>Minta revisi</Button><Button variant="primary" onClick={() => decide(open, 'approved')}>Setujui</Button></>}>
        <p className="text-base font-bold">{open.subject_label}</p><p className="text-muted">{SUBJECT[open.subject_type]} · {unitName(open)}{open.amount ? ` · ${rupiah(open.amount)}` : ''}</p>
        <Link className="link my-4 inline-block" to={LINK[open.subject_type](open.subject_id)}>Buka objek pengajuan</Link>
        {open.actions[0]?.note && <p className="mb-4">Catatan pengaju: {open.actions[0].note}</p>}<ApprovalTimeline instances={[open]} />
      </Modal>}
    </>
  )
}

function Delegations() {
  const query = useGet('/approval-delegations')
  const act = useAction()
  const me = useSession((s) => s.user.id)
  const [open, setOpen] = useState(false)
  return (
    <Panel title="Delegasi persetujuan" flush actions={<Button small variant="primary" onClick={() => setOpen(true)}>Delegasikan</Button>}>
      <Async query={query}>{({ data }) => data.length ? <ul className="divide-y divide-line">{data.map((d) => <li key={d.id} className="flex items-center justify-between gap-4 px-4 py-3"><div><p className="font-semibold">{d.from?.name} → {d.to?.name}</p><p className="text-xs text-muted">{date(d.starts_at)} – {date(d.ends_at)}{d.reason && ` · ${d.reason}`}</p></div>{d.from_user_id === me && <Button small onClick={async () => { if (await confirmAction({ title: 'Cabut delegasi?', action: 'Cabut', danger: true })) act('delete', `/approval-delegations/${d.id}`, null, { success: 'Delegasi dicabut.' }) }}>Cabut</Button>}</li>)}</ul> : <Empty title="Belum ada delegasi">Delegasikan kewenangan saat Anda berhalangan. Keputusan tetap tercatat atas nama Anda.</Empty>}</Async>
      {open && <FormDialog title="Delegasikan persetujuan" fields={DELEGATE} url="/approval-delegations" success="Delegasi aktif." onClose={() => setOpen(false)} />}
    </Panel>
  )
}
