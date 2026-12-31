import { Link } from 'react-router'
import { Async, Badge, Empty, PageHeader } from '@/components/ui'
import { SUBJECT } from '@/constants/labels'
import { useGet } from '@/hooks/useApi'
import { ago } from '@/utils/format'

export default function CommunicationsPage() {
  const query = useGet('/comments/recent')
  return (
    <>
      <PageHeader title="Diskusi" description="Percakapan terbaru pada program, dokumen, evaluasi, dan instruksi yang dapat Anda akses." />
      <div className="panel max-w-4xl overflow-hidden"><Async query={query}>{({ data }) => data.length ? <ul className="divide-y divide-line">{data.map((c) => <li key={c.id}><Link to={c.url} className="block px-5 py-4 transition-colors hover:bg-primary-tint/40"><p className="flex flex-wrap items-center gap-2 text-xs text-muted">{SUBJECT[c.type]} · {ago(c.created_at)}{c.mentioned && <Badge tone="violet">Menyebut Anda</Badge>}</p><p className="font-semibold text-ink">{c.subject}</p><p className="mt-0.5 text-[13px]"><span className="text-muted">{c.user?.name}:</span> {c.body}</p></Link></li>)}</ul> : <Empty title="Belum ada diskusi">Mulai diskusi dari halaman detail program, tindak lanjut, dokumen, atau instruksi.</Empty>}</Async></div>
    </>
  )
}
