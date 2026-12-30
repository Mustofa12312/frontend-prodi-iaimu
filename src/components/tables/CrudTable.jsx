import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Async, Button, IconButton } from '@/components/ui'
import { DataTable, FilterBar, useListState } from './DataTable'
import { FormDialog } from '@/components/forms/FormDialog'
import { useAction, useGet } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'

/** Halaman data referensi: daftar + tambah/ubah/arsip dari satu definisi. */
export function CrudTable({ url, noun, columns, fields, filters, manage, toValues = (r) => r, transform, size }) {
  const [state, set] = useListState()
  const query = useGet(url, { ...state, tab: undefined })
  const act = useAction()
  const [editing, setEditing] = useState(null)
  const remove = async (r) => { if (await confirmAction({ title: `Arsipkan ${noun}?`, body: `${r.name}. Data historis tetap tersimpan.`, action: 'Arsipkan', danger: true })) act('delete', `${url}/${r.id}`, null, { success: 'Data diarsipkan.' }) }
  return (
    <>
      <FilterBar state={state} set={set} filters={filters}>{manage && <Button variant="primary" icon={Plus} className="ml-auto" onClick={() => setEditing({})}>Tambah {noun}</Button>}</FilterBar>
      <Async query={query}>{({ data, meta }) => <DataTable rows={data} meta={meta} state={state} set={set} columns={[...columns, manage && { key: 'actions', label: '', align: 'right', render: (r) => <span className="inline-flex"><IconButton icon={Pencil} label={`Ubah ${r.name}`} onClick={() => setEditing(r)} /><IconButton icon={Trash2} label={`Arsipkan ${r.name}`} onClick={() => remove(r)} /></span> }]} />}</Async>
      {editing && <FormDialog title={`${editing.id ? 'Ubah' : 'Tambah'} ${noun}`} fields={typeof fields === 'function' ? fields(editing) : fields} values={editing.id ? toValues(editing) : {}} transform={transform} size={size} method={editing.id ? 'put' : 'post'} url={editing.id ? `${url}/${editing.id}` : url} onClose={() => setEditing(null)} />}
    </>
  )
}
