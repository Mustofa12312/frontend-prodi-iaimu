import { useMemo, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { z } from 'zod'
import { Button, IconButton, Modal, Notice } from '@/components/ui'
import { useAction, useGet } from '@/hooks/useApi'
import { errorMessage, toFormData } from '@/services/api'
import { cx } from '@/utils/format'

const NUMERIC = ['number', 'money']
const MULTI = ['people', 'checks']

/** Skema Zod diturunkan dari definisi field agar aturan dan tampilan tidak terpisah. */
function fieldSchema(f) {
  const required = `${f.label} wajib diisi.`
  if (f.type === 'checkbox') return z.boolean()
  if (MULTI.includes(f.type)) return f.required ? z.array(z.any()).min(1, required) : z.array(z.any())
  if (f.type === 'rows') return z.array(z.object(Object.fromEntries(f.fields.map((x) => [x.name, fieldSchema(x)])))).min(f.required ? 1 : 0, `Tambahkan minimal satu ${f.label.toLowerCase()}.`)
  if (f.type === 'file') return z.any().refine((v) => !f.required || v?.length, required).refine((v) => !v?.[0] || v[0].size <= 20 * 1048576, 'Ukuran berkas maksimal 20 MB.')
  let schema = z.string()
  if (f.required) schema = schema.trim().min(1, required)
  if (f.maxLength) schema = schema.max(f.maxLength, `Maksimal ${f.maxLength} karakter.`)
  if (!NUMERIC.includes(f.type)) return schema
  return schema.refine((v) => v === '' || Number.isFinite(Number(v)), 'Masukkan angka yang valid.')
    .refine((v) => v === '' || f.min === undefined || Number(v) >= f.min, `Minimal ${f.min}.`)
    .refine((v) => v === '' || f.max === undefined || Number(v) <= f.max, `Maksimal ${f.max}.`)
}

function initial(f, value) {
  if (f.type === 'checkbox') return Boolean(value ?? f.default ?? false)
  if (MULTI.includes(f.type)) return value ?? f.default ?? []
  if (f.type === 'rows') return (value ?? f.default ?? []).map((row) => Object.fromEntries(f.fields.map((x) => [x.name, initial(x, row?.[x.name])])))
  if (f.type === 'file') return undefined
  if (f.type === 'lines') return (value ?? []).join('\n')
  const v = value ?? f.default ?? ''
  if (f.type === 'date') return String(v).slice(0, 10)
  if (f.type === 'datetime') return String(v).slice(0, 16)
  return String(v)
}

function output(f, value) {
  if (f.type === 'rows') return value.map((row) => Object.fromEntries(f.fields.map((x) => [x.name, output(x, row[x.name])])))
  if (f.type === 'file') return value?.[0] ?? null
  if (f.type === 'lines') return value.split('\n').map((s) => s.trim()).filter(Boolean)
  if (typeof value !== 'string') return value
  if (value === '') return null
  return NUMERIC.includes(f.type) || f.name.endsWith('_id') ? Number(value) : value
}

/**
 * Formulir modal berbasis definisi field.
 * fields: [{ name, label, type, required, options, when(values), span, hint }] atau (values) => fields
 */
export function FormDialog({ title, fields, values = {}, method = 'post', url, submitLabel = 'Simpan', success = 'Data tersimpan.', transform, prepare, onClose, onSaved, onError, multipart, size = 'max-w-2xl', children }) {
  const act = useAction()
  const [failure, setFailure] = useState(null)
  const list = fields.filter(Boolean)
  const isDynamic = (f) => Boolean(f.when || typeof f.required === 'function')
  const schema = useMemo(() => z.object(Object.fromEntries(fields.filter(Boolean).map((f) => [f.name, isDynamic(f) ? z.any() : fieldSchema(f)]))).superRefine((data, ctx) => {
    // Field bersyarat atau wajib dinamis divalidasi sesuai kondisi terbaru.
    for (const f of fields.filter((x) => x && isDynamic(x))) {
      if (f.when && !f.when(data)) continue
      const req = typeof f.required === 'function' ? Boolean(f.required(data)) : Boolean(f.required)
      const result = fieldSchema({ ...f, required: req }).safeParse(data[f.name])
      if (!result.success) result.error.issues.forEach((i) => ctx.addIssue({ code: 'custom', message: i.message, path: [f.name, ...i.path] }))
    }
  }), [fields])
  const form = useForm({ resolver: zodResolver(schema), defaultValues: Object.fromEntries(list.map((f) => [f.name, initial(f, values[f.name])])) })
  const { formState: { errors, isSubmitting }, handleSubmit, setError, watch } = form
  const current = watch()

  const submit = async (data) => {
    setFailure(null)
    let payload = Object.fromEntries(list.filter((f) => !f.when || f.when(data)).map((f) => [f.name, output(f, data[f.name])]))
    if (transform) payload = transform(payload)
    try {
      if (prepare) payload = await prepare(payload)
      const result = await act(method, url, multipart ? toFormData(payload) : payload, { success, rethrow: true })
      onSaved?.(result)
      onClose()
    } catch (error) {
      if (onError?.(error, payload)) return
      const server = error.response?.data?.errors ?? {}
      const known = Object.keys(server).filter((key) => list.some((f) => f.name === key.split('.')[0]))
      known.forEach((key) => setError(key, { message: server[key][0] }))
      setFailure(known.length && known.length === Object.keys(server).length ? 'Periksa kembali isian yang ditandai.' : errorMessage(error))
    }
  }

  return (
    <Modal open title={title} onClose={onClose} size={size} locked={isSubmitting}
      footer={<><Button onClick={onClose} disabled={isSubmitting}>Batal</Button><Button variant="primary" busy={isSubmitting} onClick={handleSubmit(submit)}>{submitLabel}</Button></>}>
      <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
        {failure && <div className="sm:col-span-2"><Notice tone="error">{failure}</Notice></div>}
        {children && <div className="sm:col-span-2">{children}</div>}
        {list.filter((f) => !f.when || f.when(current)).map((f) => <Field key={f.name} field={f} form={form} error={errors[f.name]} current={current} />)}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

const wide = (f) => f.span === 2 || ['textarea', 'lines', 'rows', 'people', 'checks', 'file'].includes(f.type)

export function Field({ field: f, form, error, name = f.name, compact, current }) {
  const id = `f-${name.replaceAll('.', '-')}`
  const options = typeof f.options === 'function' ? f.options(current ?? {}) : f.options
  const common = { id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-e` : undefined, disabled: f.disabled, ...form.register(name) }
  if (f.type === 'checkbox') {
    return <label className={cx('flex items-center gap-2.5 self-end py-2 font-medium text-ink', f.span === 2 && 'sm:col-span-2')}><input type="checkbox" className="size-4 accent-apple-blue" {...form.register(name)} />{f.label}</label>
  }
  if (f.type === 'rows') return <Rows field={f} form={form} error={error} current={current} />
  if (f.type === 'people' || f.type === 'checks') return <MultiPick field={f} form={form} error={error} options={options} />
  let control
  if (f.type === 'textarea' || f.type === 'lines') control = <textarea rows={f.rows ?? 3} className="input" placeholder={f.placeholder} {...common} />
  else if (f.type === 'select') control = <select className="input" {...common}><option value="">{f.placeholder ?? 'Pilih…'}</option>{options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
  else if (f.type === 'person') control = <PersonSelect common={common} params={f.params} placeholder={f.placeholder} />
  else if (f.type === 'file') control = <input type="file" accept={f.accept} className="input file:mr-3 file:rounded-[8px] file:border-0 file:bg-primary-tint file:px-3 file:py-1 file:text-xs file:font-medium file:text-primary-text" {...common} />
  else control = <input type={{ date: 'date', datetime: 'datetime-local', number: 'number', money: 'number', password: 'password', email: 'email' }[f.type] ?? 'text'} step={NUMERIC.includes(f.type) ? 'any' : undefined} autoComplete={f.autoComplete ?? 'off'} className="input" placeholder={f.placeholder} {...common} />
  const req = typeof f.required === 'function' ? Boolean(f.required(current ?? {})) : Boolean(f.required)
  return (
    <div className={cx('min-w-0', wide(f) && !compact && 'sm:col-span-2')}>
      <label htmlFor={id} className="mb-1 block text-[13px] font-medium text-ink">{f.label}{req && <span className="text-error" aria-hidden> *</span>}</label>
      {control}
      {f.hint && !error && <p className="mt-1 text-xs text-muted">{f.hint}</p>}
      {error?.message && <p id={`${id}-e`} className="mt-1 text-xs font-medium text-error">{error.message}</p>}
    </div>
  )
}

const usePeople = (params) => useGet('/people', params, { staleTime: 60_000 }).data?.data ?? []

function PersonSelect({ common, params, placeholder }) {
  const people = usePeople(params)
  // key: opsi datang belakangan, nilai awal harus dipasang ulang.
  return <select key={people.length} className="input" {...common}><option value="">{placeholder ?? 'Pilih orang…'}</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}{p.unit && ` — ${p.unit}`}</option>)}</select>
}

function MultiPick({ field: f, form, error, options }) {
  const [search, setSearch] = useState('')
  const people = usePeople(f.type === 'people' ? f.params : undefined)
  const items = f.type === 'people' ? people.map((p) => ({ value: p.id, label: p.name, hint: p.unit })) : options ?? []
  const value = form.watch(f.name) ?? []
  const toggle = (v) => form.setValue(f.name, value.includes(v) ? value.filter((x) => x !== v) : [...value, v], { shouldDirty: true, shouldValidate: form.formState.isSubmitted })
  const shown = items.filter((i) => `${i.label} ${i.hint ?? ''}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className="mb-1 text-[13px] font-medium text-ink">{f.label}{f.required && <span className="text-error" aria-hidden> *</span>} <span className="font-normal text-muted">({value.length} dipilih)</span></legend>
      <div className={cx('overflow-hidden rounded-[10px] border bg-white', error ? 'border-error' : 'border-line')}>
        {items.length > 8 && <input type="search" aria-label={`Cari ${f.label}`} placeholder="Cari…" className="w-full border-b border-line px-3 py-2 text-[13px] focus:outline-none" value={search} onChange={(e) => setSearch(e.target.value)} />}
        <div className="max-h-44 overflow-y-auto py-1">
          {shown.map((i) => <label key={i.value} className="flex cursor-pointer items-center gap-2.5 px-3 py-1.5 hover:bg-primary-tint/50"><input type="checkbox" className="size-4 shrink-0 accent-apple-blue" checked={value.includes(i.value)} onChange={() => toggle(i.value)} /><span className="min-w-0 text-[13px]">{i.label}{i.hint && <span className="text-muted"> — {i.hint}</span>}</span></label>)}
          {!shown.length && <p className="px-3 py-2 text-[13px] text-muted">Tidak ada pilihan.</p>}
        </div>
      </div>
      {error?.message && <p className="mt-1 text-xs font-medium text-error">{error.message}</p>}
    </fieldset>
  )
}

function Rows({ field: f, form, error, current }) {
  const { fields: rows, append, remove } = useFieldArray({ control: form.control, name: f.name })
  const blank = () => Object.fromEntries(f.fields.map((x) => [x.name, initial(x, undefined)]))
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className="mb-1.5 text-[13px] font-medium text-ink">{f.label}{f.required && <span className="text-error" aria-hidden> *</span>}</legend>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={row.id} className="flex items-start gap-2 rounded-[12px] bg-surface-container p-3">
            <div className={cx('grid min-w-0 flex-1 gap-3', f.grid ?? 'sm:grid-cols-2')}>
              {f.fields.map((x) => <Field key={x.name} compact field={x} name={`${f.name}.${i}.${x.name}`} form={form} error={error?.[i]?.[x.name]} current={current?.[f.name]?.[i]} />)}
            </div>
            <IconButton icon={Trash2} label="Hapus baris" onClick={() => remove(i)} />
          </div>
        ))}
      </div>
      <Button small variant="ghost" icon={Plus} className="mt-1.5" onClick={() => append(blank())}>Tambah {f.label.toLowerCase()}</Button>
      {(error?.message || error?.root?.message) && <p className="text-xs font-medium text-error">{error.message ?? error.root.message}</p>}
    </fieldset>
  )
}
