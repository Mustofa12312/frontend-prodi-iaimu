import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, Facts, FindingBadge, Modal, PageHeader, PriorityBadge, StatusBadge } from '@/components/ui'
import { Discussion } from '@/components/Discussion'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useUnitFields, useUnitFilters } from '@/components/unitFields'
import { SEMESTERS } from '@/constants/labels'
import { RECOMMEND_FIELDS } from '@/constants/followUpFields'
import { useAction, useCan, useGet, usePeriod } from '@/hooks/useApi'
import { useSession } from '@/stores/session'
import { confirmAction } from '@/stores/feedback'
import { date, number, semesterName, unitName } from '@/utils/format'

const TYPES = [{ value: 'semester', label: 'Semesteran' }, { value: 'annual', label: 'Tahunan' }, { value: 'program', label: 'Program kerja' }]

export default function EvaluationsPage() {
  const [state, set] = useListState()
  const { year, semester } = usePeriod()
  const can = useCan()
  const filters = useUnitFilters()
  const query = useGet('/performance/evaluations', { year, semester, ...state })
  const [dialog, setDialog] = useState(null)
  return (
    <>
      <PageHeader title="Evaluasi" description="Temuan dan rekomendasi evaluasi otomatis menjadi tindak lanjut yang dapat dipantau." actions={can('evaluations.manage') && <Button variant="primary" icon={Plus} onClick={() => setDialog({})}>Buat evaluasi</Button>} />
      <FilterBar state={state} set={set} filters={[{ name: 'type', label: 'Semua jenis', options: TYPES }, ...filters(state)]} />
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => setDialog(r.id)} columns={[
        { key: 'title', label: 'Evaluasi', sort: 'title', render: (e) => <Cell title={e.title} sub={unitName(e)} /> }, { key: 'type', label: 'Jenis', render: (e) => TYPES.find((t) => t.value === e.type)?.label }, { key: 'evaluator', label: 'Evaluator', render: (e) => e.evaluator?.name },
        { key: 'score', label: 'Nilai', sort: 'score', align: 'right', render: (e) => <strong>{number(e.score)}</strong> }, { key: 'status', label: 'Status', render: (e) => <StatusBadge value={e.status} /> },
      ]} />}</Async>
      {dialog && typeof dialog === 'object' && <EvaluationForm values={dialog} onClose={() => setDialog(null)} />}
      {typeof dialog === 'number' && <Detail id={dialog} onClose={() => setDialog(null)} onEdit={setDialog} />}
    </>
  )
}

function EvaluationForm({ values, onClose }) {
  const units = useUnitFields()
  const { year, semester } = usePeriod()
  const programs = useGet('/programs', { year: values.year ?? year, per_page: 200 }).data?.data
  const fields = useMemo(() => [
    { name: 'title', label: 'Judul', required: true, span: 2 }, { name: 'type', label: 'Jenis evaluasi', type: 'select', required: true, options: TYPES, default: 'semester', span: 2 },
    { name: 'program_id', label: 'Program kerja', type: 'select', required: true, span: 2, when: (v) => v.type === 'program', options: programs?.map((p) => ({ value: p.id, label: `${p.name} — ${unitName(p)}` })) },
    ...units.map((u) => ({ ...u, when: (v) => v.type !== 'program' })),
    { name: 'year', label: 'Tahun akademik', type: 'number', required: true, default: year }, { name: 'semester', label: 'Semester', type: 'select', required: true, options: SEMESTERS, default: semester || 'odd' },
    { name: 'score', label: 'Nilai (0–100)', type: 'number', min: 0, max: 100, hint: 'Kosongkan untuk memakai nilai kinerja dari sistem.' },
    { name: 'analysis', label: 'Analisis pencapaian', type: 'textarea' }, { name: 'notes', label: 'Catatan perbaikan', type: 'textarea' },
    { name: 'findings', label: 'Temuan', type: 'rows', grid: 'sm:grid-cols-[3fr_1fr]', fields: [{ name: 'description', label: 'Uraian', required: true }, { name: 'severity', label: 'Tingkat', type: 'select', required: true, default: 'medium', options: [{ value: 'low', label: 'Rendah' }, { value: 'medium', label: 'Sedang' }, { value: 'high', label: 'Tinggi' }] }] },
  ], [units, programs, year, semester])
  return <FormDialog title={values.id ? 'Ubah evaluasi' : 'Buat evaluasi'} fields={fields} values={values} method={values.id ? 'put' : 'post'} url={`/performance/evaluations${values.id ? `/${values.id}` : ''}`} onClose={onClose} />
}

function Detail({ id, onClose, onEdit }) {
  const query = useGet(`/performance/evaluations/${id}`)
  const act = useAction()
  const can = useCan()
  const me = useSession((s) => s.user.id)
  const [recommend, setRecommend] = useState(false)
  const finalize = async () => { if (await confirmAction({ title: 'Finalkan evaluasi?', body: 'Evaluasi final masuk rapor kinerja dan tidak dapat diubah.', action: 'Finalkan' })) act('post', `/performance/evaluations/${id}/finalize`, null, { success: 'Evaluasi final.' }) }
  const remove = async () => { if (await confirmAction({ title: 'Arsipkan evaluasi?', action: 'Arsipkan', danger: true }) && await act('delete', `/performance/evaluations/${id}`)) onClose() }
  return (
    <Modal open side title="Detail evaluasi" onClose={onClose}>
      <Async query={query}>{({ data: e }) => (
        <div className="space-y-6">
          <div><p className="text-base font-bold">{e.title}</p><p className="mt-1 flex items-center gap-2 text-muted"><StatusBadge value={e.status} />{unitName(e)} · {semesterName(e.semester)} {e.year}</p></div>
          <Facts items={[['Nilai', number(e.score)], ['Evaluator', e.evaluator?.name], e.program && ['Program', <Link key="p" className="link" to={`/programs/${e.program.id}`}>{e.program.name}</Link>]]} />
          {e.analysis && <section><h3 className="font-bold">Analisis</h3><p className="whitespace-pre-wrap">{e.analysis}</p></section>}{e.notes && <section><h3 className="font-bold">Catatan perbaikan</h3><p className="whitespace-pre-wrap">{e.notes}</p></section>}
          <div className="flex flex-wrap gap-2">{can('evaluations.manage') && <Button variant="primary" onClick={() => setRecommend(true)}>Buat rekomendasi</Button>}{e.status === 'draft' && e.evaluator_id === me && <><Button icon={Pencil} onClick={() => onEdit(e)}>Ubah</Button><Button onClick={finalize}>Finalkan</Button><Button icon={Trash2} onClick={remove}>Arsipkan</Button></>}</div>
          <section><h3 className="mb-2 font-bold">Temuan</h3><ul className="space-y-2">{e.findings.map((f) => <li key={f.id} className="flex items-start gap-3"><FindingBadge value={f.severity} /><span>{f.description}</span></li>)}{!e.findings.length && <li className="text-muted">Tidak ada temuan.</li>}</ul></section>
          <section><h3 className="mb-2 font-bold">Rekomendasi dan tindak lanjut</h3><ul className="divide-y divide-line">{e.recommendations.map((r) => <li key={r.id} className="py-2.5"><p className="flex items-start justify-between gap-3">{r.description}<PriorityBadge value={r.priority} /></p>{r.follow_ups.map((f) => <Link key={f.id} to={`/follow-ups/${f.id}`} className="mt-1 flex items-center gap-2 text-xs text-muted hover:underline"><StatusBadge value={f.status} />{f.pic?.name} · {date(f.due_date)}</Link>)}</li>)}{!e.recommendations.length && <li className="text-muted">Belum ada rekomendasi.</li>}</ul></section>
          <section><h3 className="mb-2 font-bold">Diskusi</h3><Discussion type="evaluation" id={e.id} /></section>
          {recommend && <FormDialog title="Buat rekomendasi" fields={RECOMMEND_FIELDS} url={`/performance/evaluations/${id}/recommendations`} success="Rekomendasi dan tindak lanjut dibuat." onClose={() => setRecommend(false)} />}
        </div>
      )}</Async>
    </Modal>
  )
}
