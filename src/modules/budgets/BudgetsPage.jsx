import { useState } from 'react'
import { Link } from 'react-router'
import { Async, Button, Facts, IconButton, Modal, Notice, PageHeader, Panel, Progress, StatStrip, StatusBadge } from '@/components/ui'
import { ColumnChart } from '@/components/charts'
import { Trash2 } from 'lucide-react'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { EvidenceDialog } from '@/components/forms/EvidenceDialog'
import { useUnitFilters } from '@/components/unitFields'
import { useAction, useDownload, useGet, usePeriod } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { date, percent, rupiah, rupiahShort, today, unitName } from '@/utils/format'

const absorption = (b) => (b.approved_amount ? ((Number(b.realized) || 0) / b.approved_amount) * 100 : null)

export default function BudgetsPage() {
  const [state, set] = useListState()
  const { year, semester } = usePeriod()
  const filters = useUnitFilters()
  const query = useGet('/budgets', { year, semester, ...state })
  const [open, setOpen] = useState(null)
  return (
    <>
      <PageHeader title="Anggaran program" description="Monitoring anggaran program kerja; bukan pengganti sistem akuntansi keuangan." />
      <Async query={query}>{({ data, meta, summary: s }) => <>
        <StatStrip items={[{ label: 'Diajukan', value: rupiahShort(s.proposed) }, { label: 'Disetujui', value: rupiahShort(s.approved) }, { label: 'Realisasi', value: rupiahShort(s.realized) }, { label: 'Sisa', value: rupiahShort(s.remaining) }, { label: 'Serapan', value: percent(s.absorption) }]} />
        {s.by_unit.length > 1 && <Panel title="Anggaran dan realisasi per unit" className="mb-5"><ColumnChart x="name" data={s.by_unit} format={rupiahShort} series={[{ key: 'approved', label: 'Disetujui' }, { key: 'realized', label: 'Realisasi' }]} /></Panel>}
        <FilterBar state={state} set={set} filters={filters(state)} />
        <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => setOpen(r.id)} columns={[
          { key: 'program', label: 'Program', render: (b) => <Cell title={b.program.name} sub={`${b.program.code} · ${unitName(b)}`} /> },
          { key: 'proposed', label: 'Diajukan', align: 'right', render: (b) => rupiah(b.proposed_amount) },
          { key: 'approved', label: 'Disetujui', align: 'right', render: (b) => rupiah(b.approved_amount) },
          { key: 'realized', label: 'Realisasi', align: 'right', render: (b) => rupiah(Number(b.realized) || 0) },
          { key: 'absorption', label: 'Serapan', render: (b) => <Progress value={absorption(b)} label="Serapan" className="w-24 sm:w-32" /> },
          { key: 'status', label: 'Status', render: (b) => <StatusBadge value={b.status} /> },
        ]} />
      </>}</Async>
      {open && <BudgetDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function BudgetDrawer({ id, onClose }) {
  const query = useGet(`/budgets/${id}`)
  const act = useAction()
  const download = useDownload()
  const [dialog, setDialog] = useState(null)
  const remove = async (r) => { if (await confirmAction({ title: 'Arsipkan realisasi ini?', body: `${r.description}, ${rupiah(r.amount)}`, action: 'Arsipkan', danger: true })) act('delete', `/budgets/${id}/realizations/${r.id}`) }
  return (
    <Modal open side title="Detail anggaran" onClose={onClose}>
      <Async query={query}>{({ data: b, abilities }) => {
        const realized = b.realizations.reduce((s, r) => s + r.amount, 0)
        const fields = [
          { name: 'description', label: 'Uraian pengeluaran', required: true, span: 2 }, { name: 'amount', label: 'Nominal (Rp)', type: 'money', required: true, min: 1 }, { name: 'spent_at', label: 'Tanggal transaksi', type: 'date', required: true, default: today() },
          b.allocations.length > 0 && { name: 'budget_allocation_id', label: 'Pos alokasi', type: 'select', options: b.allocations.map((a) => ({ value: a.id, label: a.description })) }, { name: 'file', label: 'Bukti pengeluaran', type: 'file' },
        ]
        return (
          <div className="space-y-6">
            <div><Link className="link text-base" to={`/programs/${b.program_id}`}>{b.program.name}</Link><p className="text-muted">{unitName(b)} · {b.program.responsible?.name ?? 'Belum ada penanggung jawab'}</p></div>
            <Facts columns="grid-cols-2 sm:grid-cols-4" items={[['Anggaran awal', rupiah(b.proposed_amount)], ['Disetujui', rupiah(b.approved_amount)], ['Realisasi', rupiah(realized)], ['Sisa', b.approved_amount === null ? '–' : rupiah(b.approved_amount - realized)]]} />
            {b.requested_amount !== null && <Notice>Perubahan menjadi <strong>{rupiah(b.requested_amount)}</strong> sedang menunggu persetujuan. Alasan: {b.request_reason}</Notice>}
            <div className="flex flex-wrap gap-2">{abilities.realize && <Button variant="primary" onClick={() => setDialog('realize')}>Catat realisasi</Button>}{abilities.manage && <Button onClick={() => setDialog('allocate')}>Atur alokasi</Button>}{abilities.manage && b.status === 'approved' && <Button onClick={() => setDialog('change')}>Ajukan perubahan</Button>}</div>
            <section><h3 className="mb-2 font-bold">Alokasi</h3><ul className="divide-y divide-line">{b.allocations.map((a) => <li key={a.id} className="flex justify-between py-2"><span>{a.description}</span><span className="tabular-nums">{rupiah(a.amount)}</span></li>)}{!b.allocations.length && <li className="text-muted">Belum ada pembagian alokasi.</li>}</ul></section>
            <section><h3 className="mb-2 font-bold">Realisasi</h3><ul className="divide-y divide-line">{b.realizations.map((r) => <li key={r.id} className="flex items-center gap-3 py-2"><div className="min-w-0 flex-1"><p className="font-medium">{r.description}</p><p className="text-xs text-muted">{date(r.spent_at)} · {r.recorder?.name}{r.document && <> · <button type="button" className="link" onClick={() => download(`/documents/${r.document.id}/download`)}>Bukti</button></>}</p></div><span className="font-semibold tabular-nums">{rupiah(r.amount)}</span>{abilities.manage && <IconButton icon={Trash2} label="Arsipkan realisasi" onClick={() => remove(r)} />}</li>)}{!b.realizations.length && <li className="text-muted">Belum ada realisasi.</li>}</ul></section>
            {dialog === 'realize' && <RealizeDialog fields={fields} budget={b} onClose={() => setDialog(null)} />}
            {dialog === 'change' && <FormDialog title="Ajukan perubahan anggaran" fields={CHANGE} values={{ amount: b.approved_amount }} url={`/budgets/${id}/request-change`} submitLabel="Ajukan" success="Perubahan diajukan." onClose={() => setDialog(null)} />}
            {dialog === 'allocate' && <FormDialog title="Atur alokasi anggaran" fields={ALLOCATE} values={{ allocations: b.allocations }} method="put" url={`/budgets/${id}/allocations`} onClose={() => setDialog(null)} />}
          </div>
        )
      }}</Async>
    </Modal>
  )
}
const CHANGE = [{ name: 'amount', label: 'Anggaran baru (Rp)', type: 'money', required: true, min: 0 }, { name: 'reason', label: 'Alasan', type: 'textarea', required: true, maxLength: 250 }]
const ALLOCATE = [{ name: 'allocations', label: 'Pos', type: 'rows', fields: [{ name: 'description', label: 'Uraian', required: true }, { name: 'amount', label: 'Nominal (Rp)', type: 'money', required: true, min: 0 }] }]

function RealizeDialog({ fields, budget, onClose }) {
  return <EvidenceDialog title="Catat realisasi" fields={fields} url={`/budgets/${budget.id}/realizations`} type="program" id={budget.program_id} evidenceKey="document_id" evidenceTitle={(v) => `Bukti: ${v.description}`} success="Realisasi dicatat." onClose={onClose} />
}
