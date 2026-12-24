import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '../components/ui'
import { ApiError, apiGet, apiPost } from '../lib/api'

const OFFLINE = 'Could not reach the server. Please try again.'
const linkClass = 'font-semibold text-caramel hover:underline'
const labelClass = 'block text-xs font-semibold text-ink mb-1.5'
const errorClass = 'rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-600 dark:text-red-400'

function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-canvas px-4 py-12 font-sans text-ink">
      <Link to="/" className="mb-8 font-display text-3xl font-bold tracking-tight">
        <span className="text-caramel">Caramel</span> Kitchen
      </Link>
      <div className="w-full max-w-md space-y-4">
        <h1 className="text-center font-display text-2xl font-bold tracking-tight">{title}</h1>
        {children}
        <p className="pt-2 text-center text-sm">
          <Link to="/login" className={linkClass}>Back to sign in</Link>
        </p>
      </div>
    </main>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiPost('/auth/forgot-password', { email: email.trim() }, { auth: false })
      setSent(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : OFFLINE)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell title="Forgot your password?">
      {sent ? (
        <p role="status" className="text-center text-sm text-muted">
          If {email} is registered, a reset link is on its way. It expires in 1 hour.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-center text-sm text-muted">Enter your email and we will send you a reset link.</p>
          <div>
            <label htmlFor="email" className={labelClass}>Email address</label>
            <input id="email" type="email" autoComplete="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} className="field" />
          </div>
          {error && <p role="alert" className={errorClass}>{error}</p>}
          <Button type="submit" variant="dark" fullWidth disabled={submitting} className="text-sm">
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  // The reset email puts the token in the path; ?token= is also accepted.
  const params = useParams()
  const [search] = useSearchParams()
  const token = params.token ?? search.get('token')

  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [expired, setExpired] = useState(false)
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (password.length < 8 || password.length > 72 || !/[0-9]/.test(password)) {
      setError('Password must be 8-72 characters long and contain at least one number.')
      return
    }
    // The backend ignores the confirmation, so this is the only check.
    if (password !== confirmation) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await apiPost('/auth/reset-password', { token, password, password_confirmation: confirmation }, { auth: false })
      setDone(true)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'invalid_or_expired_token') setExpired(true)
      else setError(err instanceof ApiError ? err.message : OFFLINE)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell title="Reset your password">
      {done ? (
        <p role="status" className="text-center text-sm text-muted">
          Your password has been updated. You can now sign in with it.
        </p>
      ) : !token || expired ? (
        <p role="alert" className="text-center text-sm text-muted">
          This reset link is invalid or has expired.{' '}
          <Link to="/forgot-password" className={linkClass}>Request a new one</Link>.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="password" className={labelClass}>New password</label>
            <input id="password" type="password" autoComplete="new-password" required aria-describedby="password-hint"
              value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
            <p id="password-hint" className="mt-1.5 text-xs text-subtle">8-72 characters, at least one number.</p>
          </div>
          <div>
            <label htmlFor="confirmation" className={labelClass}>Confirm new password</label>
            <input id="confirmation" type="password" autoComplete="new-password" required
              value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className="field" />
          </div>
          {error && <p role="alert" className={errorClass}>{error}</p>}
          <Button type="submit" variant="dark" fullWidth disabled={submitting} className="text-sm">
            {submitting ? 'Updating…' : 'Update password'}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}

// The token is single use, so share one request across StrictMode's double effect and remounts.
const verifications = new Map<string, Promise<unknown>>()

function verifyOnce(token: string) {
  let request = verifications.get(token)
  if (!request) {
    request = apiGet(`/auth/verify-email/${encodeURIComponent(token)}`, undefined, { auth: false })
    request.catch(() => verifications.delete(token))
    verifications.set(token, request)
  }
  return request
}

export function VerifyEmailPage() {
  const { token = '' } = useParams()
  const [state, setState] = useState<'loading' | 'done' | 'invalid' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false
    verifyOnce(token).then(
      () => { if (!ignore) setState('done') },
      (err) => { if (!ignore) setState(err instanceof ApiError && err.status === 404 ? 'invalid' : 'failed') },
    )
    return () => { ignore = true }
  }, [token, attempt])

  return (
    <AuthShell title="Email verification">
      <p role="status" className="text-center text-sm text-muted">
        {state === 'loading' && 'Verifying your email…'}
        {state === 'done' && 'Your email is verified.'}
        {state === 'invalid' && 'This verification link is invalid or has already been used.'}
        {state === 'failed' && 'We could not verify your email right now.'}
      </p>
      {state === 'failed' && (
        <Button variant="dark" fullWidth className="text-sm"
          onClick={() => { setState('loading'); setAttempt((n) => n + 1) }}>
          Try again
        </Button>
      )}
    </AuthShell>
  )
}
