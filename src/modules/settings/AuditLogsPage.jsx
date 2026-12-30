import { Async, Button, Empty, PageHeader } from '@/components/ui'
import { FilterBar, useListState } from '@/components/tables/DataTable'
import { AuditTrail } from '@/components/AuditTrail'
import { ACTION, SUBJECT, toOptions } from '@/constants/labels'
import { useGet } from '@/hooks/useApi'

export default function AuditLogsPage() {
  const [state, set] = useListState()
  const query = useGet('/audit-logs', state)
  return (
    <>
      <PageHeader title="Riwayat aktivitas" description="Catatan bersifat permanen dan tidak dapat diubah atau dihapus melalui aplikasi." />
      <FilterBar state={state} set={set} filters={[{ name: 'action', label: 'Semua aktivitas', options: toOptions(ACTION) }, { name: 'type', label: 'Semua objek', options: toOptions(SUBJECT) }, { name: 'from', label: 'Dari', type: 'date' }, { name: 'to', label: 'Sampai', type: 'date' }]} />
      <div className="panel p-4"><Async query={query}>{({ data, meta }) => data.length ? <><AuditTrail logs={data} withSubject /><div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-muted"><Button small disabled={meta.current_page <= 1} onClick={() => set({ page: meta.current_page - 1 })}>Sebelumnya</Button><span>{meta.current_page} / {meta.last_page}</span><Button small disabled={meta.current_page >= meta.last_page} onClick={() => set({ page: meta.current_page + 1 })}>Berikutnya</Button></div></> : <Empty title="Tidak ada aktivitas yang cocok" />}</Async></div>
    </>
  )
}
