import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { FileDown, Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, Empty, Facts, FindingBadge, IconButton, Modal, PageHeader, StatusBadge, Tabs } from '@/components/ui'
import { Discussion } from '@/components/Discussion'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useUnitFields, useUnitFilters } from '@/components/unitFields'
import { STATUS, pick } from '@/constants/labels'
import { RECOMMEND_FIELDS } from '@/constants/followUpFields'
import { useAction, useCan, useDownload, useGet, usePeriod } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { cx, date, unitName } from '@/utils/format'

const STAGES = ['planning', 'execution', 'findings', 'recommendation', 'follow_up', 'verification', 'closed']
const PLAN = [{ name: 'name', label: 'Nama rencana', required: true, span: 2 }, { name: 'year', label: 'Tahun', type: 'number', required: true }, { name: 'starts_at', label: 'Mulai', type: 'date', required: true }, { name: 'ends_at', label: 'Selesai', type: 'date', required: true }, { name: 'scope', label: 'Ruang lingkup', type: 'textarea' }, { name: 'standards', label: 'Standar mutu', type: 'lines', hint: 'Satu standar per baris.' }]
const AUDITOR = { purpose: 'auditor' }

export default function QualityAuditsPage() {
  const [state, set] = useListState()
  const plan = useCan()('quality_audits.plan')
  const { year } = usePeriod()
  const filters = useUnitFilters()
  const units = useUnitFields()
  const tab = state.tab ?? 'audits'
  const audits = useGet('/quality-audits', { ...state, tab: undefined })
  const plans = useGet('/audit-plans', { per_page: 100 })
  const [dialog, setDialog] = useState(null)
  const fields = useMemo(() => [
    { name: 'title', label: 'Judul audit', required: true, span: 2 }, { name: 'audit_plan_id', label: 'Rencana audit', type: 'select', required: true, options: plans.data?.data.map((p) => ({ value: p.id, label: p.name })) }, { name: 'scheduled_at', label: 'Jadwal', type: 'date', required: true }, ...units,
    { name: 'lead_auditor_id', label: 'Ketua auditor', type: 'person', params: AUDITOR, required: true }, { name: 'auditor_ids', label: 'Anggota auditor', type: 'people', params: AUDITOR }, { name: 'instruments', label: 'Instrumen audit', type: 'lines', hint: 'Satu butir pertanyaan/pemeriksaan per baris.' },
  ], [plans.data, units])
  const act = useAction()
  const download = useDownload()
  const removePlan = async (p) => { if (await confirmAction({ title: 'Arsipkan rencana audit?', body: p.name, action: 'Arsipkan', danger: true })) act('delete', `/audit-plans/${p.id}`, null, { success: 'Rencana audit diarsipkan.' }) }
  return (
    <>
      <PageHeader title="Audit mutu internal" description="Dari perencanaan sampai penutupan. Audit tidak dapat ditutup selama tindak lanjut belum selesai." actions={plan && <Button variant="primary" icon={Plus} onClick={() => setDialog(tab === 'plans' ? { plan: { year } } : { form: true })}>{tab === 'plans' ? 'Tambah rencana' : 'Jadwalkan audit'}</Button>} />
      <Tabs value={tab} onChange={(v) => set({ tab: v })} tabs={[{ value: 'audits', label: 'Audit' }, { value: 'plans', label: 'Rencana dan standar' }]} />
      {tab === 'audits' ? <>
        <FilterBar state={state} set={set} filters={[{ name: 'stage', label: 'Semua tahap', options: pick(STAGES) }, ...filters(state)]} />
        <Async query={audits}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => setDialog({ id: r.id })} columns={[{ key: 'title', label: 'Audit', sort: 'title', render: (a) => <Cell title={a.title} sub={`${a.plan?.name} · ${unitName(a)}`} /> }, { key: 'lead', label: 'Ketua auditor', render: (a) => a.lead_auditor?.name }, { key: 'date', label: 'Jadwal', sort: 'scheduled_at', render: (a) => date(a.scheduled_at) }, { key: 'stage', label: 'Tahap', render: (a) => <StatusBadge value={a.stage} /> }, { key: 'pdf', label: '', align: 'right', render: (a) => <IconButton icon={FileDown} label={`Unduh PDF ${a.title}`} onClick={() => download(`/quality-audits/${a.id}/export`, {}, `audit-mutu-${a.id}.pdf`)} /> }]} />}</Async>
      </> : <Async query={plans}>{({ data }) => <DataTable rows={data} onRow={plan ? (r) => setDialog({ plan: r }) : undefined} empty={<Empty title="Belum ada rencana audit" />} columns={[{ key: 'name', label: 'Rencana', render: (p) => <Cell title={p.name} sub={p.scope} /> }, { key: 'period', label: 'Pelaksanaan', render: (p) => `${date(p.starts_at)} – ${date(p.ends_at)}` }, { key: 'standards', label: 'Standar mutu', render: (p) => p.standards?.join('; ') || '–' }, plan && { key: 'act', label: '', align: 'right', render: (p) => <span className="inline-flex"><IconButton icon={Pencil} label={`Ubah ${p.name}`} onClick={() => setDialog({ plan: p })} /><IconButton icon={Trash2} label={`Arsipkan ${p.name}`} onClick={() => removePlan(p)} /></span> }]} />}</Async>}
      {dialog?.plan && <FormDialog title={dialog.plan.id ? 'Ubah rencana audit' : 'Tambah rencana audit'} fields={PLAN} values={dialog.plan} method={dialog.plan.id ? 'put' : 'post'} url={`/audit-plans${dialog.plan.id ? `/${dialog.plan.id}` : ''}`} onClose={() => setDialog(null)} />}
      {dialog?.form && <FormDialog title={dialog.form.id ? 'Ubah audit' : 'Jadwalkan audit'} fields={fields} values={dialog.form === true ? {} : { ...dialog.form, auditor_ids: dialog.form.auditors?.map((u) => u.id) }} method={dialog.form.id ? 'put' : 'post'} url={`/quality-audits${dialog.form.id ? `/${dialog.form.id}` : ''}`} onClose={() => setDialog(null)} />}
      {dialog?.id && <AuditDrawer id={dialog.id} canPlan={plan} onEdit={(a) => setDialog({ form: a })} onClose={() => setDialog(null)} />}
    </>
  )
}

function AuditDrawer({ id, canPlan, onEdit, onClose }) {
  const query = useGet(`/quality-audits/${id}`)
  const act = useAction()
  const download = useDownload()
  const [dialog, setDialog] = useState(null)
  const remove = async (a) => { if (await confirmAction({ title: 'Arsipkan audit?', body: a.title, action: 'Arsipkan', danger: true }) && await act('delete', `/quality-audits/${id}`, null, { success: 'Audit diarsipkan.' })) onClose() }
  return (
    <Modal open side title="Detail audit" onClose={onClose}>
      <Async query={query}>{({ data: a, abilities }) => {
        const at = STAGES.indexOf(a.stage)
        const advance = async () => { const next = STATUS[STAGES[at + 1]][0]; const ok = await confirmAction({ title: `Lanjut ke tahap ${next}?`, action: 'Lanjutkan', note: 'optional', noteLabel: 'Ringkasan audit' }); if (ok) act('post', `/quality-audits/${id}/advance`, { summary: ok.note }, { success: `Tahap: ${next}.` }) }
        const finding = [{ name: 'category', label: 'Kategori', type: 'select', required: true, options: [{ value: 'major', label: 'Mayor' }, { value: 'minor', label: 'Minor' }, { value: 'observation', label: 'Observasi' }] }, { name: 'standard', label: 'Standar mutu', type: 'select', options: a.plan?.standards?.map((s) => ({ value: s, label: s })) }, { name: 'description', label: 'Temuan', type: 'textarea', required: true }, { name: 'recommendation', label: 'Rekomendasi', type: 'textarea' }]
        return (
          <div className="space-y-6">
            <div><p className="text-base font-bold">{a.title}</p><p className="text-muted">{a.plan?.name} · {unitName(a)}</p></div>
            <ol className="flex flex-wrap gap-x-2 gap-y-1.5 text-xs">{STAGES.map((s, i) => <li key={s} aria-current={i === at ? 'step' : undefined} className={cx('rounded-full px-2.5 py-1 font-medium', i === at ? 'bg-primary text-white' : i < at ? 'bg-emerald-50 text-[#198229]' : 'bg-surface-container text-muted')}>{STATUS[s][0]}</li>)}</ol>
            <Facts items={[['Ketua auditor', a.lead_auditor?.name], ['Anggota', a.auditors.map((x) => x.name).join(', ') || '–'], ['Jadwal', date(a.scheduled_at)]]} />
            {a.instruments?.length > 0 && <section><h3 className="font-bold">Instrumen</h3><ol className="list-decimal pl-5">{a.instruments.map((i) => <li key={i}>{i}</li>)}</ol></section>}{a.summary && <section><h3 className="font-bold">Ringkasan</h3><p className="whitespace-pre-wrap">{a.summary}</p></section>}
            <div className="flex flex-wrap gap-2"><Button icon={FileDown} onClick={() => download(`/quality-audits/${id}/export`, {}, `audit-mutu-${id}.pdf`)}>Unduh PDF</Button>{abilities.audit && <><Button onClick={() => setDialog({ title: 'Catat temuan', fields: finding, url: `/quality-audits/${id}/findings` })}>Catat temuan</Button><Button variant="primary" onClick={advance}>Tahap berikutnya</Button></>}{canPlan && a.stage !== 'closed' && <><Button icon={Pencil} onClick={() => onEdit(a)}>Ubah</Button><Button icon={Trash2} onClick={() => remove(a)}>Arsipkan</Button></>}</div>
            <section><h3 className="mb-2 font-bold">Temuan</h3><ul className="divide-y divide-line">{a.findings.map((f) => <li key={f.id} className="py-3"><div className="flex items-start gap-3"><FindingBadge value={f.category} /><div className="flex-1"><p>{f.description}</p>{f.standard && <p className="text-xs text-muted">{f.standard}</p>}{f.recommendation && <p className="mt-1">Rekomendasi: {f.recommendation}</p>}{f.follow_ups.map((x) => <Link key={x.id} className="mt-1 flex items-center gap-2 text-xs text-muted hover:underline" to={`/follow-ups/${x.id}`}><StatusBadge value={x.status} />{x.pic?.name} · {date(x.due_date)}</Link>)}</div>{abilities.audit && <Button small onClick={() => setDialog({ title: 'Buat tindak lanjut', fields: RECOMMEND_FIELDS, values: { description: f.recommendation }, url: `/quality-audits/${id}/findings/${f.id}/follow-ups` })}>Tindak lanjut</Button>}</div></li>)}{!a.findings.length && <li className="text-muted">Belum ada temuan.</li>}</ul></section>
            <section><h3 className="mb-2 font-bold">Diskusi</h3><Discussion type="audit" id={a.id} /></section>
            {dialog && <FormDialog {...dialog} onClose={() => setDialog(null)} />}
          </div>
        )
      }}</Async>
    </Modal>
  )
}
