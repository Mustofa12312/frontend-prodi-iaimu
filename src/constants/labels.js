/** Label dan nada warna status. Nada: green selesai, blue berjalan, gray belum mulai, red terlambat, amber perlu perhatian. */
export const STATUS = {
  draft: ['Draft', 'gray'], pending: ['Menunggu persetujuan', 'amber'], revision: ['Perlu revisi', 'amber'], approved: ['Disetujui', 'violet'],
  not_started: ['Belum dimulai', 'gray'], in_progress: ['Berjalan', 'blue'], completed: ['Selesai', 'green'], late: ['Terlambat', 'red'], cancelled: ['Dibatalkan', 'gray'],
  rejected: ['Ditolak', 'red'], change_pending: ['Perubahan diajukan', 'amber'], validated: ['Tervalidasi', 'green'],
  new: ['Baru', 'gray'], assigned: ['Ditugaskan', 'blue'], awaiting_verification: ['Menunggu verifikasi', 'amber'], returned: ['Dikembalikan', 'amber'],
  scheduled: ['Terjadwal', 'blue'], ongoing: ['Berlangsung', 'violet'], final: ['Final', 'green'],
  missing: ['Belum tersedia', 'gray'], in_process: ['Dalam proses', 'blue'], awaiting: ['Menunggu verifikasi', 'amber'], valid: ['Valid', 'green'], expired: ['Kedaluwarsa', 'red'],
  open: ['Terbuka', 'gray'], reported: ['Dilaporkan', 'amber'], closed: ['Ditutup', 'green'], sent: ['Terkirim', 'gray'], accepted: ['Diterima', 'blue'], verified: ['Diverifikasi', 'green'],
  active: ['Aktif', 'blue'], inactive: ['Nonaktif', 'gray'], todo: ['Belum mulai', 'gray'], done: ['Selesai', 'green'], waiting: ['Menunggu giliran', 'gray'], skipped: ['Dilewati', 'gray'],
  planning: ['Perencanaan', 'gray'], execution: ['Pelaksanaan', 'blue'], findings: ['Temuan', 'amber'], recommendation: ['Rekomendasi', 'amber'], follow_up: ['Tindak lanjut', 'amber'], verification: ['Verifikasi', 'violet'],
  invited: ['Diundang', 'gray'], declined: ['Berhalangan', 'red'], submitted: ['Diajukan', 'blue'],
}
export const PRIORITY = { low: ['Rendah', 'gray'], medium: ['Sedang', 'blue'], high: ['Tinggi', 'amber'], urgent: ['Mendesak', 'red'] }
export const FINDING = { major: ['Mayor', 'red'], minor: ['Minor', 'amber'], observation: ['Observasi', 'blue'], high: ['Tinggi', 'red'], medium: ['Sedang', 'amber'], low: ['Rendah', 'gray'] }
export const ROLE = { super_admin: 'Super Admin', rektor: 'Rektor', wakil_rektor: 'Wakil Rektor', dekan: 'Dekan', kaprodi: 'Kaprodi', operator: 'Operator / PIC', auditor: 'Auditor internal' }
export const roleName = (r) => ROLE[r] ?? r?.replaceAll('_', ' ')
export const INDICATOR_TYPE = { iku: 'IKU', ikt: 'IKT', strategic: 'Strategis', operational: 'Operasional', quality: 'Mutu' }
export const SUBJECT = { program: 'Program kerja', budget: 'Anggaran', report: 'Laporan', document: 'Dokumen', event: 'Kegiatan', target_change: 'Perubahan target', indicator_target: 'Target indikator', evaluation: 'Evaluasi', follow_up: 'Tindak lanjut',
  instruction: 'Instruksi', accreditation_document: 'Dokumen akreditasi', audit: 'Audit mutu', executive_decision: 'Keputusan', user: 'Pengguna', faculty: 'Fakultas', study_program: 'Program studi', program_task: 'Tugas', budget_realization: 'Realisasi anggaran',
  indicator_realization: 'Realisasi indikator', comment: 'Komentar', recommendation: 'Rekomendasi', performance_indicator: 'Indikator', academic_period: 'Periode akademik', user_unit_assignment: 'Penugasan unit', instruction_recipient: 'Penerima instruksi',
  system_setting: 'Pengaturan', workflow: 'Alur persetujuan', audit_finding: 'Temuan audit', audit_plan: 'Rencana audit', institution: 'Institusi', strategic_plan: 'Rencana strategis', strategic_goal: 'Tujuan strategis', disposition: 'Disposisi' }
export const ACTION = { created: 'menambahkan', updated: 'mengubah', deleted: 'mengarsipkan', status_changed: 'mengubah status', submitted: 'mengajukan', approved: 'menyetujui', rejected: 'menolak', revision: 'meminta revisi', login: 'masuk', logout: 'keluar', login_failed: 'gagal masuk',
  uploaded: 'mengunggah', downloaded: 'mengunduh', permission_changed: 'mengubah hak akses', cancelled: 'membatalkan', escalated: 'mengeskalasi', verified: 'memverifikasi', exported: 'mengekspor', password_changed: 'mengganti kata sandi', password_reset: 'mengatur ulang kata sandi' }
export const REPORT_TYPE = { study_program: 'Kinerja program studi', faculty: 'Kinerja fakultas', executive: 'Eksekutif institusi', field: 'Bidang', programs: 'Program kerja', indicators: 'Capaian indikator', budgets: 'Anggaran', events: 'Kegiatan', evaluations: 'Evaluasi', accreditation: 'Akreditasi', follow_ups: 'Tindak lanjut' }
export const SOURCE = { evaluation: 'Evaluasi', audit: 'Audit mutu', instruction: 'Instruksi', meeting: 'Rapat', accreditation: 'Akreditasi', policy: 'Kebijakan', decision: 'Keputusan' }

export const toOptions = (map) => Object.entries(map).map(([value, label]) => ({ value, label: Array.isArray(label) ? label[0] : label }))
export const pick = (keys) => keys.map((value) => ({ value, label: STATUS[value][0] }))
export const SEMESTERS = [{ value: 'odd', label: 'Ganjil' }, { value: 'even', label: 'Genap' }]
