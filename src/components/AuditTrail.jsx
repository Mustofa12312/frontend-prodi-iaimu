import { ACTION, SUBJECT } from '@/constants/labels'
import { dateTime } from '@/utils/format'

const show = (v) => (v === null || v === undefined || v === '' ? '(kosong)' : typeof v === 'object' ? JSON.stringify(v) : String(v))
const HIDDEN = ['id', 'institution_id', 'updated_at', 'created_by']

export function Changes({ log }) {
  const keys = [...new Set([...Object.keys(log.old_values ?? {}), ...Object.keys(log.new_values ?? {})])].filter((k) => !HIDDEN.includes(k))
  if (!keys.length) return null
  return (
    <details className="mt-1"><summary className="link w-fit text-xs">Lihat perubahan</summary>
      <dl className="mt-1.5 space-y-1 rounded-[10px] bg-surface-container p-3 text-xs">{keys.map((k) => <div key={k} className="grid gap-x-3 sm:grid-cols-[10rem_minmax(0,1fr)]"><dt className="text-muted">{k}</dt><dd className="break-words">{log.old_values && k in log.old_values && <><span className="text-muted line-through">{show(log.old_values[k])}</span> → </>}{log.new_values && k in log.new_values ? show(log.new_values[k]) : '(dihapus)'}</dd></div>)}</dl>
    </details>
  )
}

export function AuditTrail({ logs, withSubject }) {
  if (!logs?.length) return <p className="text-muted">Belum ada riwayat.</p>
  return <ul className="space-y-3">{logs.map((l) => <li key={l.id}><p><strong className="font-semibold">{l.user_name}</strong> {ACTION[l.action] ?? l.action}{withSubject && l.auditable_type && ` ${(SUBJECT[l.auditable_type] ?? l.auditable_type).toLowerCase()} `}{withSubject && l.label && <strong className="font-semibold">{l.label}</strong>} <span className="text-xs text-muted">{dateTime(l.created_at)}{withSubject && l.ip_address && ` · ${l.ip_address}`}</span></p><Changes log={l} /></li>)}</ul>
}
