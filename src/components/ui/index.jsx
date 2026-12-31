import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, CheckCircle2, Inbox, LoaderCircle, X } from 'lucide-react'
import { FINDING, PRIORITY, STATUS } from '@/constants/labels'
import { dismissToast, useFeedback } from '@/stores/feedback'
import { errorMessage } from '@/services/api'
import { cx, percent } from '@/utils/format'

const BUTTON = {
  primary: 'bg-primary text-white shadow-xs hover:bg-primary-hover',
  secondary: 'bg-white text-ink shadow-xs ring-1 ring-line hover:bg-surface-container',
  ghost: 'text-primary-text hover:bg-primary-tint',
  danger: 'bg-error text-white shadow-xs hover:bg-red-700',
}

export function Button({ variant = 'secondary', icon: Icon, busy, small, className, children, to, ...props }) {
  const classes = cx(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55',
    small ? 'min-h-8 px-3 py-1 text-xs' : 'min-h-9.5 px-4 py-2 text-[13px]',
    BUTTON[variant],
    className,
  )
  const content = <>{busy ? <LoaderCircle size={15} className="animate-spin" /> : Icon && <Icon size={15} strokeWidth={1.5} aria-hidden />}{children}</>
  return to ? <Link to={to} className={classes} {...props}>{content}</Link>
    : <button type="button" className={classes} disabled={busy || props.disabled} {...props}>{content}</button>
}

export function IconButton({ icon: Icon, label, className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('grid size-8.5 shrink-0 place-items-center rounded-[10px] text-muted transition-colors duration-150 hover:bg-surface-container hover:text-ink', className)}
      {...props}
    >
      <Icon size={17} strokeWidth={1.5} />
    </button>
  )
}

const TONE = {
  green: 'bg-emerald-50 text-[#198229]',
  blue: 'bg-primary-tint text-primary-text',
  gray: 'bg-surface-container text-muted',
  red: 'bg-red-50 text-error',
  amber: 'bg-amber-50 text-warning',
  violet: 'bg-violet-50 text-violet-700',
}
const DOT = {
  green: 'bg-[#198229]',
  blue: 'bg-apple-blue',
  gray: 'bg-outline',
  red: 'bg-error',
  amber: 'bg-warning',
  violet: 'bg-violet-600',
}

export function Badge({ tone = 'gray', children }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', TONE[tone])}>
      <span className={cx('size-1.5 rounded-full', DOT[tone])} aria-hidden />
      {children}
    </span>
  )
}
const mapped = (map) => function MappedBadge({ value }) {
  const [label, tone] = map[value] ?? [value ?? '–', 'gray']
  return <Badge tone={tone}>{label}</Badge>
}
export const StatusBadge = mapped(STATUS)
export const PriorityBadge = mapped(PRIORITY)
export const FindingBadge = mapped(FINDING)

export function Progress({ value, tone = 'bg-primary', className, label = 'Progres' }) {
  const v = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <div className="h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-surface-container" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className={cx('h-full rounded-full transition-[width] duration-200', v >= 100 ? 'bg-success' : tone)} style={{ width: `${v}%` }} />
      </div>
      <span className="w-11 text-right text-xs font-semibold text-ink tabular-nums">{percent(value)}</span>
    </div>
  )
}

export function PageHeader({ title, description, actions, back }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:mb-6">
      <div className="min-w-0 max-w-3xl">
        {back && <Link to={back.to} className="link mb-1.5 inline-block text-xs">← {back.label}</Link>}
        <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-ink md:text-[32px] md:leading-[38px]">{title}</h1>
        {description && <div className="mt-1 text-[13px] text-muted sm:text-sm">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 max-sm:w-full">{actions}</div>}
    </header>
  )
}

export function Panel({ title, actions, children, className, flush }) {
  return (
    <section className={cx('panel flex min-w-0 flex-col', className)}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-2.5 sm:gap-4 sm:px-6 sm:pt-6 sm:pb-3">
          <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.015em] text-ink">{title}</h2>
          {actions}
        </div>
      )}
      <div className={flush ? 'flex-1' : 'flex-1 px-4 pt-1 pb-4 sm:px-6 sm:pt-1 sm:pb-6'}>{children}</div>
    </section>
  )
}

export function Empty({ title = 'Belum ada data', children, action, compact }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 text-center', compact ? 'py-7' : 'py-10')}>
      <Inbox className="mb-2.5 text-outline" size={20} strokeWidth={1.5} aria-hidden />
      <p className={cx('text-[13px]', children ? 'font-medium text-ink' : 'text-muted')}>{title}</p>
      {children && <p className="mt-1 max-w-md text-[13px] text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Loading({ label = 'Memuat data…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2.5 py-16 text-[13px] text-muted">
      <LoaderCircle size={17} className="animate-spin text-apple-blue" />
      {label}
    </div>
  )
}

/** Pembungkus keadaan memuat dan galat untuk hasil useGet. */
export function Async({ query, children }) {
  if (query.isPending) return <Loading />
  if (query.isError) {
    const missing = query.error.response?.status === 404
    return (
      <Empty title={missing ? 'Data tidak ditemukan' : 'Data gagal dimuat'} action={!missing && <Button onClick={() => query.refetch()}>Coba lagi</Button>}>
        {missing ? 'Data ini tidak ada atau berada di luar kewenangan Anda.' : errorMessage(query.error)}
      </Empty>
    )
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
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); if (!locked) onClose() }}
      onMouseDown={(e) => { if (side && e.target === ref.current) onClose() }}
      className={cx('bg-white p-0 text-ink shadow-2xl ring-1 ring-black/[0.06]', side ? 'mr-0 h-dvh max-h-none w-full max-w-2xl sm:rounded-l-2xl' : cx('max-h-[92dvh] w-[calc(100vw-1rem)] rounded-2xl sm:w-[calc(100vw-1.5rem)]', size))}
    >
      {open && (
        <div className={cx('flex flex-col', side ? 'h-full' : 'max-h-[92dvh]')}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4">
            <h2 id={titleId} className="min-w-0 text-base font-semibold tracking-[-0.02em] text-ink sm:text-[17px]">{title}</h2>
            <IconButton icon={X} label="Tutup" onClick={onClose} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface-low px-4 py-3 sm:px-6 sm:py-3.5">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="mb-5 flex w-full gap-1 overflow-x-auto rounded-[12px] bg-surface-high/70 p-1 [scrollbar-width:none] sm:inline-flex sm:w-auto sm:max-w-full">
      {tabs.filter(Boolean).map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            'rounded-[9px] px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-all duration-150',
            value === t.value ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink',
          )}
        >
          {t.label}
          {t.count > 0 && (
            <span className={cx('ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums', value === t.value ? 'bg-primary-tint text-primary-text' : 'bg-white/70 text-muted')}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export function Facts({ items, columns = 'sm:grid-cols-2' }) {
  return (
    <dl className={cx('grid gap-x-6 gap-y-3', columns)}>
      {items.filter(Boolean).map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium text-muted">{label}</dt>
          <dd className="mt-0.5 font-medium text-ink break-words">{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  )
}

const GRID_COLS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-2 lg:grid-cols-5',
  6: 'grid-cols-2 lg:grid-cols-3',
}

/** Bento Grid kartu metrik utama. */
export function StatStrip({ items, className }) {
  const list = items.filter(Boolean)
  const cols = GRID_COLS[list.length] ?? 'grid-cols-2 lg:grid-cols-4'
  const spanLastOdd = list.length === 5 || list.length === 3
  return (
    <dl className={cx('mb-5 grid items-stretch gap-3 sm:gap-4', cols, className)}>
      {list.map((s, idx) => (
        <div
          key={s.label}
          className={cx(
            'panel flex h-full flex-col justify-between gap-2 p-4 sm:gap-3 sm:p-5 md:p-6',
            spanLastOdd && idx === list.length - 1 && 'max-sm:col-span-2',
          )}
        >
          <dt className="text-xs font-medium text-muted">{s.label}</dt>
          <div>
            <dd className={cx('text-2xl leading-tight font-semibold tracking-[-0.02em] tabular-nums md:text-[30px] md:leading-[36px]', s.alert ? 'text-error' : 'text-ink')}>
              {s.to ? <Link to={s.to} className="transition-colors hover:text-primary-text">{s.value}</Link> : s.value}
            </dd>
            {s.hint && <dd className="mt-1 text-xs text-muted">{s.hint}</dd>}
          </div>
        </div>
      ))}
    </dl>
  )
}

export function Notice({ tone = 'info', children }) {
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className={cx('flex gap-2.5 rounded-[12px] px-4 py-3 text-[13px]', tone === 'error' ? 'bg-red-50 text-error' : 'bg-primary-tint text-ink')}>
      {tone === 'error' && <AlertTriangle size={17} className="mt-0.5 shrink-0" />}
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function FeedbackHost() {
  const { toasts, confirmation } = useFeedback()
  return (
    <>
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className={cx('flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[13px] font-medium text-white shadow-xl backdrop-blur-md', t.tone === 'error' ? 'bg-error' : 'bg-ink/92')}
          >
            {t.tone === 'error' ? <AlertTriangle size={18} className="shrink-0" /> : <CheckCircle2 size={18} className="shrink-0 text-[#35C79B]" />}
            <p className="min-w-0 flex-1">{t.message}</p>
            <button type="button" aria-label="Tutup pesan" onClick={() => dismissToast(t.id)} className="opacity-75 hover:opacity-100">
              <X size={16} />
            </button>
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
    <Modal
      open
      title={title}
      onClose={() => finish(null)}
      size="max-w-md"
      footer={<><Button onClick={() => finish(null)}>Batal</Button><Button variant={danger ? 'danger' : 'primary'} disabled={blocked} onClick={() => finish({ note: text.trim() || null })}>{action}</Button></>}
    >
      {body && <p className="text-[13px] text-muted">{body}</p>}
      {note && (
        <label className="mt-3 block">
          <span className="mb-1 block text-[13px] font-medium text-ink">
            {noteLabel}{note === 'optional' && <span className="font-normal text-muted"> (opsional)</span>}
          </span>
          <textarea autoFocus rows={3} className="input" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      )}
    </Modal>
  )
}