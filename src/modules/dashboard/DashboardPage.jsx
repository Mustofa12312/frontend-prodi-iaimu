import { Link, useNavigate } from 'react-router'
import { Async, Badge, Empty, Notice, PageHeader, Panel, Progress, StatStrip, StatusBadge } from '@/components/ui'
import { ColumnChart, RankBars, StatusBar } from '@/components/charts'
import { ACTION, SUBJECT, roleName } from '@/constants/labels'
import { useCan, useGet, usePeriod } from '@/hooks/useApi'
import { useSession } from '@/stores/session'
import { ago, date, dateTime, number, percent, rupiahShort, semesterName, unitName } from '@/utils/format'

/** Susunan angka utama per peran; datanya sudah dibatasi cakupan oleh API. */
const stat = {
  faculties: (s) => ({ label: 'Fakultas', value: number(s.faculties), to: '/organization' }),
  prodi: (s) => ({ label: 'Program studi', value: number(s.study_programs), to: '/organization' }),
  programs: (s) => ({ label: 'Program kerja', value: number(s.programs), to: '/programs' }),
  progress: (s) => ({ label: 'Rata-rata progres', value: percent(s.average_progress) }),
  indicator: (s) => ({ label: 'Capaian indikator', value: percent(s.indicator_achievement), to: '/indicators' }),
  accreditation: (s) => ({ label: 'Kesiapan akreditasi', value: percent(s.accreditation_readiness), hint: `${number(s.documents_incomplete)} dokumen belum valid`, to: '/accreditation' }),
  budget: (s) => ({ label: 'Serapan anggaran', value: percent(s.budget_absorption), hint: `${rupiahShort(s.budget_realized)} dari ${rupiahShort(s.budget_approved)}`, to: '/budgets' }),
  followUps: (s) => ({ label: 'Tindak lanjut terbuka', value: number(s.open_follow_ups), hint: s.late_follow_ups ? `${s.late_follow_ups} terlambat` : undefined, alert: s.late_follow_ups > 0, to: '/follow-ups' }),
  approvals: (s) => ({ label: 'Menunggu persetujuan', value: number(s.pending_approvals), to: '/approvals' }),
  instructions: (s) => ({ label: 'Instruksi berjalan', value: number(s.open_instructions), to: '/instructions' }),
  reports: (s) => ({ label: 'Laporan belum selesai', value: number(s.reports_unfinished), to: '/reports' }),
  tasks: (s) => ({ label: 'Tugas terbuka', value: number(s.my_open_tasks), to: '/my-tasks' }),
}
const LAYOUT = {
  super_admin: ['faculties', 'prodi', 'programs', 'progress', 'followUps'],
  rektor: ['prodi', 'programs', 'progress', 'indicator', 'accreditation', 'budget', 'followUps', 'approvals'],
  wakil_rektor: ['programs', 'progress', 'indicator', 'budget', 'instructions', 'followUps', 'approvals'],
  dekan: ['prodi', 'programs', 'progress', 'indicator', 'accreditation', 'budget', 'approvals', 'followUps'],
  kaprodi: ['programs', 'progress', 'indicator', 'accreditation', 'budget', 'reports', 'followUps'],
  operator: ['tasks', 'programs', 'progress', 'followUps'],
  auditor: ['followUps'],
}

export default function DashboardPage() {
  const user = useSession((s) => s.user)
  const { year, semester } = usePeriod()
  const query = useGet('/dashboard', { year, semester })
  return (
    <>
      <PageHeader title={`Dashboard ${roleName(user.primary_role) ?? ''}`} description={`Periode ${semester ? `${semesterName(semester)} ` : ''}${year}/${year + 1}`} />
      <Async query={query}>{({ data }) => <Content data={data} role={user.primary_role} />}</Async>
    </>
  )
}

function Content({ data, role }) {
  const can = useCan()
  const navigate = useNavigate()
  const { stats, units, system } = data
  const keys = LAYOUT[role] ?? ['programs', 'progress', 'followUps']
  const top = keys.length > 6 ? keys.slice(0, 4) : keys
  const rest = keys.length > 6 ? keys.slice(4) : []

  return (
    <div className="space-y-5">
      {system?.study_programs_without_head.length > 0 && (
        <Notice>Belum ada Kaprodi untuk: {system.study_programs_without_head.join(', ')}. <Link className="link" to="/users">Atur pengguna</Link></Notice>
      )}

      <section aria-label="Ringkasan Metrik Utama" className="space-y-4">
        <StatStrip className="mb-0" items={top.map((k) => stat[k](stats))} />
        {rest.length > 0 && <StatStrip className="mb-0" items={rest.map((k) => stat[k](stats))} />}
        {system && (
          <StatStrip
            className="mb-0"
            items={[
              { label: 'Pengguna aktif', value: `${system.active_users} / ${system.users}`, to: '/users' },
              { label: 'Masuk 30 hari terakhir', value: number(system.active_last_30_days) },
              { label: 'Login 7 hari terakhir', value: number(system.logins_7_days) },
              { label: 'Aktivitas 7 hari terakhir', value: number(system.activities_7_days), to: '/audit-logs' },
            ]}
          />
        )}
      </section>

      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {units.rows.length > 0 && (
          <Panel
            className="lg:col-span-7"
            title={units.level === 'faculty' ? 'Nilai kinerja fakultas' : 'Nilai kinerja program studi'}
            actions={<Link className="link text-[13px]" to="/performance">Bandingkan rinci</Link>}
          >
            <RankBars
              max={100}
              rows={units.rows.slice(0, 10).map((u) => ({ id: u.id, label: u.name, value: u.score }))}
              onSelect={units.level === 'study_program' ? (r) => navigate(`/performance?unit=${r.id}`) : undefined}
            />
          </Panel>
        )}
        {can('programs.view') && (
          <Panel className={units.rows.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} title="Status program kerja">
            <StatusBar counts={data.program_statuses} />
          </Panel>
        )}
      </section>

      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
        {data.my_tasks.length > 0 && (
          <Panel title="Tugas saya" flush actions={<Link className="link text-[13px]" to="/my-tasks">Semua</Link>}>
            <Rows items={data.my_tasks} render={(t) => <Row key={t.id} to={`/programs/${t.program_id}`} title={t.title} sub={t.program?.name} right={date(t.due_date)} />} />
          </Panel>
        )}
        {can('programs.view') && (
          <Panel title="Program terlambat" flush>
            <Rows
              items={data.problem_programs}
              empty="Tidak ada program terlambat."
              render={(p) => <Row key={p.id} to={`/programs/${p.id}`} title={p.name} sub={`${unitName(p)} · berakhir ${date(p.end_date)}`} right={<Badge tone="red">{percent(p.progress)}</Badge>} />}
            />
          </Panel>
        )}
        {can('programs.view') && (
          <Panel title="Deadline 30 hari ke depan" flush>
            <Rows
              items={data.deadlines}
              empty="Tidak ada deadline terdekat."
              render={(p) => <Row key={p.id} to={`/programs/${p.id}`} title={p.name} sub={date(p.end_date)} right={<Progress value={p.progress} className="w-28" />} />}
            />
          </Panel>
        )}
        {can('events.view') && (
          <Panel title="Agenda mendatang" flush actions={<Link className="link text-[13px]" to="/agenda">Kalender</Link>}>
            <Rows
              items={data.events}
              empty="Belum ada agenda mendatang."
              render={(e) => <Row key={e.id} to="/agenda" title={e.title} sub={`${dateTime(e.starts_at)}${e.location ? ` · ${e.location}` : ''}`} />}
            />
          </Panel>
        )}
        <Panel title="Tindak lanjut" flush actions={<Link className="link text-[13px]" to="/follow-ups">Semua</Link>}>
          <Rows
            items={data.follow_ups}
            empty="Tidak ada tindak lanjut terbuka."
            render={(f) => <Row key={f.id} to={`/follow-ups/${f.id}`} title={f.title} sub={`${f.pic?.name ?? 'Belum ada PIC'} · ${date(f.due_date)}`} right={<StatusBadge value={f.status} />} />}
          />
        </Panel>
        {['rektor', 'wakil_rektor', 'dekan'].includes(role) && (
          <Panel title="Program strategis" flush>
            <Rows
              items={data.strategic_programs}
              empty="Belum ada program strategis."
              render={(p) => <Row key={p.id} to={`/programs/${p.id}`} title={p.name} sub={unitName(p)} right={<Progress value={p.progress} className="w-28" />} />}
            />
          </Panel>
        )}
        {can('programs.view') && (
          <Panel title="Pembaruan progres per minggu">
            {data.progress_trend.some((w) => w.updates) ? (
              <ColumnChart height={190} x="label" data={data.progress_trend.map((w) => ({ ...w, label: date(w.week).slice(0, -5) }))} series={[{ key: 'updates', label: 'Pembaruan' }]} />
            ) : (
              <p className="text-[13px] text-muted">Belum ada pembaruan progres.</p>
            )}
          </Panel>
        )}
        {data.activities.length > 0 && (
          <Panel title="Aktivitas terbaru" flush actions={<Link className="link text-[13px]" to="/audit-logs">Riwayat</Link>}>
            <ul className="divide-y divide-line px-4 pb-3 sm:px-6 sm:pb-4">
              {data.activities.map((a) => (
                <li key={a.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-[13px] text-ink">
                    <span className="font-semibold">{a.user_name}</span> {ACTION[a.action] ?? a.action} {(SUBJECT[a.auditable_type] ?? '').toLowerCase()} {a.label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted tabular-nums">{ago(a.created_at)}</p>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </section>
    </div>
  )
}

const Rows = ({ items, render, empty }) => (
  items.length
    ? <ul className="divide-y divide-line px-4 pb-3 sm:px-6 sm:pb-4">{items.map(render)}</ul>
    : <Empty compact title={empty} />
)

const Row = ({ to, title, sub, right }) => (
  <li className="-mx-2">
    <Link to={to} className="flex items-center justify-between gap-3 rounded-[10px] px-2 py-2.5 transition-colors hover:bg-surface-container">
      <span className="min-w-0">
        <span className="line-clamp-2 text-[13px] font-semibold text-ink">{title}</span>
        <span className="text-xs text-muted">{sub}</span>
      </span>
      {right && <span className="shrink-0 text-xs">{right}</span>}
    </Link>
  </li>
)