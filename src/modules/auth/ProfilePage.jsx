import { useState } from 'react'
import { Button, Facts, PageHeader, Panel } from '@/components/ui'
import { FormDialog } from '@/components/forms/FormDialog'
import { roleName } from '@/constants/labels'
import { useSession } from '@/stores/session'
import { unitName } from '@/utils/format'

const PROFILE = [{ name: 'name', label: 'Nama', required: true }, { name: 'phone', label: 'Telepon' }]
const PASSWORD = [
  { name: 'current_password', label: 'Kata sandi saat ini', type: 'password', required: true, span: 2, autoComplete: 'current-password' },
  { name: 'password', label: 'Kata sandi baru', type: 'password', required: true, hint: 'Minimal 10 karakter, huruf dan angka.', autoComplete: 'new-password' },
  { name: 'password_confirmation', label: 'Ulangi kata sandi baru', type: 'password', required: true, autoComplete: 'new-password' },
]

export default function ProfilePage() {
  const { user, setUser } = useSession()
  const [dialog, setDialog] = useState(null)
  return (
    <>
      <PageHeader title="Profil" />
      <Panel title="Data akun" className="max-w-3xl" actions={<><Button small onClick={() => setDialog('profile')}>Ubah profil</Button><Button small onClick={() => setDialog('password')}>Ganti kata sandi</Button></>}>
        <Facts items={[['Nama', user.name], ['Email', user.email], ['NIP/NIDN', user.employee_number], ['Telepon', user.phone], ['Peran', user.roles.map(roleName).join(', ')],
          ['Penugasan', user.assignments.length ? <ul>{user.assignments.map((a) => <li key={a.id}>{a.position?.name && `${a.position.name}, `}{unitName(a)}</li>)}</ul> : 'Tingkat institusi']]} />
      </Panel>
      {dialog && <FormDialog title={dialog === 'profile' ? 'Ubah profil' : 'Ganti kata sandi'} fields={dialog === 'profile' ? PROFILE : PASSWORD} values={dialog === 'profile' ? user : {}} method="put" url="/auth/profile"
        transform={(v) => (dialog === 'profile' ? v : { ...v, name: user.name, phone: user.phone })} onSaved={(r) => setUser(r.data)} onClose={() => setDialog(null)} />}
    </>
  )
}
