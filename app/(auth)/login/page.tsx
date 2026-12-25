'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Fingerprint, LockKeyhole, ShieldCheck } from 'lucide-react'
import { loginWithId } from '@/app/actions/auth'

export default function LoginPage() {
  const router = useRouter()
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const result = await loginWithId(loginId, password)
      if (result.error) {
        setError(result.error)
        setLoading(false)
        return
      }
      router.replace('/dashboard')
      router.refresh()
    } catch {
      setError('Unable to log in right now. Please try again.')
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-5 py-10 text-slate-950">
      <section className="w-full max-w-md border border-slate-200 bg-white px-6 py-8 shadow-xl shadow-slate-900/[0.06] sm:px-9 sm:py-10">
        <Link href="/" aria-label="Skill Gap Analyzer home" className="mb-8 inline-flex items-center gap-2.5">
          <span className="grid size-10 place-items-center bg-teal-800 text-white"><ShieldCheck size={20} /></span>
          <span className="text-sm font-semibold tracking-tight">Skill Gap Analyzer</span>
        </Link>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-800">Welcome back</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Log in</h1>
        <p className="mt-2 text-sm text-slate-600">Enter your ID and password to continue.</p>

        <form className="mt-7 space-y-5" onSubmit={handleLogin}>
          <label className="block text-sm font-semibold text-slate-800" htmlFor="loginId">ID
            <span className="relative mt-2 block">
              <Fingerprint size={19} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="loginId" name="loginId" type="text" autoComplete="username" required value={loginId} onChange={(event) => setLoginId(event.target.value)} placeholder="Your ID" className="min-h-14 w-full border border-slate-300 bg-white pl-12 pr-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15" />
            </span>
          </label>
          <label className="block text-sm font-semibold text-slate-800" htmlFor="password">Password
            <span className="relative mt-2 block">
              <LockKeyhole size={19} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" className="min-h-14 w-full border border-slate-300 bg-white pl-12 pr-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15" />
            </span>
          </label>
          {error && <p className="text-sm leading-5 text-red-700" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="flex min-h-14 w-full items-center justify-center gap-2 bg-teal-800 px-5 text-base font-semibold text-white transition hover:bg-teal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">
            {loading ? 'Logging in...' : <>Log in<ArrowRight size={18} /></>}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-600">Need an account? <Link href="/signup" className="font-semibold text-teal-800 hover:text-teal-950">Create ID</Link></p>
      </section>
    </main>
  )
}