import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { addMonths, differenceInCalendarDays, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek, subMonths } from 'date-fns'
import { id as locale } from 'date-fns/locale'
import { CalendarDays, ChartNoAxesGantt, ChevronLeft, ChevronRight, Columns3, FileDown, FileUp, LayoutGrid, Plus, Table2 } from 'lucide-react'
import { Async, Button, Empty, IconButton, Modal, PageHeader, Progress, StatusBadge } from '@/components/ui'
import { Cell, DataTable, FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useOptions, useUnitFilters } from '@/components/unitFields'
import { STATUS, pick } from '@/constants/labels'
import { useCan, useDownload, useGet, usePeriod } from '@/hooks/useApi'
import { cx, date, dayKey, rupiahShort, unitName } from '@/utils/format'
import { useProgramFields } from './programFields'

const VIEWS = [['table', 'Tabel', Table2], ['cards', 'Kartu', LayoutGrid], ['kanban', 'Kanban', Columns3], ['timeline', 'Linimasa', ChartNoAxesGantt], ['calendar', 'Kalender', CalendarDays]]
const STATUSES = ['draft', 'pending', 'revision', 'approved', 'not_started', 'in_progress', 'completed', 'late', 'cancelled']

export default function ProgramsPage() {
  const [state, set] = useListState()
  const { year, semester } = usePeriod()
  const can = useCan()
  const navigate = useNavigate()
  const download = useDownload()
  const o = useOptions()
  const unitFilters = useUnitFilters()
  const fields = useProgramFields()
  const [dialog, setDialog] = useState(null)
  const { view = 'table', ...filters } = state
  const params = { year, semester, ...filters, per_page: view === 'table' ? 15 : view === 'cards' ? 24 : 200 }
  const query = useGet('/programs', params)
  const people = useGet('/people', undefined, { staleTime: 60_000 }).data?.data ?? []
  const isTemplate = state.is_template === '1'

  return (
    <>
      <PageHeader title="Program kerja" description="Perencanaan, persetujuan, dan pelaksanaan program tiap unit."
        actions={<>
          <Button icon={FileDown} onClick={() => download('/programs/export', { year, semester, ...filters })}>Ekspor Excel</Button>
          {can('programs.manage') && <><Button icon={FileUp} onClick={() => setDialog('import')}>Impor</Button><Button variant="primary" icon={Plus} onClick={() => setDialog('create')}>Tambah program</Button></>}
        </>} />
      <FilterBar state={state} set={set} filters={[
        { name: 'status', label: 'Semua status', options: pick(STATUSES) }, ...unitFilters(state), { name: 'program_category_id', label: 'Semua kategori', options: o.categories },
        people.length > 1 && { name: 'pic_id', label: 'Semua PIC', options: people.map((p) => ({ value: p.id, label: p.name })) },
        can('programs.manage') && { name: 'is_template', label: 'Program aktif', options: [{ value: '1', label: 'Template' }] },
        { name: 'date_from', label: 'Dari', type: 'date' }, { name: 'date_to', label: 'Sampai', type: 'date' },
      ]}>
        <div role="group" aria-label="Tampilan" className="ml-auto flex rounded-[10px] bg-surface-high/70 p-0.5">
          {VIEWS.map(([key, label, Icon]) => <button key={key} type="button" aria-label={label} title={label} aria-pressed={view === key} onClick={() => set({ view: key === 'table' ? '' : key })} className={cx('grid h-8 w-9 place-items-center rounded-[8px] transition-colors', view === key ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink')}><Icon size={16} /></button>)}
        </div>
      </FilterBar>
      <Async query={query}>{({ data, meta }) => {
        if (!data.length) return <div className="panel"><Empty title={isTemplate ? 'Belum ada template' : 'Belum ada program kerja'} action={can('programs.manage') && !isTemplate && <Button variant="primary" icon={Plus} onClick={() => setDialog('create')}>Tambah program</Button>}>{isTemplate ? 'Buka detail program lalu pilih Duplikasi untuk menyimpannya sebagai template.' : 'Ubah periode atau filter, atau buat program baru untuk unit Anda.'}</Empty></div>
        const View = { cards: Cards, kanban: Kanban, timeline: Timeline, calendar: MonthGrid }[view]
        return (
          <>
            {View ? <View rows={data} /> : <DataTable rows={data} meta={meta} state={state} set={set} onRow={(r) => navigate(`/programs/${r.id}`)} columns={[
              { key: 'name', label: 'Program', sort: 'name', render: (r) => <Cell title={r.name} sub={`${r.code} · ${unitName(r)}`} /> },
              { key: 'category', label: 'Kategori', render: (r) => r.category?.name },
              { key: 'pics', label: 'PIC', render: (r) => r.pics.map((p) => p.name).join(', ') || '–' },
              { key: 'end_date', label: 'Deadline', sort: 'end_date', render: (r) => <span className="whitespace-nowrap">{date(r.end_date)}</span> },
              { key: 'budget', label: 'Anggaran', align: 'right', render: (r) => rupiahShort(r.budget?.approved_amount ?? r.budget?.proposed_amount) },
              { key: 'progress', label: 'Progres', sort: 'progress', render: (r) => <Progress value={r.progress} className="w-28 sm:w-36" /> },
              { key: 'status', label: 'Status', sort: 'status', render: (r) => <StatusBadge value={r.status} /> },
            ]} />}
            {View && meta.total > data.length && <p className="mt-3 text-muted">Menampilkan {data.length} dari {meta.total} program. Gunakan filter untuk mempersempit.</p>}
          </>
        )
      }}</Async>
      {dialog === 'create' && <FormDialog title="Tambah program kerja" fields={fields} url="/programs" success="Program disimpan sebagai draft." size="max-w-3xl" onSaved={(r) => navigate(`/programs/${r.data.id}`)} onClose={() => setDialog(null)} />}
      {dialog === 'import' && <FormDialog title="Impor program kerja" multipart url="/programs/import" submitLabel="Impor" success="Impor selesai. Program tersimpan sebagai draft." fields={IMPORT_FIELDS} onClose={() => setDialog(null)}>
        <p>Gunakan template resmi. Bila satu baris tidak valid, tidak ada data yang disimpan. <button type="button" className="link" onClick={() => download('/programs/import-template')}>Unduh template</button></p>
      </FormDialog>}
    </>
  )
}
const IMPORT_FIELDS = [{ name: 'file', label: 'Berkas Excel (.xlsx)', type: 'file', accept: '.xlsx', required: true }]

function Card({ p, compact }) {
  return (
    <Link to={`/programs/${p.id}`} className="panel apple-card-hover block p-4">
      <p className="font-semibold">{p.name}</p>
      <p className="mt-0.5 mb-3 text-xs text-muted">{unitName(p)} · {date(p.end_date)}</p>
      <Progress value={p.progress} />
      {!compact && <div className="mt-3 flex items-center justify-between gap-2"><StatusBadge value={p.status} /><span className="font-semibold tabular-nums">{rupiahShort(p.budget?.approved_amount ?? p.budget?.proposed_amount)}</span></div>}
    </Link>
  )
}
const Cards = ({ rows }) => <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{rows.map((p) => <Card key={p.id} p={p} />)}</div>

/** Status ditentukan alur persetujuan dan progres, sehingga kartu tidak dapat digeser manual. */
function Kanban({ rows }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-3">
      {STATUSES.map((s) => [s, rows.filter((r) => r.status === s)]).filter(([, list]) => list.length).map(([s, list]) => (
        <section key={s} className="w-72 shrink-0"><h2 className="mb-2 flex items-center justify-between font-bold">{STATUS[s][0]}<span className="text-muted tabular-nums">{list.length}</span></h2><div className="space-y-2">{list.map((p) => <Card key={p.id} p={p} compact />)}</div></section>
      ))}
    </div>
  )
}

const BAR = { completed: 'bg-[#198229]', late: 'bg-error', in_progress: 'bg-apple-blue', approved: 'bg-violet-600', pending: 'bg-amber-500', revision: 'bg-amber-500' }
function Timeline({ rows }) {
  const sorted = [...rows].sort((a, b) => a.start_date.localeCompare(b.start_date))
  const from = startOfMonth(parseISO(sorted[0].start_date))
  const to = endOfMonth(parseISO(rows.reduce((m, r) => (r.end_date > m ? r.end_date : m), rows[0].end_date)))
  const total = differenceInCalendarDays(to, from) + 1
  const at = (d) => (differenceInCalendarDays(d, from) / total) * 100
  const months = []
  for (let m = from; m <= to; m = addMonths(m, 1)) months.push(m)
  const now = at(new Date())
  return (
    <div className="panel overflow-x-auto">
      <div className="min-w-[860px]">
        <div className="flex border-b border-line bg-surface-low text-xs text-muted"><div className="w-64 shrink-0 px-4 py-2.5 font-semibold">Program</div><div className="relative h-9 flex-1">{months.map((m) => <span key={m.toISOString()} className="absolute top-2.5 border-l border-line pl-1.5" style={{ left: `${at(m)}%` }}>{format(m, 'MMM yy', { locale })}</span>)}</div></div>
        {sorted.map((p) => (
          <div key={p.id} className="flex border-b border-line last:border-0">
            <Link to={`/programs/${p.id}`} className="w-64 shrink-0 truncate px-4 py-2.5 font-medium text-ink hover:text-primary-text hover:underline" title={p.name}>{p.name}</Link>
            <div className="relative flex-1">
              {now >= 0 && now <= 100 && <span className="absolute inset-y-0 w-px bg-error/70" style={{ left: `${now}%` }} aria-hidden />}
              <div title={`${date(p.start_date)} – ${date(p.end_date)}, progres ${p.progress}%`} className="absolute top-3 h-3.5 overflow-hidden rounded-full bg-surface-container" style={{ left: `${at(parseISO(p.start_date))}%`, width: `${((differenceInCalendarDays(parseISO(p.end_date), parseISO(p.start_date)) + 1) / total) * 100}%` }}><div className={cx('h-full rounded-full', BAR[p.status] ?? 'bg-outline')} style={{ width: `${p.progress}%` }} /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Kalender deadline program. */
function MonthGrid({ rows }) {
  const [month, setMonth] = useState(startOfMonth(new Date()))
  const [day, setDay] = useState(null)
  const days = eachDayOfInterval({ start: startOfWeek(month, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) })
  const on = (d) => rows.filter((r) => r.end_date === dayKey(d))
  return (
    <div className="panel p-4">
      <div className="mb-3 flex flex-wrap items-center gap-1"><IconButton icon={ChevronLeft} label="Bulan sebelumnya" onClick={() => setMonth(subMonths(month, 1))} /><h2 className="min-w-36 text-center font-semibold sm:min-w-40">{format(month, 'MMMM yyyy', { locale })}</h2><IconButton icon={ChevronRight} label="Bulan berikutnya" onClick={() => setMonth(addMonths(month, 1))} /><span className="text-xs text-muted sm:ml-2">Tanggal deadline program</span></div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[600px] grid-cols-7 gap-px overflow-hidden rounded-[12px] bg-line ring-1 ring-line">
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => <div key={d} className="bg-surface-low py-2 text-center text-xs font-medium text-muted">{d}</div>)}
          {days.map((d) => { const list = on(d); return (
            <div key={d.toISOString()} className={cx('min-h-20 min-w-0 bg-white p-1.5', !isSameMonth(d, month) && 'bg-surface-low text-outline')}>
              <span className={cx('inline-block text-xs font-medium', dayKey(d) === dayKey(new Date()) && 'rounded-full bg-primary px-1.5 py-0.5 font-semibold text-white')}>{format(d, 'd')}</span>
              {list.slice(0, 2).map((p) => <Link key={p.id} to={`/programs/${p.id}`} title={p.name} className="mt-1 block truncate rounded-[6px] bg-primary-tint px-1.5 py-0.5 text-xs font-medium text-primary-text hover:bg-primary hover:text-white">{p.name}</Link>)}
              {list.length > 2 && <button type="button" className="link mt-1 text-xs" onClick={() => setDay(d)}>+{list.length - 2} lagi</button>}
            </div>) })}
        </div>
      </div>
      <Modal open={Boolean(day)} title={day ? format(day, 'd MMMM yyyy', { locale }) : ''} onClose={() => setDay(null)}><div className="space-y-2">{day && on(day).map((p) => <Card key={p.id} p={p} />)}</div></Modal>
    </div>
  )
}
