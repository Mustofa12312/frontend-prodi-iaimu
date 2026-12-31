import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { FileDown, Plus } from 'lucide-react'
import { Async, Button, Notice, PageHeader, Panel, PriorityBadge, StatusBadge, Tabs } from '@/components/ui'
import { Discussion } from '@/components/Discussion'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { EvidenceDialog } from '@/components/forms/EvidenceDialog'
import { PRIORITY, pick, toOptions } from '@/constants/labels'
import { useAction, useCan, useDownload, useGet } from '@/hooks/useApi'
import { api, toFormData } from '@/services/api'
import { confirmAction } from '@/stores/feedback'
import { date, dateTime } from '@/utils/format'

const DIRECT = { purpose: 'instruction' }
const CREATE = [
  { name: 'title', label: 'Perihal', required: true, span: 2 }, { name: 'body', label: 'Isi instruksi', type: 'textarea', required: true, rows: 5 }, { name: 'priority', label: 'Prioritas', type: 'select', required: true, options: toOptions(PRIORITY), default: 'medium' }, { name: 'due_date', label: 'Tenggat', type: 'date', required: true },
  { name: 'recipient_ids', label: 'Penerima', type: 'people', params: DIRECT, required: true }, { name: 'file', label: 'Lampiran', type: 'file' },
]

export default function InstructionsPage() {
  const [state, set] = useListState()
  const can = useCan()
  const navigate = useNavigate()
  const box = state.box ?? ''
  const query = useGet('/instructions', state)
  const [open, setOpen] = useState(false)
  return (
    <>
      <PageHeader title="Instruksi dan disposisi" description="Arahan pimpinan, penerusan ke unit, dan verifikasi hasilnya." actions={can('instructions.create') && <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>Buat instruksi</Button>} />
      <Tabs value={box} onChange={(v) => set({ box: v })} tabs={[{ value: '', label: 'Semua' }, { value: 'received', label: 'Diterima' }, can('instructions.create') && { value: 'sent', label: 'Dikirim' }]} />
      <FilterBar state={state} set={set} filters={[{ name: 'status', label: 'Semua status', options: pick(['open', 'in_progress', 'reported', 'closed']) }, { name: 'priority', label: 'Semua prioritas', options: toOptions(PRIORITY) }]} />
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => navigate(`/instructions/${r.id}`)} columns={[
        { key: 'title', label: 'Instruksi', render: (i) => <Cell title={i.title} sub={`${i.number} · ${i.issuer?.name}`} /> }, { key: 'recipients', label: 'Penerima', render: (i) => <Cell title={`${i.recipients.filter((r) => r.status === 'verified').length}/${i.recipients.length} selesai`} sub={i.recipients.slice(0, 3).map((r) => r.user?.name).join(', ')} /> },
        { key: 'due', label: 'Tenggat', sort: 'due_date', render: (i) => date(i.due_date) }, { key: 'priority', label: 'Prioritas', render: (i) => <PriorityBadge value={i.priority} /> }, { key: 'status', label: 'Status', render: (i) => <StatusBadge value={i.status} /> },
      ]} />}</Async>
      {open && <FormDialog title="Buat instruksi" fields={CREATE} url="/instructions" submitLabel="Kirim instruksi" success="Instruksi dikirim." onSaved={(r) => navigate(`/instructions/${r.data.id}`)} onClose={() => setOpen(false)}
        prepare={async ({ file, ...v }) => ({ ...v, document_id: file ? (await api.post('/documents', toFormData({ title: `Lampiran: ${v.title}`.slice(0, 240), file, visibility: 'unit', folder: 'Instruksi' }))).data.data.id : null })} />}
    </>
  )
}

const RESPOND = [{ name: 'response', label: 'Respons', type: 'textarea', required: true }]
const COMPLETE = [{ name: 'result', label: 'Hasil pelaksanaan', type: 'textarea', required: true, rows: 4 }, { name: 'file', label: 'Bukti', type: 'file' }]
const FORWARD = [{ name: 'note', label: 'Catatan disposisi', type: 'textarea', required: true }, { name: 'recipient_ids', label: 'Diteruskan kepada', type: 'people', params: DIRECT, required: true }]

export function InstructionDetailPage() {
  const { id } = useParams()
  const query = useGet(`/instructions/${id}`, undefined, { placeholderData: undefined })
  const act = useAction()
  const download = useDownload()
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)
  const verify = async (r, approved) => { const ok = await confirmAction({ title: approved ? 'Terima hasil ini?' : 'Kembalikan hasil ini?', body: r.user?.name, action: approved ? 'Terima' : 'Kembalikan', note: approved ? 'optional' : 'required' }); if (ok) act('post', `/instructions/${id}/verify`, { recipient_id: r.id, approved, note: ok.note }, { success: 'Verifikasi tersimpan.' }) }
  return (
    <Async query={query}>{({ data: i, abilities: a }) => (
      <>
        <PageHeader back={{ to: '/instructions', label: 'Instruksi' }} title={i.title} description={<span className="flex flex-wrap items-center gap-2"><StatusBadge value={i.status} /><PriorityBadge value={i.priority} />{i.number} · {i.issuer?.name} · tenggat {date(i.due_date)}</span>}
          actions={<><Button icon={FileDown} onClick={() => download(`/instructions/${id}/export`, {}, `instruksi-${id}.pdf`)}>PDF</Button>{a.forward && <Button onClick={() => setDialog('forward')}>Disposisi</Button>}{a.respond && <Button onClick={() => setDialog('respond')}>Beri respons</Button>}{a.complete && <Button variant="primary" onClick={() => setDialog('complete')}>Laporkan hasil</Button>}</>} />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-5">
            <Panel title="Isi instruksi"><p className="whitespace-pre-wrap">{i.body}</p>{i.document && <Button small className="mt-3" onClick={() => download(`/documents/${i.document.id}/download`)}>Unduh lampiran</Button>}</Panel>
            <Panel title="Pelaksanaan" flush><ul className="divide-y divide-line">{i.recipients.map((r) => (
              <li key={r.id} className="px-4 py-3.5"><div className="flex flex-wrap items-center gap-2.5"><strong className="font-semibold">{r.user?.name}</strong><StatusBadge value={r.status} />{r.disposition && <span className="text-xs text-muted">melalui disposisi</span>}{a.verify && r.status === 'reported' && <span className="ml-auto flex gap-2"><Button small onClick={() => verify(r, false)}>Kembalikan</Button><Button small variant="primary" onClick={() => verify(r, true)}>Terima</Button></span>}</div>
                {r.response && <p className="mt-1.5"><span className="text-muted">Respons:</span> {r.response}</p>}{r.result && <p className="mt-1.5 whitespace-pre-wrap"><span className="text-muted">Hasil:</span> {r.result}</p>}{r.evidence && <button type="button" className="link mt-1" onClick={() => download(`/documents/${r.evidence.id}/download`)}>Unduh bukti</button>}{r.verification_note && <div className="mt-2"><Notice>{r.verification_note}</Notice></div>}</li>))}</ul></Panel>
          </div>
          <div className="space-y-5">{i.dispositions.length > 0 && <Panel title="Disposisi"><ul className="space-y-3">{i.dispositions.map((d) => <li key={d.id}><p className="font-semibold">{d.from?.name}</p><p>{d.note}</p><p className="text-xs text-muted">{dateTime(d.created_at)}</p></li>)}</ul></Panel>}<Panel title="Diskusi"><Discussion type="instruction" id={i.id} /></Panel></div>
        </div>
        {dialog === 'respond' && <FormDialog title="Beri respons" fields={RESPOND} url={`/instructions/${id}/respond`} success="Respons terkirim." onClose={close} />}
        {dialog === 'forward' && <FormDialog title="Teruskan sebagai disposisi" fields={FORWARD} url={`/instructions/${id}/forward`} submitLabel="Teruskan" success="Disposisi terkirim." onClose={close} />}
        {dialog === 'complete' && <EvidenceDialog title="Laporkan hasil" fields={COMPLETE} url={`/instructions/${id}/complete`} type="instruction" id={id} evidenceKey="evidence_document_id" evidenceTitle={() => `Bukti: ${i.title}`.slice(0, 240)} submitLabel="Kirim" success="Hasil dilaporkan." onClose={close} />}
      </>
    )}</Async>
  )
}
