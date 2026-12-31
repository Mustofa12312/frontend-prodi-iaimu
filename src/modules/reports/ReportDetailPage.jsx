import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { FileDown, RefreshCw, Trash2 } from 'lucide-react'
import { Async, Button, Notice, PageHeader, Panel, StatusBadge, Tabs } from '@/components/ui'
import { Letterhead } from '@/components/Letterhead'
import { ApprovalTimeline } from '@/components/ApprovalTimeline'
import { Discussion } from '@/components/Discussion'
import { useAction, useDownload, useGet } from '@/hooks/useApi'
import { confirmAction } from '@/stores/feedback'
import { cx, dateTime, number, semesterName } from '@/utils/format'

export default function ReportDetailPage() {
  const { id } = useParams()
  const query = useGet(`/reports/${id}`, undefined, { placeholderData: undefined })
  return <Async query={query}>{(r) => <Detail key={r.data.id} report={r.data} abilities={r.abilities} approvals={r.approvals} />}</Async>
}

function Detail({ report: r, abilities, approvals }) {
  const act = useAction()
  const download = useDownload()
  const navigate = useNavigate()
  const [tab, setTab] = useState('preview')
  const [text, setText] = useState(() => Object.fromEntries(r.sections.map((s) => [s.key, s.content ?? ''])))
  const [title, setTitle] = useState(r.title)
  const [busy, setBusy] = useState(false)
  const dirty = title !== r.title || r.sections.some((s) => (s.content ?? '') !== text[s.key])
  const url = `/reports/${r.id}`
  const save = async (options = { success: 'Narasi tersimpan.' }) => { setBusy(true); const ok = await act('put', url, { title, sections: text }, options); setBusy(false); return ok }
  const submit = async () => { if (await confirmAction({ title: 'Kirim laporan?', body: 'Data terbaru akan diambil dari sistem, lalu laporan dikunci selama pemeriksaan.', action: 'Kirim' }) && (!dirty || await save({}))) act('post', `${url}/submit`, null, { success: 'Laporan dikirim.' }) }
  const decide = async (action) => { const ok = await confirmAction({ title: { approved: 'Setujui laporan?', revision: 'Kembalikan untuk revisi?' }[action], action: { approved: 'Setujui', revision: 'Kembalikan' }[action], note: action === 'approved' ? 'optional' : 'required' }); if (ok) act('post', `${url}/approve`, { action, note: ok.note }, { success: 'Keputusan tersimpan.' }) }
  const remove = async () => { if (await confirmAction({ title: 'Arsipkan laporan ini?', action: 'Arsipkan', danger: true }) && await act('delete', url)) navigate('/reports') }
  const s = r.snapshot
  const part = (key) => { const x = r.sections.find((i) => i.key === key); return text[key]?.trim() && <section key={key}><h3 className="mt-6 mb-1.5 text-base font-semibold text-primary-text">{x.title}</h3><p className="whitespace-pre-wrap">{text[key]}</p></section> }
  return (
    <>
      <PageHeader back={{ to: '/reports', label: 'Laporan' }} title={r.title} description={<span className="flex flex-wrap items-center gap-2"><StatusBadge value={r.status} />{r.number} · {semesterName(r.semester)} {r.year}</span>}
        actions={<><Button icon={FileDown} onClick={() => download(`${url}/export`, { format: 'pdf' })}>PDF</Button><Button icon={FileDown} onClick={() => download(`${url}/export`, { format: 'xlsx' })}>Excel</Button>
          {abilities.edit && <><Button icon={Trash2} onClick={remove}>Arsipkan</Button><Button icon={RefreshCw} onClick={() => act('post', `${url}/generate`, null, { success: 'Data terbaru diambil.' })}>Ambil data</Button><Button variant="primary" onClick={submit}>Kirim laporan</Button></>}
          {abilities.approve && <><Button onClick={() => decide('revision')}>Kembalikan</Button><Button variant="primary" onClick={() => decide('approved')}>Setujui</Button></>}</>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'preview', label: 'Pratinjau' }, abilities.edit && { value: 'edit', label: 'Narasi' }, { value: 'approvals', label: 'Pengesahan' }, { value: 'discussion', label: 'Diskusi' }]} />
      {tab === 'edit' && <Panel title="Narasi penyusun" className="max-w-4xl" actions={<Button small variant="primary" busy={busy} disabled={!dirty} onClick={() => save()}>Simpan narasi</Button>}>
        <div className="space-y-4"><label className="block"><span className="mb-1 block font-semibold">Judul</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>{r.sections.map((x) => <label key={x.key} className="block"><span className="mb-1 block font-semibold">{x.title}{x.key === 'executive_summary' && <span className="font-normal text-muted"> (wajib sebelum dikirim)</span>}</span><textarea rows={4} className="input" value={text[x.key]} onChange={(e) => setText({ ...text, [x.key]: e.target.value })} /></label>)}</div>
      </Panel>}
      {tab === 'approvals' && <Panel><ApprovalTimeline instances={approvals} /></Panel>}
      {tab === 'discussion' && <Panel><Discussion type="report" id={r.id} /></Panel>}
      {tab === 'preview' && <article className="panel mx-auto max-w-5xl px-5 py-7 md:px-10">
        {dirty && <div className="mb-4"><Notice>Narasi belum disimpan.</Notice></div>}
        <Letterhead role={{ executive: 'rektor', field: 'wakil_rektor', faculty: 'dekan', study_program: 'kaprodi' }[r.type]} unit={s.unit} />
        <h2 className="text-xl font-bold">{title}</h2><p className="text-muted">{s.unit} · {semesterName(r.semester)} {r.year} · disusun {r.creator?.name}, data per {dateTime(r.generated_at)}</p>
        {['introduction', 'executive_summary'].map(part)}
        <h3 className="mt-6 mb-1.5 text-base font-semibold text-primary-text">Ringkasan data</h3>
        <dl className="grid gap-x-10 sm:grid-cols-2">{Object.entries(s.summary).map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-1.5"><dt>{k}</dt><dd className="font-semibold tabular-nums">{v === null ? 'Belum ada data' : number(v)}</dd></div>)}</dl>
        {Object.entries(s.tables).map(([key, t]) => <section key={key}><h3 className="mt-6 mb-1.5 text-base font-semibold text-primary-text">{t.title}</h3>{t.rows.length ? <div className="overflow-x-auto"><table className="w-full"><thead className="border-b-2 border-primary text-left text-xs"><tr>{t.columns.map((c) => <th key={c} className="px-2 py-1.5 first:pl-0">{c}</th>)}</tr></thead><tbody className="divide-y divide-line">{t.rows.map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} className={cx('px-2 py-1.5 align-top first:pl-0', typeof c === 'number' && 'tabular-nums')}>{typeof c === 'number' ? number(c) : c}</td>)}</tr>)}</tbody></table></div> : <p className="text-muted">Tidak ada data pada periode ini.</p>}</section>)}
        {['evaluation', 'obstacles', 'solutions', 'follow_up_plan', 'closing'].map(part)}
        <h3 className="mt-6 mb-1.5 text-base font-semibold text-primary-text">Pengesahan</h3><p>{r.approver ? `Disahkan oleh ${r.approver.name}, ${dateTime(r.approved_at)}.` : 'Belum disahkan.'}</p>
      </article>}
    </>
  )
}
