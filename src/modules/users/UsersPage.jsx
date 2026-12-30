import { useMemo } from 'react'
import { PageHeader, StatusBadge } from '@/components/ui'
import { Cell } from '@/components/tables/DataTable'
import { CrudTable } from '@/components/tables/CrudTable'
import { useOptions } from '@/components/unitFields'
import { roleName } from '@/constants/labels'
import { useGet } from '@/hooks/useApi'
import { ago, unitName } from '@/utils/format'

export default function UsersPage() {
  const o = useOptions()
  const roles = useGet('/roles').data?.data
  const positions = useGet('/positions', { per_page: 100 }).data?.data
  const roleOptions = useMemo(() => roles?.map((r) => ({ value: r.name, label: roleName(r.name) })) ?? [], [roles])
  const fields = useMemo(() => (user) => [
    { name: 'name', label: 'Nama lengkap', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'employee_number', label: 'NIP/NIDN' }, { name: 'phone', label: 'Telepon' },
    { name: 'password', label: user.id ? 'Kata sandi baru' : 'Kata sandi awal', type: 'password', required: !user.id, autoComplete: 'new-password', hint: user.id ? 'Kosongkan bila tidak diubah.' : 'Minimal 10 karakter, huruf dan angka.' }, { name: 'is_active', label: 'Akun aktif', type: 'checkbox', default: true },
    { name: 'roles', label: 'Role', type: 'checks', required: true, options: roleOptions },
    { name: 'assignments', label: 'Penugasan unit', type: 'rows', fields: [{ name: 'organizational_position_id', label: 'Jabatan', type: 'select', options: positions?.map((p) => ({ value: p.id, label: p.name })) }, { name: 'faculty_id', label: 'Fakultas', type: 'select', options: o.faculties }, { name: 'study_program_id', label: 'Program studi', type: 'select', options: (v) => o.programsOf(v.faculty_id) }, { name: 'field_id', label: 'Bidang (Wakil Rektor)', type: 'select', options: o.fields }, { name: 'organizational_unit_id', label: 'Unit kerja', type: 'select', options: o.units }, { name: 'ends_at', label: 'Berakhir', type: 'date' }] },
  ], [o, roleOptions, positions])
  return (
    <>
      <PageHeader title="Pengguna" description="Role menentukan tindakan yang boleh dilakukan; penugasan menentukan unit yang dapat diakses." />
      <CrudTable url="/users" noun="pengguna" manage fields={fields} toValues={(u) => ({ ...u, roles: u.roles.map((r) => r.name) })} filters={[{ name: 'role', label: 'Semua role', options: roleOptions }, { name: 'is_active', label: 'Semua status', options: [{ value: '1', label: 'Aktif' }, { value: '0', label: 'Nonaktif' }] }]} columns={[
        { key: 'name', label: 'Pengguna', sort: 'name', render: (u) => <Cell title={u.name} sub={u.email} /> }, { key: 'roles', label: 'Role', render: (u) => u.roles.map((r) => roleName(r.name)).join(', ') }, { key: 'unit', label: 'Penugasan', render: (u) => u.assignments.map(unitName).join(', ') || 'Institusi' },
        { key: 'login', label: 'Terakhir masuk', sort: 'last_login_at', render: (u) => ago(u.last_login_at) || 'Belum pernah' }, { key: 'active', label: 'Status', render: (u) => <StatusBadge value={u.is_active ? 'active' : 'inactive'} /> },
      ]} />
    </>
  )
}
