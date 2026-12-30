import { StatusBadge } from '@/components/ui'
import { dateTime } from '@/utils/format'

export function ApprovalTimeline({ instances }) {
  if (!instances?.length) return <p className="text-muted">Belum pernah diajukan.</p>
  return (
    <ol className="space-y-5">
      {instances.map((i) => (
        <li key={i.id}>
          <p className="mb-2 text-muted">Diajukan {i.submitter?.name}, {dateTime(i.created_at)}</p>
          <ul className="space-y-3 border-l-2 border-line pl-4">
            {i.approvals.map((a) => (
              <li key={a.id}>
                <p className="flex flex-wrap items-center gap-2"><strong className="font-semibold">{a.name}</strong><StatusBadge value={a.status} /></p>
                {a.actor && <p className="text-xs text-muted">{a.actor.name}{a.principal && ` atas nama ${a.principal.name}`} · {dateTime(a.acted_at)}</p>}
                {a.note && <p className="mt-1 whitespace-pre-wrap">{a.note}</p>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}
