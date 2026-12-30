import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, CheckCircle2, Inbox, LoaderCircle, X } from 'lucide-react'
import { FINDING, PRIORITY, STATUS } from '@/constants/labels'
import { dismissToast, useFeedback } from '@/stores/feedback'
import { errorMessage } from '@/services/api'
import { cx, percent } from '@/utils/format'

const BUTTON = {
  primary: 'bg-navy-800 text-white hover:bg-navy-700',
  secondary: 'border border-line bg-white text-ink hover:bg-navy-50',
  ghost: 'text-navy-700 hover:bg-navy-50',
  danger: 'bg-red-700 text-white hover:bg-red-800',
}

export function Button({ variant = 'secondary', icon: Icon, busy, small, className, children, to, ...props }) {
  const classes = cx('inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55',
    small ? 'min-h-8 px-2.5 py-1 text-xs' : 'min-h-9.5 px-3.5 py-2 text-sm', BUTTON[variant], className)
  const content = <>{busy ? <LoaderCircle size={16} className="animate-spin" /> : Icon && <Icon size={16} aria-hidden />}{children}</>
  return to ? <Link to={to} className={classes} {...props}>{content}</Link>
    : <button type="button" className={classes} disabled={busy || props.disabled} {...props}>{content}</button>
}

export function IconButton({ icon: Icon, label, className, ...props }) {
  return <button type="button" aria-label={label} title={label} className={cx('grid size-9 shrink-0 place-items-center rounded-md text-muted hover:bg-navy-50 hover:text-ink', className)} {...props}><Icon size={18} /></button>
}

const TONE = {
  green: 'bg-emerald-50 text-emerald-800', blue: 'bg-blue-50 text-blue-800', gray: 'bg-slate-100 text-slate-700',
  red: 'bg-red-50 text-red-800', amber: 'bg-amber-50 text-amber-900', violet: 'bg-violet-50 text-violet-800',
}
const DOT = { green: 'bg-emerald-600', blue: 'bg-blue-600', gray: 'bg-slate-400', red: 'bg-red-600', amber: 'bg-amber-500', violet: 'bg-violet-600' }

export function Badge({ tone = 'gray', children }) {
  return <span className={cx('inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap', TONE[tone])}><span className={cx('size-1.5 rounded-full', DOT[tone])} aria-hidden />{children}</span>
}
const mapped = (map) => function MappedBadge({ value }) {
  const [label, tone] = map[value] ?? [value ?? '–', 'gray']
  return <Badge tone={tone}>{label}</Badge>
}
export const StatusBadge = mapped(STATUS)
export const PriorityBadge = mapped(PRIORITY)
export const FindingBadge = mapped(FINDING)

export function Progress({ value, tone = 'bg-series-1', className, label = 'Progres' }) {
  const v = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <div className="h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className={cx('h-full rounded-full', v >= 100 ? 'bg-series-2' : tone)} style={{ width: `${v}%` }} />
      </div>
      <span className="w-11 text-right text-xs font-semibold tabular-nums">{percent(value)}</span>
    </div>
  )
}

export function PageHeader({ title, description, actions, back }) {
  return (
    <header className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-3xl">
        {back && <Link to={back.to} className="link mb-1 inline-block text-xs">← {back.label}</Link>}
        <h1 className="text-xl font-bold tracking-tight md:text-2xl">{title}</h1>
        {description && <div className="mt-1 text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function Panel({ title, actions, children, className, flush }) {
  return (
    <section className={cx('panel min-w-0', className)}>
      {title && <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5"><h2 className="font-bold">{title}</h2>{actions}</div>}
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  )
}

export function Empty({ title = 'Belum ada data', children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <Inbox className="mb-3 text-slate-400" size={26} aria-hidden />
      <p className="font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Loading({ label = 'Memuat data…' }) {
  return <div role="status" className="flex items-center justify-center gap-2.5 py-14 text-muted"><LoaderCircle size={18} className="animate-spin" />{label}</div>
}

/** Pembungkus keadaan memuat dan galat untuk hasil useGet. */
export function Async({ query, children }) {
  if (query.isPending) return <Loading />
  if (query.isError) {
    const missing = query.error.response?.status === 404
    return <Empty title={missing ? 'Data tidak ditemukan' : 'Data gagal dimuat'} action={!missing && <Button onClick={() => query.refetch()}>Coba lagi</Button>}>{missing ? 'Data ini tidak ada atau berada di luar kewenangan Anda.' : errorMessage(query.error)}</Empty>
  }
  return children(query.data)
}

export function Modal({ open, onClose, title, children, footer, size = 'max-w-xl', side = false, locked = false }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); if (!locked) onClose() }}
      onMouseDown={(e) => { if (side && e.target === ref.current) onClose() }}
      className={cx('bg-white p-0 text-ink shadow-xl', side ? 'mr-0 h-dvh max-h-none w-full max-w-2xl' : cx('max-h-[92dvh] w-[calc(100vw-1.5rem)] rounded-lg', size))}>
      {open && (
        <div className={cx('flex flex-col', side ? 'h-full' : 'max-h-[92dvh]')}>
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-3.5">
            <h2 id={titleId} className="pt-1 text-base font-bold">{title}</h2>
            <IconButton icon={X} label="Tutup" onClick={onClose} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]">
      {tabs.filter(Boolean).map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cx('border-b-2 px-3 py-2.5 font-semibold whitespace-nowrap', value === t.value ? 'border-navy-800 text-navy-800' : 'border-transparent text-muted hover:text-ink')}>
          {t.label}{t.count > 0 && <span className="ml-1.5 rounded bg-navy-100 px-1.5 text-xs text-navy-800">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Facts({ items, columns = 'sm:grid-cols-2' }) {
  return (
    <dl className={cx('grid gap-x-6 gap-y-3', columns)}>
      {items.filter(Boolean).map(([label, value]) => (
        <div key={label} className="min-w-0"><dt className="text-xs text-muted">{label}</dt><dd className="mt-0.5 font-medium break-words">{value ?? '–'}</dd></div>
      ))}
    </dl>
  )
}

/** Barisan angka ringkas dalam satu panel. */
export function StatStrip({ items }) {
  return (
    <dl className="panel mb-5 flex flex-wrap gap-px overflow-hidden bg-line">
      {items.filter(Boolean).map((s) => (
        <div key={s.label} className="flex-1 basis-[40%] bg-white px-4 py-3.5 sm:basis-36">
          <dt className="text-xs text-muted">{s.label}</dt>
          <dd className={cx('mt-1 text-xl font-bold tracking-tight tabular-nums', s.alert && 'text-red-700')}>{s.to ? <Link to={s.to} className="hover:underline">{s.value}</Link> : s.value}</dd>
          {s.hint && <dd className="mt-0.5 text-xs text-muted">{s.hint}</dd>}
        </div>
      ))}
    </dl>
  )
}

export function Notice({ tone = 'info', children }) {
  return <div role={tone === 'error' ? 'alert' : undefined} className={cx('flex gap-2.5 rounded-md px-3.5 py-2.5', tone === 'error' ? 'bg-red-50 text-red-900' : 'bg-navy-50 text-navy-900')}>{tone === 'error' && <AlertTriangle size={17} className="mt-0.5 shrink-0" />}<div className="min-w-0">{children}</div></div>
}

export function FeedbackHost() {
  const { toasts, confirmation } = useFeedback()
  return (
    <>
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} role={t.tone === 'error' ? 'alert' : 'status'} className={cx('flex items-start gap-2.5 rounded-md px-3.5 py-3 text-white shadow-lg', t.tone === 'error' ? 'bg-red-800' : 'bg-navy-950')}>
            {t.tone === 'error' ? <AlertTriangle size={18} className="shrink-0" /> : <CheckCircle2 size={18} className="shrink-0 text-emerald-300" />}
            <p className="min-w-0 flex-1">{t.message}</p>
            <button type="button" aria-label="Tutup pesan" onClick={() => dismissToast(t.id)}><X size={16} /></button>
          </div>
        ))}
      </div>
      {confirmation && <Confirmation key={confirmation.title} {...confirmation} />}
    </>
  )
}

function Confirmation({ title, body, action, danger, note, noteLabel = 'Catatan', resolve }) {
  const [text, setText] = useState('')
  const finish = (result) => { useFeedback.setState({ confirmation: null }); resolve(result) }
  const blocked = note === 'required' && !text.trim()
  return (
    <Modal open title={title} onClose={() => finish(null)} size="max-w-md"
      footer={<><Button onClick={() => finish(null)}>Batal</Button><Button variant={danger ? 'danger' : 'primary'} disabled={blocked} onClick={() => finish({ note: text.trim() || null })}>{action}</Button></>}>
      {body && <p className="text-muted">{body}</p>}
      {note && <label className="mt-3 block"><span className="mb-1 block font-semibold">{noteLabel}{note === 'optional' && <span className="font-normal text-muted"> (opsional)</span>}</span><textarea autoFocus rows={3} className="input" value={text} onChange={(e) => setText(e.target.value)} /></label>}
    </Modal>
  )
}
