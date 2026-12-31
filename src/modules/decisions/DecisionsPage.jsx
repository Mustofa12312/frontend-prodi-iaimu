import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, Empty, Facts, Modal, PageHeader, Panel, PriorityBadge, StatusBadge, Tabs } from '@/components/ui'
import { Discussion } from '@/components/Discussion'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useOptions, useUnitFields } from '@/components/unitFields'
import { PRIORITY, pick, toOptions } from '@/constants/labels'
import { useAction, useCan, useGet } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { ago, date, unitName } from '@/utils/format'

export default function DecisionsPage() {
  const [state, set] = useListState()
  const manage = useCan()('decisions.manage')
  const act = useAction()
  const units = useUnitFields()
  const o = useOptions()
  const tab = state.tab ?? 'issues'
  const overview = useGet('/decisions/overview')
  const decisions = useGet('/decisions', { ...state, tab: undefined })
  const instructions = useGet('/instructions', { per_page: 100 }).data?.data
  const [dialog, setDialog] = useState(null)
  const fields = useMemo(() => [
    { name: 'title', label: 'Judul keputusan', required: true, span: 2 }, { name: 'issue', label: 'Persoalan', type: 'textarea', required: true }, { name: 'decision', label: 'Keputusan', type: 'textarea', required: true }, ...units, { name: 'field_id', label: 'Bidang', type: 'select', options: o.fields },
    { name: 'priority', label: 'Prioritas', type: 'select', required: true, options: toOptions(PRIORITY), default: 'high' }, { name: 'responsible_id', label: 'Penanggung jawab', type: 'person', required: true }, { name: 'due_date', label: 'Tenggat pelaksanaan', type: 'date', required: true },
    { name: 'instruction_id', label: 'Instruksi terkait', type: 'select', options: instructions?.map((i) => ({ value: i.id, label: i.title })) }, { name: 'create_follow_up', label: 'Buat tindak lanjut otomatis', type: 'checkbox', default: true },
  ], [units, o, instructions])
  const issueCount = overview.data?.data.issues.length
  const remove = async (d) => { if (await confirmAction({ title: 'Arsipkan keputusan?', body: d.title, action: 'Arsipkan', danger: true }) && await act('delete', `/decisions/${d.id}`, null, { success: 'Keputusan diarsipkan.' })) setDialog(null) }
  return (
    <>
      <PageHeader title="Keputusan pimpinan" description="Persoalan prioritas dari data sistem, keputusan yang diambil, dan pelaksanaannya." actions={manage && <Button variant="primary" icon={Plus} onClick={() => setDialog({ form: {} })}>Buat keputusan</Button>} />
      <Tabs value={tab} onChange={(v) => set({ tab: v })} tabs={[{ value: 'issues', label: 'Persoalan prioritas', count: issueCount }, { value: 'decisions', label: 'Riwayat keputusan' }]} />
      {tab === 'issues' && <Async query={overview}>{({ data }) => <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Perlu perhatian" flush>{data.issues.length ? <ul className="divide-y divide-line">{data.issues.map((i, n) => <li key={n} className="flex items-center gap-3 px-4 py-3"><div className="min-w-0 flex-1"><Link to={i.url} className="font-semibold hover:underline">{i.title}</Link><p className="text-xs text-muted">{i.unit} · {i.detail}</p></div>{manage && <Button small onClick={() => setDialog({ form: { title: `Penanganan: ${i.title}`.slice(0, 250), issue: `${i.title} (${i.unit}). ${i.detail}.`, faculty_id: i.faculty_id, study_program_id: i.study_program_id, field_id: i.field_id } })}>Putuskan</Button>}</li>)}</ul> : <Empty title="Tidak ada persoalan prioritas">Program terlambat, indikator di bawah 70%, dan tindak lanjut terlambat akan muncul di sini.</Empty>}</Panel>
        <div className="space-y-5"><Panel title="Pengajuan menunggu" flush>{data.approvals.length ? <ul className="divide-y divide-line">{data.approvals.map((a) => <li key={a.id}><Link to="/approvals" className="block px-5 py-3 transition-colors hover:bg-primary-tint/40"><span className="font-semibold text-ink">{a.subject_label}</span><span className="block text-xs text-muted">{a.submitter?.name} · {ago(a.created_at)}</span></Link></li>)}</ul> : <Empty compact title="Tidak ada pengajuan" />}</Panel>
          <Panel title="Rekomendasi unit" flush>{data.recommendations.length ? <ul className="divide-y divide-line">{data.recommendations.map((r) => <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-2.5"><div><p>{r.description}</p><p className="text-xs text-muted">{unitName(r)} · {r.creator?.name}</p></div><PriorityBadge value={r.priority} /></li>)}</ul> : <Empty title="Belum ada rekomendasi" />}</Panel></div>
      </div>}</Async>}
      {tab === 'decisions' && <><FilterBar state={state} set={set} filters={[{ name: 'status', label: 'Semua status', options: pick(['active', 'completed', 'cancelled']) }]} /><Async query={decisions}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => setDialog({ view: r })} columns={[{ key: 'title', label: 'Keputusan', render: (d) => <Cell title={d.title} sub={`${d.decider?.name} · ${date(d.created_at)}`} /> }, { key: 'resp', label: 'Penanggung jawab', render: (d) => d.responsible?.name }, { key: 'due', label: 'Tenggat', render: (d) => date(d.due_date) }, { key: 'priority', label: 'Prioritas', render: (d) => <PriorityBadge value={d.priority} /> }, { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status} /> }]} />}</Async></>}
      {dialog?.form && <FormDialog title={dialog.form.id ? 'Ubah keputusan' : 'Buat keputusan'} fields={dialog.form.id ? [...fields.filter((f) => f.name !== 'create_follow_up'), { name: 'status', label: 'Status', type: 'select', required: true, options: pick(['active', 'completed', 'cancelled']) }] : fields} values={dialog.form} method={dialog.form.id ? 'put' : 'post'} url={`/decisions${dialog.form.id ? `/${dialog.form.id}` : ''}`} success={dialog.form.id ? 'Keputusan diperbarui.' : 'Keputusan disimpan.'} onClose={() => setDialog(null)} />}
      {dialog?.view && <Modal open side title="Detail keputusan" onClose={() => setDialog(null)}><div className="space-y-5"><p className="text-base font-bold">{dialog.view.title}</p><section><h3 className="font-bold">Persoalan</h3><p className="whitespace-pre-wrap">{dialog.view.issue}</p></section><section><h3 className="font-bold">Keputusan</h3><p className="whitespace-pre-wrap">{dialog.view.decision}</p></section>
        <Facts items={[['Penanggung jawab', dialog.view.responsible?.name], ['Tenggat', date(dialog.view.due_date)], ['Unit', unitName(dialog.view)], ['Instruksi', dialog.view.instruction ? <Link key="i" className="link" to={`/instructions/${dialog.view.instruction.id}`}>{dialog.view.instruction.title}</Link> : '–']]} />
        {manage && <div className="flex flex-wrap gap-2">{dialog.view.status === 'active' && <Button variant="primary" onClick={async () => { const d = dialog.view; if (await act('put', `/decisions/${d.id}`, { title: d.title, issue: d.issue, decision: d.decision, priority: d.priority, responsible_id: d.responsible_id, due_date: d.due_date, status: 'completed' }, { success: 'Keputusan ditandai selesai.' })) setDialog(null) }}>Tandai selesai dilaksanakan</Button>}<Button icon={Pencil} onClick={() => setDialog({ form: dialog.view })}>Ubah</Button><Button icon={Trash2} onClick={() => remove(dialog.view)}>Arsipkan</Button></div>}
        <section><h3 className="mb-2 font-bold">Diskusi</h3><Discussion type="executive_decision" id={dialog.view.id} /></section></div></Modal>}
    </>
  )
}
