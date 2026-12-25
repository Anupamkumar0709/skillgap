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
    <main className="app-canvas flex min-h-screen items-center justify-center px-5 py-10 text-slate-950">
      <section className="motion-rise w-full max-w-md rounded-3xl border border-white bg-white/95 px-6 py-8 shadow-xl shadow-indigo-950/10 sm:px-9 sm:py-10">
        <Link href="/" aria-label="Skill Gap Analyzer home" className="mb-8 inline-flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-600 text-white shadow-md shadow-indigo-900/20"><ShieldCheck size={20} /></span>
          <span className="text-sm font-semibold tracking-tight">Skill Gap Analyzer</span>
        </Link>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Welcome back</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Log in</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Pick up where you left off and continue building your skill profile.</p>

        <form className="mt-7 space-y-5" onSubmit={handleLogin}>
          <label className="block text-sm font-semibold text-slate-800" htmlFor="loginId">ID
            <span className="relative mt-2 block">
              <Fingerprint size={19} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="loginId" name="loginId" type="text" autoComplete="username" required value={loginId} onChange={(event) => setLoginId(event.target.value)} placeholder="Your ID" className="min-h-14 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-12 pr-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10" />
            </span>
          </label>
          <label className="block text-sm font-semibold text-slate-800" htmlFor="password">Password
            <span className="relative mt-2 block">
              <LockKeyhole size={19} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" className="min-h-14 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-12 pr-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10" />
            </span>
          </label>
          {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-5 text-rose-800" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-base font-semibold text-white shadow-lg shadow-indigo-700/20 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">
            {loading ? 'Logging in...' : <>Log in<ArrowRight size={18} /></>}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-600">Need an account? <Link href="/signup" className="font-semibold text-indigo-700 hover:text-indigo-950">Create ID</Link></p>
      </section>
    </main>
  )
}