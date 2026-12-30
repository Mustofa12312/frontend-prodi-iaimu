import { Component, lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { AppLayout } from '@/app/layouts/AppLayout'
import { Button, Empty, Loading } from '@/components/ui'
import { useCan } from '@/hooks/useApi'
import { useSession } from '@/stores/session'
import { FLAT } from './navigation'

const page = (load, name = 'default') => lazy(() => load().then((m) => ({ default: m[name] })))
const Login = page(() => import('@/modules/auth/AuthPages'), 'LoginPage')
const Forgot = page(() => import('@/modules/auth/AuthPages'), 'ForgotPasswordPage')
const Reset = page(() => import('@/modules/auth/AuthPages'), 'ResetPasswordPage')

const PAGES = {
  '/': page(() => import('@/modules/dashboard/DashboardPage')),
  '/my-tasks': page(() => import('@/modules/programs/MyTasksPage')),
  '/programs': page(() => import('@/modules/programs/ProgramsPage')),
  '/programs/:id': page(() => import('@/modules/programs/ProgramDetailPage')),
  '/strategic-planning': page(() => import('@/modules/strategic-planning/StrategicPage')),
  '/budgets': page(() => import('@/modules/budgets/BudgetsPage')),
  '/agenda': page(() => import('@/modules/agenda/AgendaPage')),
  '/indicators': page(() => import('@/modules/indicators/IndicatorsPage')),
  '/performance': page(() => import('@/modules/performance/PerformancePage')),
  '/evaluations': page(() => import('@/modules/performance/EvaluationsPage')),
  '/follow-ups': page(() => import('@/modules/follow-ups/FollowUpsPage')),
  '/follow-ups/:id': page(() => import('@/modules/follow-ups/FollowUpsPage'), 'FollowUpDetailPage'),
  '/accreditation': page(() => import('@/modules/accreditation/AccreditationPage')),
  '/quality-audits': page(() => import('@/modules/audit/QualityAuditsPage')),
  '/documents': page(() => import('@/modules/documents/DocumentsPage')),
  '/reports': page(() => import('@/modules/reports/ReportsPage')),
  '/reports/:id': page(() => import('@/modules/reports/ReportDetailPage')),
  '/approvals': page(() => import('@/modules/approvals/ApprovalsPage')),
  '/instructions': page(() => import('@/modules/instructions/InstructionsPage')),
  '/instructions/:id': page(() => import('@/modules/instructions/InstructionsPage'), 'InstructionDetailPage'),
  '/decisions': page(() => import('@/modules/decisions/DecisionsPage')),
  '/communications': page(() => import('@/modules/communications/CommunicationsPage')),
  '/organization': page(() => import('@/modules/organization/OrganizationPage')),
  '/users': page(() => import('@/modules/users/UsersPage')),
  '/roles': page(() => import('@/modules/users/RolesPage')),
  '/settings': page(() => import('@/modules/settings/SettingsPage')),
  '/audit-logs': page(() => import('@/modules/settings/AuditLogsPage')),
  '/notifications': page(() => import('@/modules/notifications/NotificationsPage')),
  '/profile': page(() => import('@/modules/auth/ProfilePage')),
}

/** Penjagaan rute hanya untuk kenyamanan; otorisasi sebenarnya selalu di backend. */
function Guard({ path, children }) {
  const can = useCan()
  const item = FLAT.find((n) => n.to === path || (n.to !== '/' && path.startsWith(`${n.to}/`)))
  if (item && !can(item.permission)) return <Empty title="Halaman ini tidak tersedia untuk peran Anda">Hubungi Super Admin bila Anda membutuhkan aksesnya.</Empty>
  return children
}

function RequireAuth() {
  const user = useSession((s) => s.user)
  const location = useLocation()
  if (user === undefined) return <Loading label="Menyiapkan IUMS…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <AppLayout><PageBoundary key={location.pathname}><Suspense fallback={<Loading />}><Outlet /></Suspense></PageBoundary></AppLayout>
}

class PageBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <Empty title="Halaman gagal ditampilkan" action={<Button onClick={() => window.location.reload()}>Muat ulang</Button>}>Muat ulang halaman. Jika masih terjadi, laporkan kepada Super Admin.</Empty> : this.props.children
  }
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<Forgot />} />
          <Route path="/reset-password" element={<Reset />} />
          <Route element={<RequireAuth />}>
            {Object.entries(PAGES).map(([path, Page]) => <Route key={path} path={path} element={<Guard path={path}><Page /></Guard>} />)}
            <Route path="*" element={<Empty title="Halaman tidak ditemukan" action={<Button to="/">Ke dashboard</Button>} />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
