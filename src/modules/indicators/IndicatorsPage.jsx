import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, Facts, IconButton, Modal, Notice, PageHeader, Progress, StatusBadge, Tabs } from '@/components/ui'
import { TrendChart, RankBars } from '@/components/charts'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { EvidenceDialog } from '@/components/forms/EvidenceDialog'
import { useOptions, useUnitFields, useUnitFilters } from '@/components/unitFields'
import { INDICATOR_TYPE, SEMESTERS, toOptions } from '@/constants/labels'
import { useAction, useCan, useDownload, useGet, usePeriod } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { useSession } from '@/stores/session'
import { date, number, percent, semesterName, today, unitName } from '@/utils/format'

const DIRECTIONS = [{ value: 'higher', label: 'Semakin tinggi semakin baik' }, { value: 'lower', label: 'Semakin rendah semakin baik' }]

export default function IndicatorsPage() {
  const [state, set] = useListState()
  const can = useCan()
  const tab = state.tab ?? 'targets'
  return (
    <>
      <PageHeader title="Indikator kinerja" description="Capaian dihitung hanya dari realisasi yang sudah divalidasi pimpinan." />
      <Tabs value={tab} onChange={(v) => set({ tab: v, search: '', type: '' })} tabs={[{ value: 'targets', label: 'Target dan capaian' }, { value: 'trend', label: 'Tren dan perbandingan' }, { value: 'definitions', label: 'Daftar indikator' }]} />
      {tab === 'targets' && <Targets state={state} set={set} canTarget={can('indicators.target')} />}
      {tab === 'trend' && <Trend />}
      {tab === 'definitions' && <Definitions state={state} set={set} manage={can('indicators.manage')} />}
    </>
  )
}

function useTargetFields(year, semester) {
  const units = useUnitFields({ institution: true })
  const indicators = useGet('/performance/indicators', { per_page: 200, active: 1 }).data?.data
  return useMemo(() => [
    { name: 'performance_indicator_id', label: 'Indikator', type: 'select', required: true, span: 2, options: indicators?.map((i) => ({ value: i.id, label: `${i.code} — ${i.name} (${i.unit})` })) }, ...units,
    { name: 'year', label: 'Tahun akademik', type: 'number', required: true, default: year }, { name: 'semester', label: 'Semester', type: 'select', required: true, options: SEMESTERS, default: semester || 'odd' },
    { name: 'target_value', label: 'Nilai target', type: 'number', required: true }, { name: 'responsible_id', label: 'Penanggung jawab', type: 'person' },
  ], [indicators, units, year, semester])
}

function Targets({ state, set, canTarget }) {
  const { year, semester } = usePeriod()
  const filters = useUnitFilters()
  const fields = useTargetFields(year, semester)
  const query = useGet('/performance/indicator-targets', { year, semester, ...state, tab: undefined })
  const [dialog, setDialog] = useState(null)
  return (
    <>
      <FilterBar state={state} set={set} filters={[{ name: 'type', label: 'Semua jenis', options: toOptions(INDICATOR_TYPE) }, ...filters(state), { name: 'needs_validation', label: 'Semua validasi', options: [{ value: '1', label: 'Perlu validasi' }] }]}>{canTarget && <Button variant="primary" icon={Plus} className="ml-auto" onClick={() => setDialog('create')}>Tetapkan target</Button>}</FilterBar>
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => setDialog(r.id)} columns={[
        { key: 'name', label: 'Indikator', render: (t) => <Cell title={t.indicator.name} sub={`${t.indicator.code} · ${unitName(t)}`} /> },
        { key: 'type', label: 'Jenis', render: (t) => INDICATOR_TYPE[t.indicator.type] },
        { key: 'target', label: 'Target', align: 'right', render: (t) => `${number(t.target_value)} ${t.indicator.unit}` },
        { key: 'actual', label: 'Realisasi', align: 'right', render: (t) => (t.latest_validated ? `${number(t.latest_validated.value)} ${t.indicator.unit}` : 'Belum tervalidasi') },
        { key: 'achievement', label: 'Capaian', render: (t) => <Progress value={t.achievement} label="Capaian" className="w-28 sm:w-36" /> },
      ]} />}</Async>
      {dialog === 'create' && <FormDialog title="Tetapkan target indikator" fields={fields} url="/performance/indicator-targets" onClose={() => setDialog(null)} />}
      {typeof dialog === 'number' && <TargetDrawer id={dialog} fields={fields} onClose={() => setDialog(null)} />}
    </>
  )
}

const REALIZE = [{ name: 'value', label: 'Nilai realisasi', type: 'number', required: true }, { name: 'measured_at', label: 'Tanggal pengukuran', type: 'date', required: true, default: today() }, { name: 'note', label: 'Catatan', type: 'textarea' }, { name: 'file', label: 'Bukti pendukung', type: 'file' }]
const CHANGE = [{ name: 'target_value', label: 'Target baru', type: 'number', required: true }, { name: 'reason', label: 'Alasan', type: 'textarea', required: true, maxLength: 250 }]

function TargetDrawer({ id, fields, onClose }) {
  const query = useGet(`/performance/indicator-targets/${id}`)
  const can = useCan()
  const act = useAction()
  const download = useDownload()
  const me = useSession((s) => s.user.id)
  const [dialog, setDialog] = useState(null)
  const validate = async (r, status) => { const rejected = status === 'rejected'; const ok = await confirmAction({ title: rejected ? 'Tolak realisasi?' : 'Validasi realisasi?', action: rejected ? 'Tolak' : 'Validasi', danger: rejected, note: rejected ? 'required' : 'optional' }); if (ok) act('post', `/performance/indicator-targets/${id}/realizations/${r.id}/validate`, { status, validation_note: ok.note }, { success: 'Validasi tersimpan.' }) }
  const remove = async (t) => { if (await confirmAction({ title: 'Arsipkan target indikator?', body: `${t.indicator.code} — ${t.indicator.name}`, action: 'Arsipkan', danger: true }) && await act('delete', `/performance/indicator-targets/${id}`, null, { success: 'Target diarsipkan.' })) onClose() }
  return (
    <Modal open side title="Detail target indikator" onClose={onClose}>
      <Async query={query}>{({ data: t }) => (
        <div className="space-y-6">
          <div><p className="text-base font-bold">{t.indicator.code} — {t.indicator.name}</p><p className="text-muted">{t.indicator.definition}</p></div>
          <Progress value={t.achievement} label="Capaian" />
          <Facts items={[['Unit', unitName(t)], ['Periode', `${semesterName(t.semester)} ${t.year}`], ['Target', `${number(t.target_value)} ${t.indicator.unit}`], ['Arah penilaian', DIRECTIONS.find((d) => d.value === t.indicator.direction)?.label], ['Penanggung jawab', t.responsible?.name], ['Sasaran strategis', t.indicator.goal?.description]]} />
          {t.requested_value !== null && <Notice>Perubahan target menjadi {number(t.requested_value)} menunggu persetujuan.</Notice>}
          <div className="flex flex-wrap gap-2">{can('indicators.realize') && <Button variant="primary" onClick={() => setDialog('realize')}>Input realisasi</Button>}{can('indicators.target') && t.requested_value === null && <Button onClick={() => setDialog('change')}>Ajukan perubahan target</Button>}{can('indicators.target') && !t.realizations.length && <><Button icon={Pencil} onClick={() => setDialog('edit')}>Ubah</Button><Button icon={Trash2} onClick={() => remove(t)}>Arsipkan</Button></>}</div>
          <section><h3 className="mb-2 font-bold">Riwayat realisasi</h3>
            <ul className="divide-y divide-line">{t.realizations.map((r) => <li key={r.id} className="py-3"><div className="flex flex-wrap items-center gap-3"><strong className="tabular-nums">{number(r.value)} {t.indicator.unit}</strong><StatusBadge value={r.status} /><span className="text-xs text-muted">{date(r.measured_at)} · {r.recorder?.name}</span>{r.status === 'pending' && can('indicators.validate') && r.recorded_by !== me && <span className="ml-auto flex gap-2"><Button small onClick={() => validate(r, 'rejected')}>Tolak</Button><Button small variant="primary" onClick={() => validate(r, 'validated')}>Validasi</Button></span>}</div>{r.note && <p className="mt-1">{r.note}</p>}{r.validation_note && <p className="mt-1 text-muted">Catatan {r.validator?.name}: {r.validation_note}</p>}{r.document && <button type="button" className="link mt-1" onClick={() => download(`/documents/${r.document.id}/download`)}>Unduh bukti</button>}</li>)}{!t.realizations.length && <li className="text-muted">Belum ada realisasi.</li>}</ul>
          </section>
          {dialog === 'realize' && <EvidenceDialog title="Input realisasi" fields={REALIZE} url={`/performance/indicator-targets/${id}/realizations`} type="indicator_target" id={id} evidenceKey="document_id" evidenceTitle={() => `Bukti ${t.indicator.code} ${t.year}`} success="Realisasi dikirim untuk validasi." onClose={() => setDialog(null)} />}
          {dialog === 'change' && <FormDialog title="Ajukan perubahan target" fields={CHANGE} values={{ target_value: t.target_value }} url={`/performance/indicator-targets/${id}/request-change`} submitLabel="Ajukan" success="Perubahan target diajukan." onClose={() => setDialog(null)} />}
          {dialog === 'edit' && <FormDialog title="Ubah target indikator" fields={fields} values={t} method="put" url={`/performance/indicator-targets/${id}`} onClose={() => setDialog(null)} />}
        </div>
      )}</Async>
    </Modal>
  )
}

function Trend() {
  const indicators = useGet('/performance/indicators', { per_page: 200 }).data?.data ?? []
  const [chosen, setChosen] = useState('')
  const id = chosen || indicators[0]?.id
  const query = useGet('/performance/indicator-targets/trend', { performance_indicator_id: id }, { enabled: Boolean(id) })
  if (!indicators.length) return <div className="panel p-6 text-muted">Belum ada indikator.</div>
  const unit = indicators.find((i) => i.id === Number(id))?.unit
  return (
    <>
      <select aria-label="Indikator" className="input mb-4 max-w-xl" value={id} onChange={(e) => setChosen(e.target.value)}>{indicators.map((i) => <option key={i.id} value={i.id}>{i.code} — {i.name}</option>)}</select>
      <Async query={query}>{({ data }) => <div className="grid gap-5 xl:grid-cols-2">
        <section className="panel p-4"><h2 className="mb-3 font-bold">Target dan realisasi per semester ({unit})</h2>{data.periods.length ? <TrendChart x="period" data={data.periods} series={[{ key: 'target', label: 'Target', dashed: true }, { key: 'actual', label: 'Realisasi' }]} /> : <p className="text-muted">Belum ada target.</p>}</section>
        <section className="panel p-4"><h2 className="mb-3 font-bold">Capaian antarunit, tahun terakhir</h2><RankBars format={percent} max={100} rows={data.units.map((u, i) => ({ id: i, label: `${u.unit} (${semesterName(u.period.split('/')[1])})`, value: u.achievement })).sort((a, b) => (b.value ?? -1) - (a.value ?? -1))} /></section>
      </div>}</Async>
    </>
  )
}

function Definitions({ state, set, manage }) {
  const o = useOptions()
  const act = useAction()
  const query = useGet('/performance/indicators', { ...state, tab: undefined })
  const [dialog, setDialog] = useState(null)
  const remove = async (i) => { if (await confirmAction({ title: 'Arsipkan indikator?', body: `${i.code} — ${i.name}`, action: 'Arsipkan', danger: true })) act('delete', `/performance/indicators/${i.id}`, null, { success: 'Indikator diarsipkan.' }) }
  const fields = useMemo(() => [
    { name: 'code', label: 'Kode', required: true }, { name: 'type', label: 'Jenis', type: 'select', required: true, options: toOptions(INDICATOR_TYPE) }, { name: 'name', label: 'Nama indikator', required: true, span: 2 }, { name: 'definition', label: 'Definisi', type: 'textarea' },
    { name: 'unit', label: 'Satuan', required: true, default: '%' }, { name: 'direction', label: 'Arah penilaian', type: 'select', required: true, options: DIRECTIONS, default: 'higher' },
    { name: 'field_id', label: 'Bidang', type: 'select', options: o.fields }, { name: 'strategic_goal_id', label: 'Sasaran strategis', type: 'select', options: o.goals }, { name: 'is_active', label: 'Aktif digunakan', type: 'checkbox', default: true },
  ], [o])
  return (
    <>
      <FilterBar state={state} set={set} filters={[{ name: 'type', label: 'Semua jenis', options: toOptions(INDICATOR_TYPE) }]}>{manage && <Button variant="primary" icon={Plus} className="ml-auto" onClick={() => setDialog({})}>Tambah indikator</Button>}</FilterBar>
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} columns={[
        { key: 'name', label: 'Indikator', sort: 'code', render: (i) => <Cell title={`${i.code} — ${i.name}`} sub={i.definition} /> }, { key: 'type', label: 'Jenis', render: (i) => INDICATOR_TYPE[i.type] }, { key: 'unit', label: 'Satuan' },
        { key: 'direction', label: 'Arah', render: (i) => DIRECTIONS.find((d) => d.value === i.direction)?.label }, { key: 'field', label: 'Bidang', render: (i) => i.field?.name ?? '–' }, { key: 'active', label: 'Status', render: (i) => <StatusBadge value={i.is_active ? 'active' : 'inactive'} /> },
        manage && { key: 'edit', label: '', align: 'right', render: (i) => <span className="inline-flex"><IconButton icon={Pencil} label={`Ubah ${i.code}`} onClick={() => setDialog(i)} /><IconButton icon={Trash2} label={`Arsipkan ${i.code}`} onClick={() => remove(i)} /></span> },
      ]} />}</Async>
      {dialog && <FormDialog title={dialog.id ? 'Ubah indikator' : 'Tambah indikator'} fields={fields} values={dialog} method={dialog.id ? 'put' : 'post'} url={`/performance/indicators${dialog.id ? `/${dialog.id}` : ''}`} onClose={() => setDialog(null)} />}
    </>
  )
}
