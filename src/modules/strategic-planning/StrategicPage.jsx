import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, Empty, IconButton, PageHeader, Panel, Progress, StatusBadge } from '@/components/ui'
import { FormDialog } from '@/components/forms/FormDialog'
import { useAction, useCan, useGet, usePeriod } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { percent } from '@/utils/format'

const PLAN = [
  { name: 'name', label: 'Nama rencana', required: true, span: 2 }, { name: 'year_start', label: 'Tahun awal', type: 'number', required: true }, { name: 'year_end', label: 'Tahun akhir', type: 'number', required: true },
  { name: 'vision', label: 'Visi', type: 'textarea', required: true }, { name: 'missions', label: 'Misi', type: 'lines', required: true, rows: 5, hint: 'Satu misi per baris.' }, { name: 'is_active', label: 'Rencana aktif', type: 'checkbox' },
]

export default function StrategicPage() {
  const manage = useCan()('strategic.manage')
  const { year } = usePeriod()
  const list = useGet('/strategic-plans')
  const [chosen, setChosen] = useState(null)
  const [dialog, setDialog] = useState(null)
  const plans = list.data?.data ?? []
  const id = chosen ?? (plans.find((p) => p.is_active) ?? plans[0])?.id
  const query = useGet(`/strategic-plans/${id}`, { year }, { enabled: Boolean(id) })
  return (
    <>
      <PageHeader title="Rencana strategis" description="Visi → misi → tujuan → sasaran → indikator → program kerja."
        actions={<>{plans.length > 1 && <select aria-label="Pilih rencana" className="input w-auto" value={id} onChange={(e) => setChosen(Number(e.target.value))}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}{manage && <Button variant="primary" icon={Plus} onClick={() => setDialog({ plan: {} })}>Tambah rencana</Button>}</>} />
      {list.isSuccess && !plans.length ? <div className="panel"><Empty title="Belum ada rencana strategis">Tambahkan visi, misi, tujuan, dan sasaran agar program kerja dapat dikaitkan.</Empty></div>
        : <Async query={query}>{({ data }) => <Plan plan={data} manage={manage} setDialog={setDialog} onDeleted={() => setChosen(null)} />}</Async>}
      {dialog?.plan && <FormDialog title={dialog.plan.id ? 'Ubah rencana' : 'Tambah rencana'} fields={PLAN} values={dialog.plan} method={dialog.plan.id ? 'put' : 'post'} url={`/strategic-plans${dialog.plan.id ? `/${dialog.plan.id}` : ''}`} onClose={() => setDialog(null)} />}
      {dialog?.goal && <GoalDialog planId={id} goal={dialog.goal} onClose={() => setDialog(null)} />}
    </>
  )
}

function GoalDialog({ planId, goal, onClose }) {
  const objective = goal.type === 'objective'
  const fields = useMemo(() => [{ name: 'code', label: 'Kode', required: true }, { name: 'description', label: objective ? 'Sasaran strategis' : 'Tujuan strategis', type: 'textarea', required: true }, { name: 'evaluation_note', label: 'Catatan evaluasi strategi', type: 'textarea' }], [objective])
  return <FormDialog title={`${goal.id ? 'Ubah' : 'Tambah'} ${objective ? 'sasaran' : 'tujuan'}`} fields={fields} values={goal} method={goal.id ? 'put' : 'post'} url={`/strategic-plans/${planId}/goals${goal.id ? `/${goal.id}` : ''}`} transform={(v) => ({ ...v, type: goal.type, ...(objective && { parent_id: goal.parent_id }) })} onClose={onClose} />
}

function Plan({ plan, manage, setDialog, onDeleted }) {
  const act = useAction()
  const removePlan = async () => { if (await confirmAction({ title: 'Arsipkan rencana strategis?', body: plan.name, action: 'Arsipkan', danger: true }) && await act('delete', `/strategic-plans/${plan.id}`, null, { success: 'Rencana diarsipkan.' })) onDeleted() }
  const remove = async (g) => { if (await confirmAction({ title: 'Arsipkan bagian ini?', body: `${g.code} — ${g.description}`, action: 'Arsipkan', danger: true })) act('delete', `/strategic-plans/${plan.id}/goals/${g.id}`) }
  const tools = (g) => manage && <span className="flex shrink-0"><IconButton icon={Pencil} label={`Ubah ${g.code}`} onClick={() => setDialog({ goal: g })} /><IconButton icon={Trash2} label={`Arsipkan ${g.code}`} onClick={() => remove(g)} /></span>
  return (
    <div className="space-y-5">
      <Panel title={`${plan.name}`} actions={manage && <span className="flex gap-2"><Button small icon={Pencil} onClick={() => setDialog({ plan })}>Ubah</Button><Button small icon={Trash2} onClick={removePlan}>Arsipkan</Button></span>}>
        <p className="max-w-4xl text-lg leading-snug font-semibold">{plan.vision}</p>
        <ol className="mt-3 max-w-4xl list-decimal space-y-1 pl-5 text-muted">{plan.missions.map((m) => <li key={m}>{m}</li>)}</ol>
      </Panel>
      {plan.goals.map((g) => (
        <section key={g.id} className="panel">
          <div className="flex items-start gap-3 border-b border-line px-6 py-4"><strong className="text-primary-text">{g.code}</strong><h2 className="flex-1 font-semibold text-ink">{g.description}</h2>{tools(g)}</div>
          <ul className="divide-y divide-line">
            {g.objectives.map((o) => (
              <li key={o.id} className="px-4 py-4">
                <div className="flex items-start gap-3"><strong className="text-primary-text">{o.code}</strong><p className="flex-1 font-semibold text-ink">{o.description}</p>{o.achievement !== null && <Progress value={o.achievement} className="w-36" label="Capaian sasaran" />}{tools(o)}</div>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <div><h3 className="mb-1 text-xs text-muted">Indikator</h3><ul className="space-y-1">{o.indicators.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{i.code} {i.name}</span><span className="font-semibold tabular-nums">{percent(i.achievement)}</span></li>)}{!o.indicators.length && <li className="text-muted">Belum ada indikator.</li>}</ul></div>
                  <div><h3 className="mb-1 text-xs text-muted">Program pendukung ({o.programs.length})</h3><ul className="space-y-1">{o.programs.slice(0, 5).map((p) => <li key={p.id} className="flex justify-between gap-3"><Link className="link min-w-0 truncate" to={`/programs/${p.id}`}>{p.name}</Link><StatusBadge value={p.status} /></li>)}{o.programs.length > 5 && <li className="text-muted">dan {o.programs.length - 5} program lain</li>}{!o.programs.length && <li className="text-muted">Belum ada program terkait.</li>}</ul></div>
                </div>
                {o.evaluation_note && <p className="mt-3 text-muted">Evaluasi: {o.evaluation_note}</p>}
              </li>
            ))}
            {!g.objectives.length && <li className="px-4 py-4 text-muted">Belum ada sasaran.</li>}
          </ul>
          {manage && <div className="border-t border-line px-4 py-2.5"><Button small variant="ghost" icon={Plus} onClick={() => setDialog({ goal: { type: 'objective', parent_id: g.id } })}>Tambah sasaran</Button></div>}
        </section>
      ))}
      {manage && <Button icon={Plus} onClick={() => setDialog({ goal: { type: 'goal' } })}>Tambah tujuan</Button>}
    </div>
  )
}
