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
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-navy-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="" className="size-9 rounded-md ring-1 ring-white/20" />
          <div>
            <p className="text-lg leading-tight font-bold">IUMS</p>
            <p className="text-xs text-white/70">IAIMU Pamekasan</p>
          </div>
        </div>
        <div>
          <p className="max-w-md text-3xl leading-tight font-bold tracking-tight text-balance">Satu pusat data untuk kinerja seluruh fakultas dan program studi.</p>
          <ol className="mt-10">{FLOW.map((s, i) => <li key={s} className="relative flex items-center gap-4 pb-4 text-white/80 last:pb-0">{i < FLOW.length - 1 && <span className="absolute top-4 left-[5px] h-full w-px bg-white/25" aria-hidden />}<span className="relative size-[11px] rounded-full bg-[#35c79b]" aria-hidden />{s}</li>)}</ol>
        </div>
        <p className="text-white/60">Institut Agama Islam Miftahul Ulum Pamekasan</p>
      </aside>
      <main className="grid place-items-center bg-white px-5 py-10">
        <div className="w-full max-w-sm">
          <img src="/icon.svg" alt="" className="mb-6 size-10 rounded-md lg:hidden" />
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 mb-6 text-muted">{description}</p>
          {children}
        </div>
      </main>
    </div>
  )
}

function Input({ label, error, id, ...props }) {
  return <div><label htmlFor={id} className="mb-1 block font-semibold">{label}</label><input id={id} className="input py-2.5" aria-invalid={Boolean(error)} {...props} />{error && <p className="mt-1 text-xs font-medium text-red-700">{error.message}</p>}</div>
}

const email = z.email('Masukkan email yang valid.')
const newPassword = z.object({ password: z.string().min(10, 'Minimal 10 karakter.').regex(/[a-zA-Z]/, 'Harus memuat huruf.').regex(/\d/, 'Harus memuat angka.'), password_confirmation: z.string() })
  .refine((v) => v.password === v.password_confirmation, { path: ['password_confirmation'], message: 'Konfirmasi tidak cocok.' })

export function LoginPage() {
  const { user, setUser } = useSession()
  const location = useLocation()
  const [failure, setFailure] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(z.object({ email, password: z.string().min(1, 'Kata sandi wajib diisi.'), remember: z.boolean() })), defaultValues: { email: '', password: '', remember: false } })
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />
  const submit = async (values) => {
    setFailure(null)
    try {
      await refreshCsrf()
      const { data } = await api.post('/auth/login', values)
      setUser(data.data)
    } catch (error) { setFailure(errorMessage(error)) }
  }
  return (
    <AuthShell title="Masuk ke IUMS" description="Institut Agama Islam Miftahul Ulum Pamekasan">
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        {failure && <Notice tone="error">{failure}</Notice>}
        <Input id="email" label="Email" type="email" autoComplete="username" error={errors.email} {...register('email')} />
        <Input id="password" label="Kata sandi" type="password" autoComplete="current-password" error={errors.password} {...register('password')} />
        <div className="flex items-center justify-between"><label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-navy-800" {...register('remember')} />Ingat saya</label><Link className="link" to="/forgot-password">Lupa kata sandi?</Link></div>
        <Button type="submit" variant="primary" busy={isSubmitting} className="w-full">Masuk</Button>
      </form>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const [result, setResult] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(z.object({ email })), defaultValues: { email: '' } })
  const submit = async (values) => {
    try { await refreshCsrf(); setResult({ message: (await api.post('/auth/forgot-password', values)).data.message }) } catch (error) { setResult({ error: errorMessage(error) }) }
  }
  return (
    <AuthShell title="Atur ulang kata sandi" description="Kami akan mengirim tautan pengaturan ulang ke email Anda.">
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        {result && <Notice tone={result.error ? 'error' : 'info'}>{result.error ?? result.message}</Notice>}
        <Input id="email" label="Email" type="email" autoComplete="username" error={errors.email} {...register('email')} />
        <Button type="submit" variant="primary" busy={isSubmitting} className="w-full">Kirim tautan</Button>
        <Link className="link block text-center" to="/login">Kembali ke halaman masuk</Link>
      </form>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [failure, setFailure] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(newPassword), defaultValues: { password: '', password_confirmation: '' } })
  const submit = async (values) => {
    try { await refreshCsrf(); await api.post('/auth/reset-password', { ...values, token: params.get('token'), email: params.get('email') }); navigate('/login', { replace: true }) } catch (error) { setFailure(errorMessage(error)) }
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
