import { useMemo, useState } from 'react'
import { addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { id as locale } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, Facts, IconButton, Modal, PageHeader, StatusBadge } from '@/components/ui'
import { Attachments } from '@/components/Attachments'
import { Discussion } from '@/components/Discussion'
import { FilterBar, useListState } from '@/components/tables/DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useUnitFields, useUnitFilters } from '@/components/unitFields'
import { pick } from '@/constants/labels'
import { useAction, useCan, useGet } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { useSession } from '@/stores/session'
import { cx, dateTime, dayKey, time, unitName } from '@/utils/format'

const WEEK = { weekStartsOn: 1 }
const RANGE = {
  month: (d) => [startOfWeek(startOfMonth(d), WEEK), endOfWeek(endOfMonth(d), WEEK)], week: (d) => [startOfWeek(d, WEEK), endOfWeek(d, WEEK)], day: (d) => [startOfDay(d), startOfDay(d)],
}
const STEP = { month: addMonths, week: addWeeks, day: addDays }

export default function AgendaPage() {
  const [state, set] = useListState()
  const can = useCan()
  const filters = useUnitFilters()
  const view = state.view ?? 'month'
  const [cursor, setCursor] = useState(new Date())
  const [dialog, setDialog] = useState(null)
  const [from, to] = RANGE[view](cursor)
  const query = useGet('/events', { ...state, view: undefined, from: dayKey(from), to: dayKey(to), per_page: 200 })
  const days = eachDayOfInterval({ start: from, end: to })
  const title = view === 'month' ? format(cursor, 'MMMM yyyy', { locale }) : view === 'week' ? `${format(from, 'd MMM', { locale })} – ${format(to, 'd MMM yyyy', { locale })}` : format(cursor, 'EEEE, d MMMM yyyy', { locale })
  return (
    <>
      <PageHeader title="Agenda kegiatan" description="Agenda institusi, fakultas, dan prodi sesuai kewenangan Anda." actions={can('events.manage') && <Button variant="primary" icon={Plus} onClick={() => setDialog({ form: {} })}>Tambah agenda</Button>} />
      <FilterBar state={state} set={set} filters={[...filters(state), { name: 'status', label: 'Semua status', options: pick(['scheduled', 'ongoing', 'completed', 'cancelled']) }]} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <IconButton icon={ChevronLeft} label="Sebelumnya" onClick={() => setCursor(STEP[view](cursor, -1))} /><IconButton icon={ChevronRight} label="Berikutnya" onClick={() => setCursor(STEP[view](cursor, 1))} /><h2 className="text-base font-bold">{title}</h2>
        <Button small className="ml-1" onClick={() => setCursor(new Date())}>Hari ini</Button>
        <div role="group" aria-label="Tampilan kalender" className="ml-auto flex rounded-[10px] bg-surface-high/70 p-0.5">{[['month', 'Bulan'], ['week', 'Minggu'], ['day', 'Hari']].map(([k, l]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => set({ view: k === 'month' ? '' : k })} className={cx('rounded-[8px] px-3 py-1.5 text-[13px] font-medium transition-colors', view === k ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink')}>{l}</button>)}</div>
      </div>
      <Async query={query}>{({ data, meta }) => {
        const on = (d) => data.filter((e) => e.starts_at.slice(0, 10) <= dayKey(d) && e.ends_at.slice(0, 10) >= dayKey(d))
        const chip = (e) => <button key={e.id} type="button" title={e.title} onClick={() => setDialog({ id: e.id })} className={cx('block w-full truncate rounded-[6px] px-1.5 py-1 text-left text-xs font-medium transition-colors', e.status === 'cancelled' ? 'bg-surface-container text-muted line-through' : 'bg-primary-tint text-primary-text hover:bg-primary hover:text-white')}>{time(e.starts_at)} {e.title}</button>
        return <>
          {view === 'month' && <div className="panel hidden grid-cols-7 gap-px overflow-hidden bg-line md:grid">
            {days.slice(0, 7).map((d) => <div key={d} className="bg-surface-low py-2 text-center text-xs font-medium text-muted">{format(d, 'EEE', { locale })}</div>)}
            {days.map((d) => { const list = on(d); return <div key={d} className={cx('min-h-26 min-w-0 space-y-1 bg-white p-1.5', !isSameMonth(d, cursor) && 'bg-surface-low text-outline')}><button type="button" className={cx('rounded-full px-1.5 py-0.5 text-xs font-medium hover:underline', dayKey(d) === dayKey(new Date()) && 'bg-primary font-semibold text-white')} onClick={() => { setCursor(d); set({ view: 'day' }) }}>{format(d, 'd')}</button>{list.slice(0, 3).map(chip)}{list.length > 3 && <p className="text-xs text-muted">+{list.length - 3} lagi</p>}</div> })}
          </div>}
          <ul className={cx('panel divide-y divide-line overflow-hidden', view === 'month' && 'md:hidden')}>
            {days.filter((d) => view !== 'month' || on(d).length).map((d) => <li key={d} className="grid gap-2 px-5 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)]"><p className="font-semibold text-ink">{format(d, 'EEE, d MMM', { locale })}</p><div className="space-y-1.5">{on(d).map((e) => <button key={e.id} type="button" onClick={() => setDialog({ id: e.id })} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] bg-primary-tint/50 px-3.5 py-2.5 text-left transition-colors hover:bg-primary-tint"><span className="font-semibold text-ink tabular-nums">{time(e.starts_at)}–{time(e.ends_at)}</span><span className="font-medium text-ink">{e.title}</span><span className="text-xs text-muted">{[e.location, unitName(e)].filter(Boolean).join(' · ')}</span><span className="ml-auto"><StatusBadge value={e.status} /></span></button>)}{!on(d).length && <span className="text-muted">Tidak ada kegiatan</span>}</div></li>)}
            {view === 'month' && !data.length && <li className="px-4 py-6 text-center text-muted">Tidak ada kegiatan bulan ini.</li>}
          </ul>
          <p className="mt-3 text-muted">Rekap periode ini: {meta.total} kegiatan, {data.filter((e) => e.status === 'completed').length} selesai, {data.filter((e) => e.status === 'cancelled').length} dibatalkan.</p>
        </>
      }}</Async>
      {dialog?.form && <EventForm values={dialog.form} onClose={() => setDialog(null)} />}
      {dialog?.id && <EventDrawer id={dialog.id} onClose={() => setDialog(null)} onEdit={(e) => setDialog({ form: e })} />}
    </>
  )
}

function EventForm({ values, onClose }) {
  const units = useUnitFields({ institution: true })
  const act = useAction()
  const programs = useGet('/programs', { per_page: 200, status: 'approved,not_started,in_progress,late' }).data?.data
  const fields = useMemo(() => [
    { name: 'title', label: 'Nama kegiatan', required: true, span: 2 }, { name: 'starts_at', label: 'Mulai', type: 'datetime', required: true }, { name: 'ends_at', label: 'Selesai', type: 'datetime', required: true }, { name: 'location', label: 'Lokasi' }, { name: 'organizer', label: 'Penyelenggara' }, ...units,
    { name: 'program_id', label: 'Program kerja terkait', type: 'select', options: programs?.map((p) => ({ value: p.id, label: p.name })) }, { name: 'responsible_id', label: 'Penanggung jawab', type: 'person' },
    { name: 'reminder_minutes', label: 'Pengingat', type: 'select', required: true, default: 1440, options: [[0, 'Tanpa pengingat'], [60, '1 jam sebelumnya'], [1440, '1 hari sebelumnya'], [4320, '3 hari sebelumnya'], [10080, '1 minggu sebelumnya']].map(([value, label]) => ({ value, label })) },
    { name: 'status', label: 'Status', type: 'select', required: true, default: 'scheduled', options: pick(['scheduled', 'ongoing', 'completed', 'cancelled']) }, { name: 'participant_ids', label: 'Peserta', type: 'people' }, { name: 'description', label: 'Deskripsi', type: 'textarea' },
  ], [units, programs])
  const url = `/events${values.id ? `/${values.id}` : ''}`
  const method = values.id ? 'put' : 'post'
  const conflict = (error, payload) => {
    const list = error.response?.status === 409 && error.response.data.details?.conflicts
    if (!list) return false
    confirmAction({ title: 'Jadwal berbenturan', action: 'Tetap simpan', body: list.map((c) => `${c.title} (${dateTime(c.starts_at)}${c.same_location ? ', lokasi sama' : ''}${c.participants.length ? `, peserta: ${c.participants.join(', ')}` : ''})`).join('; ') })
      .then(async (ok) => { if (ok && await act(method, url, { ...payload, ignore_conflicts: true }, { success: 'Agenda tersimpan.' })) onClose() })
    return true
  }
  return <FormDialog title={values.id ? 'Ubah agenda' : 'Tambah agenda'} fields={fields} values={{ ...values, participant_ids: values.participants?.map((p) => p.id) }} method={method} url={url} onError={conflict} onClose={onClose} />
}

function EventDrawer({ id, onClose, onEdit }) {
  const query = useGet(`/events/${id}`)
  const act = useAction()
  const can = useCan()
  const me = useSession((s) => s.user.id)
  const remove = async () => { if (await confirmAction({ title: 'Arsipkan agenda ini?', action: 'Arsipkan', danger: true }) && await act('delete', `/events/${id}`, null, { success: 'Agenda diarsipkan.' })) onClose() }
  return (
    <Modal open side title="Detail agenda" onClose={onClose}>
      <Async query={query}>{({ data: e }) => { const mine = e.participants.find((p) => p.id === me); return (
        <div className="space-y-6">
          <div><p className="text-base font-bold">{e.title}</p><div className="mt-1 flex items-center gap-2"><StatusBadge value={e.status} />{e.approval_status !== 'draft' && <StatusBadge value={e.approval_status} />}</div></div>
          <Facts items={[['Waktu', `${dateTime(e.starts_at)} – ${format(parseISO(e.ends_at), 'd MMM, HH.mm', { locale })}`], ['Lokasi', e.location], ['Unit pelaksana', unitName(e)], ['Penyelenggara', e.organizer], ['Penanggung jawab', e.responsible?.name], ['Program kerja', e.program?.name]]} />
          {e.description && <p className="whitespace-pre-wrap">{e.description}</p>}
          <div className="flex flex-wrap gap-2">
            {mine && <><Button small variant={mine.pivot.response === 'accepted' ? 'primary' : 'secondary'} onClick={() => act('post', `/events/${id}/respond`, { response: 'accepted' }, { success: 'Kehadiran dikonfirmasi.' })}>Hadir</Button><Button small variant={mine.pivot.response === 'declined' ? 'primary' : 'secondary'} onClick={() => act('post', `/events/${id}/respond`, { response: 'declined' }, { success: 'Konfirmasi tersimpan.' })}>Berhalangan</Button></>}
            {can('events.manage') && <><Button small icon={Pencil} onClick={() => onEdit(e)}>Ubah</Button>{['draft', 'revision'].includes(e.approval_status) && <Button small onClick={() => act('post', `/events/${id}/submit`, null, { success: 'Kegiatan diajukan.' })}>Ajukan persetujuan</Button>}<Button small icon={Trash2} onClick={remove}>Arsipkan</Button></>}
          </div>
          <section><h3 className="mb-2 font-bold">Peserta ({e.participants.length})</h3><ul className="space-y-1.5">{e.participants.map((p) => <li key={p.id} className="flex justify-between">{p.name}<StatusBadge value={p.pivot.response} /></li>)}</ul></section>
          <section><h3 className="mb-1 font-bold">Lampiran</h3><Attachments documents={e.documents} type="event" id={e.id} /></section>
          <section><h3 className="mb-2 font-bold">Diskusi</h3><Discussion type="event" id={e.id} /></section>
        </div>) }}</Async>
    </Modal>
  )
}
