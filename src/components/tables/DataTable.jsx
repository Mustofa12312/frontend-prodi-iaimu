import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Empty, IconButton } from '@/components/ui'
import { cx } from '@/utils/format'

/** Filter, urutan, dan halaman disimpan di URL agar dapat dibagikan dan tidak hilang saat kembali. */
export function useListState(defaults = {}) {
  const [params, setParams] = useSearchParams()
  const state = { ...defaults, ...Object.fromEntries(params) }
  const set = (changes) => setParams((prev) => {
    const next = new URLSearchParams(prev)
    if (!('page' in changes)) next.delete('page')
    for (const [k, v] of Object.entries(changes)) (v === '' || v === null || v === undefined) ? (k in defaults ? next.set(k, '') : next.delete(k)) : next.set(k, v)
    return next
  }, { replace: true })
  return [state, set]
}

export function FilterBar({ state, set, filters = [], searchable = true, children }) {
  const [text, setText] = useState(state.search ?? '')
  useEffect(() => {
    if (text === (state.search ?? '')) return undefined
    const timer = setTimeout(() => set({ search: text }), 350)
    return () => clearTimeout(timer)
  })
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {searchable && <label className="relative w-full sm:w-64"><span className="sr-only">Cari</span><Search size={16} className="absolute top-2.5 left-3 text-muted" aria-hidden /><input type="search" className="input pl-9" placeholder="Cari…" value={text} onChange={(e) => setText(e.target.value)} /></label>}
      {filters.filter((f) => f && (f.type === 'date' || f.options?.length > 0)).map((f) => f.type === 'date'
        ? <label key={f.name} className="flex items-center gap-2 text-muted">{f.label}<input type="date" className="input w-auto" value={state[f.name] ?? ''} onChange={(e) => set({ [f.name]: e.target.value })} /></label>
        : <select key={f.name} aria-label={f.label} className="input w-auto max-w-56" value={state[f.name] ?? ''} onChange={(e) => set({ [f.name]: e.target.value })}><option value="">{f.label}</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>)}
      {children}
    </div>
  )
}

/** columns: [{ key, label, render(row), sort, align, primary }]. Pada layar sempit setiap baris menjadi blok berlabel. */
export function DataTable({ columns, rows, meta, state, set, onRow, empty, rowKey = (r) => r.id }) {
  const cols = columns.filter(Boolean)
  if (!rows?.length) return <div className="panel">{empty ?? <Empty />}</div>
  const sort = state?.sort ?? ''
  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full max-md:block">
          <thead className="border-b border-line bg-canvas text-left text-xs text-muted max-md:hidden">
            <tr>{cols.map((c) => (
              <th key={c.key} scope="col" aria-sort={sort === c.sort && c.sort ? 'ascending' : sort === `-${c.sort}` ? 'descending' : undefined} className={cx('px-4 py-2.5 font-semibold whitespace-nowrap', c.align === 'right' && 'text-right')}>
                {c.sort && set ? <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => set({ sort: sort === c.sort ? `-${c.sort}` : c.sort })}>{c.label}{sort === c.sort && <ArrowUp size={13} />}{sort === `-${c.sort}` && <ArrowDown size={13} />}</button> : c.label}
              </th>))}</tr>
          </thead>
          <tbody className="divide-y divide-line max-md:block">
            {rows.map((row) => (
              <tr key={rowKey(row)} className={cx('max-md:block max-md:px-4 max-md:py-3', onRow && 'cursor-pointer hover:bg-navy-50')} onClick={onRow && ((e) => { if (!e.target.closest('a,button,input,select')) onRow(row) })}>
                {cols.map((c, i) => (
                  <td key={c.key} className={cx('align-middle md:px-4 md:py-3 max-md:flex max-md:justify-between max-md:gap-4 max-md:py-1', c.align === 'right' && 'text-right tabular-nums')}>
                    <span className={cx('shrink-0 text-xs text-muted md:hidden', (i === 0 || !c.label) && 'hidden')}>{c.label}</span>
                    <div className={cx('min-w-0 max-md:max-w-full', i === 0 && 'max-md:w-full')}>
                      {i === 0 && onRow ? <button type="button" className="text-left" onClick={() => onRow(row)}>{c.render ? c.render(row) : row[c.key]}</button> : c.render ? c.render(row) : row[c.key] ?? '–'}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {meta && meta.last_page > 1 && (
        <nav aria-label="Halaman" className="flex items-center justify-between border-t border-line px-4 py-2 text-muted">
          <span>{meta.from}–{meta.to} dari {meta.total}</span>
          <span className="flex items-center gap-1">
            <IconButton icon={ChevronLeft} label="Halaman sebelumnya" disabled={meta.current_page <= 1} className="disabled:opacity-35" onClick={() => set({ page: meta.current_page - 1 })} />
            <span className="tabular-nums">{meta.current_page} / {meta.last_page}</span>
            <IconButton icon={ChevronRight} label="Halaman berikutnya" disabled={meta.current_page >= meta.last_page} className="disabled:opacity-35" onClick={() => set({ page: meta.current_page + 1 })} />
          </span>
        </nav>
      )}
    </div>
  )
}

/** Judul baris dengan keterangan kecil di bawahnya. */
export const Cell = ({ title, sub }) => <div className="min-w-0"><div className="font-semibold">{title}</div>{sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}</div>
