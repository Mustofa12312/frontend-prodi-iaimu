import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { Bell, ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, LogOut, Menu, Search, UserRound, X } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { SEMESTERS, SUBJECT, roleName } from '@/constants/labels'
import { useCan, useGet, usePeriod } from '@/hooks/useApi'
import { api } from '@/services/api'
import { useLayout, useSession } from '@/stores/session'
import { ago, cx, semesterName } from '@/utils/format'
import { FLAT, NAVIGATION } from '../router/navigation'

export function AppLayout({ children }) {
  const { collapsed, mobileOpen, setMobileOpen, toggle } = useLayout()
  const { pathname } = useLocation()
  useEffect(() => setMobileOpen(false), [pathname, setMobileOpen])

  return (
    <div className="min-h-dvh bg-canvas text-ink lg:flex">
      <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[10px] focus:bg-white focus:px-3 focus:py-2 focus:shadow-md">
        Langsung ke konten
      </a>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          className="fixed inset-0 z-30 bg-ink/25 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={cx(
          'apple-sidebar-glass fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between px-3 py-4 transition-[width,transform] duration-150 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full max-lg:invisible',
          collapsed && 'lg:w-20',
        )}
      >
        <Sidebar collapsed={collapsed} onToggle={toggle} onClose={() => setMobileOpen(false)} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="konten" className="mx-auto w-full max-w-[1440px] flex-1 overflow-x-clip px-3.5 pt-2 pb-8 sm:px-5 md:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}

function Sidebar({ collapsed, onToggle, onClose }) {
  const can = useCan()
  const user = useSession((s) => s.user)
  const { pathname } = useLocation()
  const institution = useGet('/institutions', undefined, { staleTime: 300_000 }).data?.data?.[0]
  const campus = institution?.short_name || institution?.name || user?.institution?.short_name || user?.institution?.name || 'IAIMU Pamekasan'

  const activeGroup = useMemo(() => {
    const found = NAVIGATION.find((g) => g.label && g.items.some((i) => (i.to === '/' ? pathname === '/' : pathname.startsWith(i.to))))
    return found?.label ?? 'Perencanaan'
  }, [pathname])

  const [openGroups, setOpenGroups] = useState(() => ({ [activeGroup]: true }))
  useEffect(() => {
    setOpenGroups((prev) => (prev[activeGroup] ? prev : { ...prev, [activeGroup]: true }))
  }, [activeGroup])

  const toggleGroup = (label) => setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }))

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-5">
        <div className={cx('flex items-center gap-3 px-2.5 py-1', collapsed && 'lg:justify-center lg:px-0')}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-apple-blue/10 text-apple-blue">
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
              <path d="M9.5 21v-6a2.5 2.5 0 0 1 5 0v6" />
            </svg>
          </div>
          <div className={cx('flex min-w-0 flex-col', collapsed && 'lg:hidden')}>
            <span className="truncate text-[15px] leading-tight font-semibold tracking-tight text-ink">IUMS</span>
            <span className="truncate text-xs leading-tight font-medium text-muted">{campus}</span>
          </div>
          <button type="button" aria-label="Tutup menu" className="ml-auto rounded-[10px] p-1 text-muted hover:bg-surface-container hover:text-ink lg:hidden" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Navigasi utama" className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
          {NAVIGATION.map((group) => {
            const items = group.items.filter((i) => can(i.permission))
            if (!items.length) return null
            if (!group.label) {
              return (
                <div key="top" className="flex flex-col gap-1">
                  {items.map((item) => <NavItem key={item.to} item={item} collapsed={collapsed} />)}
                </div>
              )
            }
            const isOpen = Boolean(openGroups[group.label])
            return (
              <div key={group.label} className="w-full">
                {collapsed && (
                  <div className="hidden flex-col gap-1 border-t border-line/70 pt-2 lg:flex">
                    {items.map((item) => <NavItem key={item.to} item={item} collapsed />)}
                  </div>
                )}
                <div className={cx(collapsed && 'lg:hidden')}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleGroup(group.label)}
                    className="flex w-full items-center justify-between rounded-[10px] px-3 py-1.5 text-muted transition-colors duration-150 hover:text-ink"
                  >
                    <span className="text-xs font-semibold tracking-wider uppercase">{group.label}</span>
                    <ChevronRight size={14} className={cx('transition-transform duration-200', isOpen && 'rotate-90')} aria-hidden />
                  </button>
                  {isOpen && (
                    <div className="mt-0.5 flex flex-col gap-0.5">
                      {items.map((item) => <NavItem key={item.to} item={item} collapsed={false} />)}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </nav>
      </div>

      <div className="hidden border-t border-line pt-3 lg:block">
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Perluas menu' : 'Ciutkan menu'}
          className={cx('flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-muted transition-colors duration-150 hover:bg-surface-container hover:text-ink', collapsed && 'justify-center px-0')}
        >
          {collapsed ? <ChevronsRight size={16} className="shrink-0" /> : <ChevronsLeft size={16} className="shrink-0" />}
          {!collapsed && <span>Ciutkan</span>}
        </button>
      </div>
    </>
  )
}

function NavItem({ item, collapsed }) {
  const { to, label, icon: Icon } = item
  return (
    <NavLink
      to={to}
      end={to === '/'}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors duration-150',
          isActive ? 'bg-apple-blue/10 text-apple-blue' : 'text-ink hover:bg-surface-container',
          collapsed && 'lg:justify-center lg:px-0 lg:py-2',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={17} strokeWidth={1.5} className={cx('shrink-0', isActive ? 'text-apple-blue' : 'text-muted')} aria-hidden />
          <span className={cx('truncate', collapsed && 'lg:sr-only')}>{label}</span>
        </>
      )}
    </NavLink>
  )
}

function useDismiss(open, close) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) close()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onDown)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onDown)
    }
  }, [open, close])
  return ref
}

function Topbar() {
  const setMobileOpen = useLayout((s) => s.setMobileOpen)
  const { pathname } = useLocation()
  const current = FLAT.find((n) => n.to !== '/' && pathname.startsWith(n.to))
  return (
    <header className="sticky top-0 z-20 flex h-15 items-center justify-between gap-2 bg-canvas/85 px-3.5 backdrop-blur-md sm:h-16 sm:gap-4 sm:px-5 md:px-8">
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          aria-label="Buka menu"
          onClick={() => setMobileOpen(true)}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-muted shadow-xs ring-1 ring-line transition-colors hover:text-ink lg:hidden"
        >
          <Menu size={18} />
        </button>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-muted sm:gap-2">
          <Link to="/" className={cx('truncate transition-colors hover:text-ink', current && 'max-sm:hidden')}>Dashboard</Link>
          {current && (
            <>
              <span aria-hidden className="text-outline max-sm:hidden">/</span>
              <span className="truncate text-ink">{current.label}</span>
            </>
          )}
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <GlobalSearch />
        <PeriodPicker />
        <Notifications />
        <Profile />
      </div>
    </header>
  )
}

function GlobalSearch() {
  const can = useCan()
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  const ref = useDismiss(open, () => setOpen(false))

  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 250)
    return () => clearTimeout(t)
  }, [text])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
        setTimeout(() => inputRef.current?.focus(), 0)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const { data, isFetching } = useGet('/search', { q: term }, { enabled: open && term.length > 1 })
  const menuMatches = useMemo(() => {
    if (!term) return []
    const q = term.toLowerCase()
    return FLAT.filter((item) => can(item.permission) && item.label.toLowerCase().includes(q)).slice(0, 4)
  }, [term, can])

  const go = (url) => {
    setOpen(false)
    setText('')
    navigate(url)
  }

  const hasResults = menuMatches.length > 0 || (data?.data?.length ?? 0) > 0

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Cari menu atau data"
        onClick={() => { setOpen(!open); setTimeout(() => inputRef.current?.focus(), 20) }}
        className="inline-flex size-9 items-center justify-center rounded-full bg-white text-muted shadow-xs ring-1 ring-line transition-colors hover:bg-surface-container hover:text-ink sm:hidden"
      >
        <Search size={16} strokeWidth={1.5} />
      </button>

      <div className="relative hidden w-64 items-center sm:flex">
        <Search size={15} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 text-muted" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          aria-label="Cari di IUMS"
          placeholder="Cari menu atau data..."
          value={text}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setText(e.target.value); setOpen(true) }}
          className="h-9 w-full rounded-full border-0 bg-white pr-11 pl-9 text-[13px] text-ink shadow-xs ring-1 ring-line placeholder:text-muted focus:ring-2 focus:ring-apple-blue focus:outline-none"
        />
        <span className="pointer-events-none absolute right-3 text-[11px] font-medium text-muted">⌘K</span>
      </div>

      {open && (
        <div className={cx('fixed inset-x-3 top-16 z-30 rounded-2xl bg-white p-2 apple-card-shadow ring-1 ring-black/[0.06] sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-96', !term.length && 'sm:hidden')}>
          <div className="mb-1.5 sm:hidden">
            <input
              autoFocus
              type="search"
              aria-label="Cari menu atau data"
              placeholder="Cari menu atau data..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="input"
            />
          </div>
          {!term && <p className="px-3 py-2 text-xs text-muted">Ketik nama menu, program, dokumen, atau laporan…</p>}
          {menuMatches.length > 0 && (
            <div className="mb-1">
              <p className="px-3 py-1 text-[11px] font-semibold tracking-wider text-muted uppercase">Menu</p>
              <ul>
                {menuMatches.map((m) => (
                  <li key={m.to}>
                    <button type="button" onClick={() => go(m.to)} className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium hover:bg-primary-tint hover:text-primary-text">
                      <m.icon size={15} className="shrink-0 text-muted" />
                      <span>{m.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {term.length > 1 && (data?.data?.length ?? 0) > 0 && (
            <div>
              <p className="px-3 py-1 text-[11px] font-semibold tracking-wider text-muted uppercase">Data</p>
              <ul className="max-h-72 overflow-y-auto">
                {data.data.map((r) => (
                  <li key={r.type + r.id}>
                    <button type="button" onClick={() => go(r.url)} className="block w-full rounded-[10px] px-3 py-2 text-left hover:bg-primary-tint">
                      <span className="block text-[13px] font-medium text-ink">{r.title}</span>
                      <span className="text-xs text-muted">{SUBJECT[r.type]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {term.length > 1 && !isFetching && !hasResults && (
            <p className="px-3 py-3 text-[13px] text-muted">Tidak ada hasil untuk “{term}”.</p>
          )}
        </div>
      )}
    </div>
  )
}

function PeriodPicker() {
  const { year, semester, periods, setPeriod } = usePeriod()
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const years = [...new Set([year, ...periods.map((p) => p.year)])].sort((a, b) => b - a)
  const currentLabel = semester ? `${semesterName(semester)} ${year}` : `Semua ${year}`

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Pilih periode"
        onClick={() => setOpen(!open)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-2.5 text-xs font-medium text-ink shadow-xs ring-1 ring-line transition-colors duration-150 hover:bg-surface-container sm:gap-2 sm:px-3.5 sm:text-[13px]"
      >
        <span className="max-w-22 truncate sm:max-w-28">{currentLabel}</span>
        <ChevronDown size={14} className="text-muted" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-48 rounded-[12px] bg-white py-1.5 apple-card-shadow ring-1 ring-line">
          {years.map((y) => (
            <div key={y} className="py-0.5">
              <p className="px-3 py-1 text-[11px] font-semibold tracking-wider text-muted uppercase">Tahun {y}/{y + 1}</p>
              {SEMESTERS.map((s) => {
                const active = year === y && semester === s.value
                return (
                  <button
                    key={`${y}-${s.value}`}
                    type="button"
                    onClick={() => { setPeriod({ year: y, semester: s.value }); setOpen(false) }}
                    className={cx(
                      'block w-full px-3 py-1.5 text-left text-[13px] font-medium transition-colors',
                      active ? 'bg-primary-tint text-primary-text' : 'text-ink hover:bg-surface-container',
                    )}
                  >
                    {s.label} {y}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => { setPeriod({ year: y, semester: '' }); setOpen(false) }}
                className={cx(
                  'block w-full px-3 py-1.5 text-left text-[13px] font-medium transition-colors',
                  year === y && !semester ? 'bg-primary-tint text-primary-text' : 'text-ink hover:bg-surface-container',
                )}
              >
                Semua {y}
              </button>
            </div>
          ))}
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
    if (!n.read_at) {
      await api.post(`/notifications/${n.id}/read`).catch(() => {})
      client.invalidateQueries({ queryKey: ['/notifications'] })
    }
  }
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Notifikasi, ${data?.unread ?? 0} belum dibaca`}
        onClick={() => setOpen(!open)}
        className="inline-flex size-9 items-center justify-center rounded-full bg-white text-muted shadow-xs ring-1 ring-line transition-colors duration-150 hover:bg-surface-container hover:text-ink"
      >
        <Bell size={16} strokeWidth={1.5} />
      </button>
      {data?.unread > 0 && (
        <span aria-hidden className="pointer-events-none absolute -top-0.5 -right-0.5 min-w-4.5 rounded-full bg-error px-1 text-center text-[10px] leading-4.5 font-bold text-white">
          {data.unread > 99 ? '99+' : data.unread}
        </span>
      )}
      {open && (
        <div className="fixed inset-x-3 top-17 z-30 overflow-hidden rounded-2xl bg-white apple-card-shadow ring-1 ring-black/[0.06] sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-96">
          <p className="border-b border-line px-4 py-3 text-[15px] font-semibold">Notifikasi</p>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {data?.data.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => visit(n)}
                  className={cx('w-full px-4 py-3 text-left transition-colors hover:bg-surface-container', !n.read_at && 'bg-primary-tint/45')}
                >
                  <span className="block text-[13px] font-semibold text-ink">{n.data.title}</span>
                  <span className="line-clamp-2 text-[13px] text-muted">{n.data.message}</span>
                  <span className="mt-0.5 block text-xs text-outline">{ago(n.created_at)}</span>
                </button>
              </li>
            ))}
            {data?.data.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">Belum ada notifikasi.</li>}
          </ul>
          <Link to="/notifications" onClick={() => setOpen(false)} className="link block border-t border-line px-4 py-3 text-center text-[13px]">
            Lihat semua dan pengaturan
          </Link>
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
  const initials = (user.name || 'U').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  const logout = async () => {
    await api.post('/auth/logout').catch(() => {})
    client.clear()
    setUser(null)
  }
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Menu profil"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2.5 rounded-full bg-white p-1 text-left shadow-xs ring-1 ring-line transition-colors duration-150 hover:bg-surface-container xl:py-1 xl:pr-3 xl:pl-1.5"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-medium text-white">{initials}</span>
        <span className="hidden max-w-44 xl:block">
          <span className="block truncate text-xs leading-tight font-medium text-ink">{user.name}</span>
          <span className="block truncate text-[11px] leading-tight text-muted">{roleName(user.primary_role)} · {unit}</span>
        </span>
      </button>
      {open && (
        <div className="absolute top-12 right-0 z-30 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white p-1.5 apple-card-shadow ring-1 ring-black/[0.06]">
          <div className="border-b border-line px-3 pt-2 pb-2.5">
            <p className="font-semibold text-ink">{user.name}</p>
            <p className="mt-0.5 text-xs text-muted">{user.roles.map(roleName).join(', ')}<br />{unit}</p>
          </div>
          <Link to="/profile" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-ink hover:bg-surface-container">
            <UserRound size={15} className="text-muted" />Profil dan kata sandi
          </Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-error hover:bg-red-50">
            <LogOut size={15} />Keluar
          </button>
        </div>
      )}
    </div>
  )
}