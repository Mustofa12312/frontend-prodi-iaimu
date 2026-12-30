import { useState } from 'react'
import { Link } from 'react-router'
import { Async, Badge, Empty, Facts, Modal, PageHeader, Progress } from '@/components/ui'
import { RankBars, TrendChart } from '@/components/charts'
import { DataTable, useListState } from '@/components/tables/DataTable'
import { useOptions } from '@/components/unitFields'
import { useGet, usePeriod } from '@/hooks/useApi'
import { date, number, percent, rupiah, semesterName } from '@/utils/format'

const GRADE = { 'Sangat Baik': 'green', Baik: 'blue', Cukup: 'amber', 'Perlu Perbaikan': 'red' }
const Grade = ({ value }) => (value ? <Badge tone={GRADE[value]}>{value}</Badge> : <span className="text-muted">Belum ada data</span>)

export default function PerformancePage() {
  const [state, set] = useListState()
  const { year, semester } = usePeriod()
  const o = useOptions()
  const level = state.level ?? 'study_program'
  const query = useGet('/performance/dashboard', { year, semester, level, faculty_id: state.faculty_id })
  return (
    <>
      <PageHeader title="Kinerja program studi" description={`Perbandingan pada periode dan parameter yang sama, ${semester ? semesterName(semester) : 'setahun'} ${year}. Pilih prodi untuk membuka rapor.`} />
      <div className="mb-3 flex flex-wrap gap-2">
        {o.faculties.length > 1 && <select aria-label="Tingkat" className="input w-auto" value={level} onChange={(e) => set({ level: e.target.value, faculty_id: '' })}><option value="study_program">Per program studi</option><option value="faculty">Per fakultas</option></select>}
        {level === 'study_program' && o.faculties.length > 1 && <select aria-label="Fakultas" className="input w-auto" value={state.faculty_id ?? ''} onChange={(e) => set({ faculty_id: e.target.value })}><option value="">Semua fakultas</option>{o.faculties.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</select>}
      </div>
      <Async query={query}>{({ data, labels, weights }) => <>
        <DataTable rows={data} onRow={level === 'study_program' ? (r) => set({ unit: r.id }) : undefined} columns={[
          { key: 'name', label: 'Unit', render: (r) => <div className="min-w-52"><p className="font-semibold">{r.name}</p>{r.faculty && <p className="text-xs text-muted">{r.faculty}</p>}</div> },
          { key: 'score', label: 'Nilai', align: 'right', render: (r) => <strong className="text-base">{number(r.score)}</strong> }, { key: 'grade', label: 'Predikat', render: (r) => <Grade value={r.grade} /> },
          ...Object.entries(labels).map(([k, label]) => ({ key: k, label: `${label} (${weights[k]}%)`, align: 'right', render: (r) => percent(r.components[k]) })),
        ]} />
        <p className="mt-3 max-w-3xl text-muted">Nilai adalah rata-rata tertimbang. Parameter yang belum memiliki data ditandai “–” dan bobotnya dialihkan ke parameter lain, bukan dihitung nol.</p>
      </>}</Async>
      {state.unit && <Scorecard id={state.unit} year={year} semester={semester} onClose={() => set({ unit: '' })} />}
    </>
  )
}

function Scorecard({ id, year, semester, onClose }) {
  const query = useGet(`/performance/scorecards/${id}`, { year, semester })
  const [showTable, setShowTable] = useState(false)
  return (
    <Modal open side title="Rapor kinerja prodi" onClose={onClose}>
      <Async query={query}>{({ data: s }) => (
        <div className="space-y-6">
          <div className="flex items-end justify-between gap-4"><div><p className="text-lg font-bold">{s.study_program.name}</p><p className="text-muted">{s.study_program.faculty.name}</p></div><div className="text-right"><p className="text-4xl font-bold tracking-tight tabular-nums">{number(s.score)}</p><Grade value={s.grade} /></div></div>
          <RankBars max={100} format={percent} rows={Object.entries(s.labels).map(([k, label]) => ({ id: k, label, value: s.components[k] }))} />
          <Facts items={[['Progres program', <Progress key="p" value={s.progress} />], ['Akreditasi', s.study_program.accreditation_grade ? `${s.study_program.accreditation_grade}, berlaku sampai ${date(s.study_program.accreditation_expires_at)}` : 'Belum tercatat'], ['Anggaran disetujui', rupiah(s.budget.approved)], ['Realisasi', rupiah(s.budget.realized)]]} />
          <section><div className="mb-2 flex justify-between"><h3 className="font-bold">Riwayat capaian</h3><button type="button" className="link text-xs" onClick={() => setShowTable(!showTable)}>{showTable ? 'Lihat grafik' : 'Lihat tabel'}</button></div>
            {!s.history.some((h) => h.score !== null) ? <p className="text-muted">Belum ada riwayat nilai.</p> : showTable ? <ul className="divide-y divide-line">{s.history.map((h) => <li key={h.period} className="flex justify-between py-1.5">{h.period}<strong>{number(h.score)}</strong></li>)}</ul> : <TrendChart x="period" height={180} domain={[0, 100]} data={s.history} series={[{ key: 'score', label: 'Nilai' }]} />}
          </section>
          <section><h3 className="mb-2 font-bold">Evaluasi dan catatan perbaikan</h3>
            {s.evaluations.map((e) => <article key={e.id} className="border-t border-line py-3"><p className="flex justify-between font-semibold"><span>{e.title}</span><span>{number(e.score)}</span></p><p className="text-xs text-muted">{e.evaluator?.name} · {date(e.created_at)}</p>{e.notes && <p className="mt-1">{e.notes}</p>}</article>)}
            {!s.evaluations.length && <Empty title="Belum ada evaluasi final" />}<Link className="link" to="/evaluations">Buka semua evaluasi</Link>
          </section>
        </div>
      )}</Async>
    </Modal>
  )
}
