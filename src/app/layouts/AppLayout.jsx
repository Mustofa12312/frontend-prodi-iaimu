import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { Bell, ChevronsLeft, LogOut, Menu, Search, UserRound, X } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { IconButton } from '@/components/ui'
import { SEMESTERS, SUBJECT, roleName } from '@/constants/labels'
import { useCan, useGet, usePeriod } from '@/hooks/useApi'
import { api } from '@/services/api'
import { useLayout, useSession } from '@/stores/session'
import { ago, cx } from '@/utils/format'
import { FLAT, NAVIGATION } from '../router/navigation'

export function AppLayout({ children }) {
  const { collapsed, mobileOpen, setMobileOpen, toggle } = useLayout()
  const { pathname } = useLocation()
  useEffect(() => setMobileOpen(false), [pathname, setMobileOpen])
  return (
    <div className="min-h-dvh lg:flex">
      <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Langsung ke konten</a>
      {mobileOpen && <button type="button" aria-label="Tutup menu" className="fixed inset-0 z-30 bg-navy-950/50 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={cx('fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-950 text-white transition-[width,transform] lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0', mobileOpen ? 'translate-x-0' : '-translate-x-full max-lg:invisible', collapsed && 'lg:w-17')}>
        <Sidebar collapsed={collapsed} onClose={() => setMobileOpen(false)} />
        <button type="button" onClick={toggle} aria-label={collapsed ? 'Perluas menu' : 'Ciutkan menu'} className="hidden items-center gap-3 border-t border-white/10 px-5.5 py-3 text-white/70 hover:text-white lg:flex"><ChevronsLeft size={18} className={cx('shrink-0 transition-transform', collapsed && 'rotate-180')} />{!collapsed && 'Ciutkan'}</button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="konten" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 md:px-6 md:py-6">{children}</main>
      </div>
    </div>
  )
}

function Sidebar({ collapsed, onClose }) {
  const can = useCan()
  const user = useSession((s) => s.user)
  const campus = user?.institution?.short_name || user?.institution?.name || 'IAIMU Pamekasan'
  return (
    <>
      <div className="flex h-15 shrink-0 items-center gap-3 px-4.5">
        <img src="/icon.svg" alt="" className="size-8 rounded-md ring-1 ring-white/20" />
        <div className={cx('min-w-0', collapsed && 'lg:hidden')}>
          <span className="block text-base leading-tight font-bold tracking-tight">IUMS</span>
          <span className="block truncate text-[11px] leading-tight text-white/65">{campus}</span>
        </div>
        <button type="button" aria-label="Tutup menu" className="ml-auto lg:hidden" onClick={onClose}><X size={20} /></button>
      </div>
      <nav aria-label="Navigasi utama" className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-4 [scrollbar-color:#35507f_transparent] [scrollbar-width:thin]">
        {NAVIGATION.map((group) => {
          const items = group.items.filter((i) => can(i.permission))
          if (!items.length) return null
          return (
            <div key={group.label ?? 'main'} className="mt-3 first:mt-1">
              {group.label && <p className={cx('px-2.5 pb-1 text-xs text-white/55', collapsed && 'lg:invisible lg:h-1 lg:pb-0')}>{group.label}</p>}
              {items.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === '/'} title={collapsed ? label : undefined} className={({ isActive }) => cx('flex items-center gap-3 rounded-md px-2.5 py-2 font-medium', isActive ? 'bg-white/14 text-white' : 'text-white/75 hover:bg-white/7 hover:text-white', collapsed && 'lg:justify-center')}>
                  <Icon size={18} className="shrink-0" aria-hidden /><span className={cx('truncate', collapsed && 'lg:sr-only')}>{label}</span>
                </NavLink>
              ))}
            </div>
          )
        })}
      </nav>
    </>
  )
}

function useDismiss(open, close) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) close() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onDown)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onDown) }
  }, [open, close])
  return ref
}

function Topbar() {
  const setMobileOpen = useLayout((s) => s.setMobileOpen)
  const { pathname } = useLocation()
  const { year, semester, periods, setPeriod } = usePeriod()
  const current = FLAT.find((n) => n.to !== '/' && pathname.startsWith(n.to))
  const years = [...new Set([year, ...periods.map((p) => p.year)])].sort((a, b) => b - a)
  return (
    <div className="sticky top-0 z-20 flex h-15 items-center gap-2 border-b border-line bg-white px-3 md:px-6">
      <IconButton icon={Menu} label="Buka menu" className="lg:hidden" onClick={() => setMobileOpen(true)} />
      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-muted md:flex">
        <Link to="/" className="hover:text-ink">Dashboard</Link>
        {current && <><span aria-hidden>/</span><Link to={current.to} className="truncate font-semibold text-ink">{current.label}</Link></>}
      </nav>
      <div className="ml-auto flex items-center gap-1.5">
        <GlobalSearch />
        <select aria-label="Periode" className="input w-auto py-1.5 max-sm:max-w-32" value={`${year}-${semester ?? ''}`} onChange={(e) => { const [y, s] = e.target.value.split('-'); setPeriod({ year: Number(y), semester: s }) }}>
          {years.map((y) => <optgroup key={y} label={`Tahun ${y}/${y + 1}`}>{SEMESTERS.map((s) => <option key={s.value} value={`${y}-${s.value}`}>{s.label} {y}</option>)}<option value={`${y}-`}>Semua {y}</option></optgroup>)}
        </select>
        <Notifications />
        <Profile />
      </div>
    </div>
  )
}

function GlobalSearch() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  const ref = useDismiss(open, () => setOpen(false))
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim()), 300); return () => clearTimeout(t) }, [text])
  const { data, isFetching } = useGet('/search', { q: term }, { enabled: open && term.length > 1 })
  return (
    <div ref={ref} className="relative">
      <IconButton icon={Search} label="Cari di semua modul" aria-expanded={open} onClick={() => setOpen(!open)} />
      {open && (
        <div className="fixed inset-x-3 top-16 z-30 rounded-lg border border-line bg-white p-2 shadow-lg sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-96">
          <input autoFocus type="search" aria-label="Cari di semua modul" className="input" placeholder="Cari program, dokumen, laporan…" value={text} onChange={(e) => setText(e.target.value)} />
          <ul className="mt-1 max-h-80 overflow-y-auto">
            {term.length > 1 && data?.data.map((r) => <li key={r.type + r.id}><Link to={r.url} onClick={() => setOpen(false)} className="block rounded px-3 py-2 hover:bg-navy-50"><span className="block font-medium">{r.title}</span><span className="text-xs text-muted">{SUBJECT[r.type]}</span></Link></li>)}
          </ul>
          {term.length > 1 && !isFetching && data?.data.length === 0 && <p className="px-3 py-3 text-muted">Tidak ada hasil untuk “{term}”.</p>}
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const navigate = useNavigate()
  const client = useQueryClient()
  const { data } = useGet('/notifications', { per_page: 6 }, { refetchInterval: 60_000 })
  const visit = async (n) => {
    setOpen(false)
    navigate(n.data.url)
    if (!n.read_at) { await api.post(`/notifications/${n.id}/read`).catch(() => {}); client.invalidateQueries({ queryKey: ['/notifications'] }) }
  }
  return (
    <div ref={ref} className="relative">
      <IconButton icon={Bell} label={`Notifikasi, ${data?.unread ?? 0} belum dibaca`} aria-expanded={open} onClick={() => setOpen(!open)} />
      {data?.unread > 0 && <span aria-hidden className="pointer-events-none absolute top-0.5 right-0 min-w-4.5 rounded-full bg-red-700 px-1 text-center text-[11px] leading-4.5 font-bold text-white">{data.unread > 99 ? '99+' : data.unread}</span>}
      {open && (
        <div className="fixed inset-x-3 top-16 z-30 rounded-lg border border-line bg-white shadow-lg sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-96">
          <p className="border-b border-line px-4 py-3 font-bold">Notifikasi</p>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {data?.data.map((n) => <li key={n.id}><button type="button" onClick={() => visit(n)} className={cx('w-full px-4 py-3 text-left hover:bg-navy-50', !n.read_at && 'bg-navy-50/60')}><span className="block font-semibold">{n.data.title}</span><span className="line-clamp-2 text-muted">{n.data.message}</span><span className="text-xs text-muted">{ago(n.created_at)}</span></button></li>)}
            {data?.data.length === 0 && <li className="px-4 py-6 text-center text-muted">Belum ada notifikasi.</li>}
          </ul>
          <Link to="/notifications" onClick={() => setOpen(false)} className="link block border-t border-line px-4 py-3 text-center">Lihat semua dan pengaturan</Link>
        </div>
      )}
    </div>
  )
}

function Profile() {
  const { user, setUser } = useSession()
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const client = useQueryClient()
  const unit = user.assignments.map((a) => a.study_program?.name ?? a.faculty?.name ?? a.organizational_unit?.name ?? (a.field && `Bidang ${a.field.name}`)).filter(Boolean).join(', ') || 'Institusi'
  const logout = async () => { await api.post('/auth/logout').catch(() => {}); client.clear(); setUser(null) }
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-label="Menu profil" onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-md p-1 text-left hover:bg-navy-50">
        <span className="grid size-8 place-items-center rounded-full bg-navy-800 text-xs font-bold text-white">{user.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}</span>
        <span className="hidden max-w-44 xl:block"><span className="block truncate font-semibold">{user.name}</span><span className="block truncate text-xs text-muted">{roleName(user.primary_role)} · {unit}</span></span>
      </button>
      {open && (
        <div className="absolute top-11 right-0 z-30 w-64 rounded-lg border border-line bg-white p-1.5 shadow-lg">
          <div className="border-b border-line px-3 pt-1.5 pb-2.5"><p className="font-semibold">{user.name}</p><p className="text-xs text-muted">{user.roles.map(roleName).join(', ')}<br />{unit}</p></div>
          <Link to="/profile" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded px-3 py-2 hover:bg-navy-50"><UserRound size={16} />Profil dan kata sandi</Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-red-800 hover:bg-red-50"><LogOut size={16} />Keluar</button>
        </div>
      )}
    </div>
  )
}
