import { BadgeCheck, BookOpenCheck, Building2, CalendarDays, ClipboardCheck, ClipboardList, FileBarChart, FolderOpen, Gauge, Gavel, GitBranch, History, KeyRound, LayoutDashboard, ListChecks, ListTodo, MessagesSquare, Milestone, Send, Settings, Target, Users, Wallet } from 'lucide-react'

/** Satu sumber untuk sidebar, breadcrumb, dan penjagaan rute. */
export const NAVIGATION = [
  { items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.view' },
    { to: '/my-tasks', label: 'Tugas saya', icon: ListTodo, permission: 'programs.view' },
  ] },
  { label: 'Perencanaan', items: [
    { to: '/programs', label: 'Program kerja', icon: ClipboardList, permission: 'programs.view' },
    { to: '/strategic-planning', label: 'Rencana strategis', icon: Milestone, permission: 'strategic.view' },
    { to: '/budgets', label: 'Anggaran', icon: Wallet, permission: 'budgets.view' },
    { to: '/agenda', label: 'Agenda', icon: CalendarDays, permission: 'events.view' },
  ] },
  { label: 'Kinerja', items: [
    { to: '/indicators', label: 'Indikator (IKU/IKT)', icon: Target, permission: 'indicators.view' },
    { to: '/performance', label: 'Kinerja prodi', icon: Gauge, permission: 'evaluations.view' },
    { to: '/evaluations', label: 'Evaluasi', icon: BookOpenCheck, permission: 'evaluations.view' },
    { to: '/follow-ups', label: 'Tindak lanjut', icon: ListChecks, permission: 'follow_ups.view' },
  ] },
  { label: 'Mutu', items: [
    { to: '/accreditation', label: 'Akreditasi', icon: BadgeCheck, permission: 'accreditation.view' },
    { to: '/quality-audits', label: 'Audit mutu internal', icon: ClipboardCheck, permission: 'quality_audits.view' },
    { to: '/documents', label: 'Pusat dokumen', icon: FolderOpen, permission: 'documents.view' },
  ] },
  { label: 'Koordinasi', items: [
    { to: '/reports', label: 'Laporan', icon: FileBarChart, permission: 'reports.view' },
    { to: '/approvals', label: 'Persetujuan', icon: GitBranch, permission: 'approvals.view' },
    { to: '/instructions', label: 'Instruksi & disposisi', icon: Send, permission: 'instructions.view' },
    { to: '/decisions', label: 'Keputusan pimpinan', icon: Gavel, permission: 'decisions.view' },
    { to: '/communications', label: 'Diskusi', icon: MessagesSquare, permission: 'comments.create' },
  ] },
  { label: 'Administrasi', items: [
    { to: '/organization', label: 'Struktur organisasi', icon: Building2, permission: 'organization.view' },
    { to: '/users', label: 'Pengguna', icon: Users, permission: 'users.manage' },
    { to: '/roles', label: 'Hak akses', icon: KeyRound, permission: 'roles.manage' },
    { to: '/settings', label: 'Pengaturan', icon: Settings, permission: 'settings.manage' },
    { to: '/audit-logs', label: 'Riwayat aktivitas', icon: History, permission: 'audit.view' },
  ] },
]
export const FLAT = NAVIGATION.flatMap((g) => g.items)
