import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { STATUS } from '@/constants/labels'
import { cx, number } from '@/utils/format'

const AXIS = { tick: { fill: '#707075', fontSize: 11 }, tickLine: false, axisLine: { stroke: '#E5E5EA' } }
const COLORS = ['#007AFF', '#198229']

function Tip({ active, payload, label, format = number }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-[12px] bg-white px-3 py-2 text-xs apple-card-shadow ring-1 ring-black/[0.06]">
      <p className="mb-1 font-semibold text-ink">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-ink">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          {p.name}
          <span className="ml-auto pl-3 font-semibold tabular-nums">{p.value === null ? 'Belum ada' : format(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

export function Legend({ items }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className={cx('size-2.5 rounded-full', i.className)} style={i.color && { background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}

/** series: [{ key, label }], paling banyak dua. */
export function TrendChart({ data, x, series, format, height = 220, domain }) {
  return (
    <div>
      {series.length > 1 && <Legend items={series.map((s, i) => ({ label: s.label, color: COLORS[i] }))} />}
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E5E5EA" />
          <XAxis dataKey={x} {...AXIS} />
          <YAxis width={42} {...AXIS} axisLine={false} domain={domain} tickFormatter={format} />
          <Tooltip content={<Tip format={format} />} cursor={{ stroke: '#86868B' }} />
          {series.map((s, i) => (
            <Line
              key={s.key}
              dataKey={s.key}
              name={s.label}
              stroke={COLORS[i]}
              strokeWidth={2}
              strokeDasharray={s.dashed ? '5 4' : undefined}
              dot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: COLORS[i] }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ColumnChart({ data, x, series, format, height = 220 }) {
  return (
    <div>
      {series.length > 1 && <Legend items={series.map((s, i) => ({ label: s.label, color: COLORS[i] }))} />}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} barGap={2} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E5E5EA" />
          <XAxis dataKey={x} {...AXIS} interval="preserveStartEnd" />
          <YAxis width={56} {...AXIS} axisLine={false} allowDecimals={false} tickFormatter={format} />
          <Tooltip content={<Tip format={format} />} cursor={{ fill: '#F2F2F7' }} />
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={COLORS[i]} maxBarSize={22} radius={[6, 6, 0, 0]} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Batang horizontal berlabel langsung; sekaligus berfungsi sebagai tabel. */
export function RankBars({ rows, format = number, max, onSelect }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value ?? 0))
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.id ?? r.label} title={r.title}>
          <div className="mb-1.5 flex items-center justify-between gap-4 text-[13px]">
            {onSelect ? (
              <button type="button" className="link min-w-0 truncate text-left" onClick={() => onSelect(r)}>
                {r.label}
              </button>
            ) : (
              <span className="min-w-0 truncate font-medium text-ink">{r.label}</span>
            )}
            <span className="shrink-0 font-medium text-ink tabular-nums">
              {r.value === null || r.value === undefined ? <span className="font-normal text-muted">Belum ada data</span> : format(r.value)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${Math.min(100, ((r.value ?? 0) / top) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

const TONE = {
  green: 'bg-[#198229]',
  blue: 'bg-apple-blue',
  gray: 'bg-outline',
  red: 'bg-error',
  amber: 'bg-amber-500',
  violet: 'bg-violet-600',
}
const ORDER = ['completed', 'valid', 'in_progress', 'in_process', 'approved', 'not_started', 'missing', 'draft', 'pending', 'awaiting', 'revision', 'late', 'expired', 'cancelled']

export function StatusBar({ counts }) {
  const items = ORDER.filter((k) => counts?.[k]).map((k) => ({ key: k, label: STATUS[k][0], tone: TONE[STATUS[k][1]], total: Number(counts[k]) }))
  const total = items.reduce((s, i) => s + i.total, 0)
  if (!total) return <p className="text-[13px] text-muted">Belum ada data pada periode ini.</p>
  return (
    <div>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {items.map((i) => <div key={i.key} title={`${i.label}: ${i.total}`} className={i.tone} style={{ flexGrow: i.total }} />)}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-[13px]">
        {items.map((i) => (
          <li key={i.key} className="flex items-center gap-2">
            <span className={cx('size-2.5 shrink-0 rounded-full', i.tone)} />
            <span className="min-w-0 truncate text-ink">{i.label}</span>
            <span className="ml-auto font-semibold text-ink tabular-nums">{i.total}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}