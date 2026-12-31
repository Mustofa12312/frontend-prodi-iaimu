import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { Button, Notice } from '@/components/ui'
import { api, errorMessage, refreshCsrf } from '@/services/api'
import { useSession } from '@/stores/session'

const FLOW = ['Perencanaan', 'Pelaksanaan', 'Monitoring', 'Evaluasi', 'Tindak lanjut', 'Pelaporan', 'Keputusan']

function AuthShell({ title, description, children }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="apple-sidebar-glass hidden flex-col justify-between p-12 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-primary-tint text-primary-text">
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
              <path d="M9.5 21v-6a2.5 2.5 0 0 1 5 0v6" />
            </svg>
          </div>
          <div>
            <p className="text-base leading-tight font-semibold tracking-tight text-ink">IUMS</p>
            <p className="text-xs font-medium text-muted">IAIMU Pamekasan</p>
          </div>
        </div>
        <div>
          <p className="max-w-md text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-balance text-ink">
            Satu pusat data untuk kinerja seluruh fakultas dan program studi.
          </p>
          <ol className="mt-10">
            {FLOW.map((s, i) => (
              <li key={s} className="relative flex items-center gap-4 pb-4 text-[14px] font-medium text-muted last:pb-0">
                {i < FLOW.length - 1 && <span className="absolute top-4 left-[5px] h-full w-px bg-line" aria-hidden />}
                <span className="relative size-[11px] rounded-full bg-apple-blue ring-4 ring-primary-tint" aria-hidden />
                {s}
              </li>
            ))}
          </ol>
        </div>
        <p className="text-[13px] font-medium text-muted">Institut Agama Islam Miftahul Ulum Pamekasan</p>
      </aside>
      <main className="grid place-items-center bg-white px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <img src="/icon.svg" alt="" className="size-10 rounded-[10px]" />
            <div>
              <p className="text-base leading-tight font-semibold text-ink">IUMS</p>
              <p className="text-xs text-muted">IAIMU Pamekasan</p>
            </div>
          </div>
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-ink">{title}</h1>
          <p className="mt-1.5 mb-6 text-sm text-muted">{description}</p>
          {children}
        </div>
      </main>
    </div>
  )
}

function Input({ label, error, id, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-medium text-ink">{label}</label>
      <input id={id} className="input py-2.5" aria-invalid={Boolean(error)} {...props} />
      {error && <p className="mt-1 text-xs font-medium text-error">{error.message}</p>}
    </div>
  )
}

const email = z.email('Masukkan email yang valid.')
const newPassword = z.object({
  password: z.string().min(10, 'Minimal 10 karakter.').regex(/[a-zA-Z]/, 'Harus memuat huruf.').regex(/\d/, 'Harus memuat angka.'),
  password_confirmation: z.string(),
}).refine((v) => v.password === v.password_confirmation, { path: ['password_confirmation'], message: 'Konfirmasi tidak cocok.' })

export function LoginPage() {
  const { user, setUser } = useSession()
  const location = useLocation()
  const [failure, setFailure] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(z.object({ email, password: z.string().min(1, 'Kata sandi wajib diisi.'), remember: z.boolean() })),
    defaultValues: { email: '', password: '', remember: false },
  })
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />
  const submit = async (values) => {
    setFailure(null)
    try {
      await refreshCsrf()
      const { data } = await api.post('/auth/login', values)
      setUser(data.data)
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }
  return (
    <AuthShell title="Masuk ke IUMS" description="Institut Agama Islam Miftahul Ulum Pamekasan">
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        {failure && <Notice tone="error">{failure}</Notice>}
        <Input id="email" label="Email" type="email" autoComplete="username" error={errors.email} {...register('email')} />
        <Input id="password" label="Kata sandi" type="password" autoComplete="current-password" error={errors.password} {...register('password')} />
        <div className="flex items-center justify-between text-[13px]">
          <label className="flex items-center gap-2 text-ink">
            <input type="checkbox" className="size-4 accent-apple-blue" {...register('remember')} />
            Ingat saya
          </label>
          <Link className="link" to="/forgot-password">Lupa kata sandi?</Link>
        </div>
        <Button type="submit" variant="primary" busy={isSubmitting} className="w-full">Masuk</Button>
      </form>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const [result, setResult] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(z.object({ email })), defaultValues: { email: '' } })
  const submit = async (values) => {
    try {
      await refreshCsrf()
      setResult({ message: (await api.post('/auth/forgot-password', values)).data.message })
    } catch (error) {
      setResult({ error: errorMessage(error) })
    }
  }
  return (
    <AuthShell title="Atur ulang kata sandi" description="Kami akan mengirim tautan pengaturan ulang ke email Anda.">
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        {result && <Notice tone={result.error ? 'error' : 'info'}>{result.error ?? result.message}</Notice>}
        <Input id="email" label="Email" type="email" autoComplete="username" error={errors.email} {...register('email')} />
        <Button type="submit" variant="primary" busy={isSubmitting} className="w-full">Kirim tautan</Button>
        <Link className="link block text-center text-[13px]" to="/login">Kembali ke halaman masuk</Link>
      </form>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [failure, setFailure] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(newPassword),
    defaultValues: { password: '', password_confirmation: '' },
  })
  const submit = async (values) => {
    try {
      await refreshCsrf()
      await api.post('/auth/reset-password', { ...values, token: params.get('token'), email: params.get('email') })
      navigate('/login', { replace: true })
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }
  return (
    <AuthShell title="Buat kata sandi baru" description="Minimal 10 karakter, memuat huruf dan angka.">
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        {failure && <Notice tone="error">{failure}</Notice>}
        <Input id="password" label="Kata sandi baru" type="password" autoComplete="new-password" error={errors.password} {...register('password')} />
        <Input id="password2" label="Ulangi kata sandi" type="password" autoComplete="new-password" error={errors.password_confirmation} {...register('password_confirmation')} />
        <Button type="submit" variant="primary" busy={isSubmitting} className="w-full">Simpan kata sandi</Button>
      </form>
    </AuthShell>
  )
}