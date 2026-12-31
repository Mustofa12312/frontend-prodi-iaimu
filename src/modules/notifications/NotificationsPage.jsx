import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Async, Button, Empty, PageHeader, Panel } from '@/components/ui'
import { useAction, useGet } from '@/hooks/useApi'
import { ago, cx } from '@/utils/format'

export default function NotificationsPage() {
  const [page, setPage] = useState(1)
  const [unread, setUnread] = useState(false)
  const query = useGet('/notifications', { page, unread: unread ? 1 : '' })
  const preferences = useGet('/notifications/preferences')
  const act = useAction()
  const navigate = useNavigate()
  const change = (list, category, key) => act('put', '/notifications/preferences', { preferences: list.map((p) => (p.category === category ? { ...p, [key]: !p[key] } : p)) }, { success: 'Pengaturan disimpan.' })
  return (
    <>
      <PageHeader title="Notifikasi" actions={<><Button onClick={() => { setUnread(!unread); setPage(1) }}>{unread ? 'Tampilkan semua' : 'Hanya belum dibaca'}</Button><Button variant="primary" onClick={() => act('post', '/notifications/read-all', null, { success: 'Semua ditandai dibaca.' })}>Tandai semua dibaca</Button></>} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel flush><Async query={query}>{({ data, meta }) => <>
          {data.length ? <ul className="divide-y divide-line">{data.map((n) => <li key={n.id}><button type="button" className={cx('w-full px-5 py-3.5 text-left transition-colors hover:bg-surface-container', !n.read_at && 'bg-primary-tint/45')} onClick={() => { if (!n.read_at) act('post', `/notifications/${n.id}/read`, null, { silent: true }); navigate(n.data.url) }}><span className={cx('block text-ink', n.read_at ? 'font-medium' : 'font-semibold')}>{n.data.title}</span><span className="text-[13px] text-muted">{n.data.message}</span><span className="mt-0.5 block text-xs text-outline">{ago(n.created_at)}</span></button></li>)}</ul> : <Empty title="Tidak ada notifikasi" />}
          {meta.last_page > 1 && <div className="flex justify-between border-t border-line p-3"><Button small disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</Button><span className="text-muted">{page} / {meta.last_page}</span><Button small disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}>Berikutnya</Button></div>}
        </>}</Async></Panel>
        <Panel title="Pengaturan notifikasi"><Async query={preferences}>{({ data }) => <table className="w-full"><thead className="text-left text-xs text-muted"><tr><th className="pb-2 font-semibold">Jenis</th><th className="pb-2 text-center font-semibold">Aplikasi</th><th className="pb-2 text-center font-semibold">Email</th></tr></thead><tbody>{data.map((p) => <tr key={p.category} className="border-t border-line"><td className="py-2.5">{p.label}</td>{['in_app', 'email'].map((k) => <td key={k} className="text-center"><input type="checkbox" className="size-4 accent-apple-blue" aria-label={`${p.label} lewat ${k === 'email' ? 'email' : 'aplikasi'}`} checked={p[k]} onChange={() => change(data, p.category, k)} /></td>)}</tr>)}</tbody></table>}</Async></Panel>
      </div>
    </>
  )
}
