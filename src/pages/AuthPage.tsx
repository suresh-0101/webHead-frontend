import { useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { backendOrigin } from '../api/authApi'
import { useAuth } from '../auth/useAuth'

type AuthMode = 'login' | 'register'

interface AuthPageProps {
  mode: AuthMode
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data
    if (typeof data === 'object' && data !== null) {
      if ('detail' in data && typeof data.detail === 'string') return data.detail
      if ('message' in data && typeof data.message === 'string') return data.message
      if ('title' in data && typeof data.title === 'string') return data.title
    }
    if (!error.response) return 'Cannot reach the server. Check that the backend is running.'
  }
  return 'Something went wrong. Please try again.'
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.09-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.15a11 11 0 0 0 0 9.9l3.69-2.84Z" />
      <path fill="#EA4335" d="M12 4.36c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0A11 11 0 0 0 2.15 7.05l3.69 2.84C6.71 7.29 9.14 4.36 12 4.36Z" />
    </svg>
  )
}

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-10 place-items-center rounded-xl bg-[#214e43] text-white shadow-sm">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none">
          <path d="M5 5.5c2.6-.8 5-.3 7 1.1v12c-2-1.4-4.4-1.9-7-1.1v-12Zm14 0c-2.6-.8-5-.3-7 1.1v12c2-1.4 4.4-1.9 7-1.1v-12Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8 9h1.5M8 12h1.5m5 0H16m-1.5-3H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      <div>
        <p className="text-sm font-bold tracking-tight text-[#183d34]">Community Learning</p>
        <p className="text-[11px] font-medium uppercase tracking-[0.17em] text-[#7b8d84]">Learn together</p>
      </div>
    </div>
  )
}

function LearningPreview() {
  return (
    <div className="relative mx-auto mt-12 w-full max-w-[430px]">
      <div className="absolute -left-8 top-12 size-24 rounded-full bg-[#d6e5d7]/60 blur-2xl" />
      <div className="absolute -right-4 bottom-0 size-28 rounded-full bg-[#f3d9ac]/50 blur-2xl" />
      <div className="relative rounded-[26px] border border-white/80 bg-white/80 p-5 shadow-[0_26px_70px_-35px_rgba(27,65,54,0.35)] backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#82928a]">Your learning circle</p>
            <p className="mt-1 text-lg font-semibold text-[#203e35]">Frontend fundamentals</p>
          </div>
          <div className="flex -space-x-2">
            {['bg-[#c6d9c8]', 'bg-[#ead2aa]', 'bg-[#d6c9e8]'].map((color, index) => (
              <span key={color} className={`grid size-8 place-items-center rounded-full border-2 border-white text-[10px] font-bold text-[#3d594d] ${color}`}>
                {['A', 'M', 'J'][index]}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-[#f6f7f3] p-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#e6eee4] text-[#426951]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none">
                <path d="m9 6 9 6-9 6V6Z" fill="currentColor" />
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#31483d]">A practical guide to React</p>
              <p className="mt-0.5 text-xs text-[#88938c]">Shared by Maya | 12 min</p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#63816c]">+24</span>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-[#f6f7f3] p-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#f4ead7] text-[#977748]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none">
                <path d="M5 5.5h14v13H5zM8 9h8M8 12h6M8 15h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#31483d]">Understanding component state</p>
              <p className="mt-0.5 text-xs text-[#88938c]">Article | 8 min read</p>
            </div>
            <span className="grid size-7 place-items-center rounded-full bg-white text-[#67836d]">
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none">
                <path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3 border-t border-[#edf0eb] pt-4">
          <div className="grid size-9 place-items-center rounded-full bg-[#214e43] text-xs font-bold text-white">ML</div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-[#355246]">Small steps, shared progress</p>
            <p className="text-[11px] text-[#8a968e]">Keep learning with your community</p>
          </div>
          <span className="text-[#9ab09f]" aria-hidden="true">+</span>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  name,
  type = 'text',
  value,
  onChange,
  autoComplete,
  required = true,
  minLength,
  maxLength,
}: {
  label: string
  name: string
  type?: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  required?: boolean
  minLength?: number
  maxLength?: number
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-[#33483d]">{label}</span>
      <input
        className="h-12 w-full rounded-xl border border-[#dfe5de] bg-white px-3.5 text-[14px] text-[#263a31] outline-none transition placeholder:text-[#a7b0aa] focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/10"
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        placeholder={label}
      />
    </label>
  )
}

export function AuthPage({ mode }: AuthPageProps) {
  const { auth, login, register, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isRegister = mode === 'register'

  useEffect(() => {
    document.title = `${isRegister ? 'Create account' : 'Sign in'} | Community Learning`
    if (auth) {
      const state = location.state as { from?: string | { pathname?: string } } | null
      const redirectTo = typeof state?.from === 'string'
        ? state.from
        : state?.from?.pathname || '/'
      navigate(redirectTo, { replace: true })
    }
  }, [auth, isRegister, location.state, navigate])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (isRegister && password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (isRegister) {
        await register({ username: username.trim(), fullName: fullName.trim(), email: email.trim(), password })
      } else {
        await login({ email: email.trim(), password })
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setBusy(false)
    }
  }

  function startGoogleLogin() {
    const popup = window.open(
      `${backendOrigin}/oauth2/authorization/google`,
      'webhead-google-login',
      'popup,width=520,height=680',
    )
    if (!popup) setError('Allow pop-ups to continue with Google.')
  }

  if (auth) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f8f5] px-5 py-10">
        <section className="w-full max-w-md rounded-3xl border border-[#e6ebe4] bg-white p-8 text-center shadow-[0_24px_70px_-46px_rgba(28,66,54,0.45)]">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-[#e8f1e7] text-[#31644d]">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7" fill="none">
              <path d="m5 12 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[#203b32]">You're signed in</h1>
          <p className="mt-2 text-sm text-[#738178]">
            Welcome{auth.user.fullName ? `, ${auth.user.fullName}` : `, ${auth.user.username}`}. Your account is ready.
          </p>
          <button
            type="button"
            className="mt-7 h-11 rounded-xl border border-[#dfe5de] px-5 text-sm font-semibold text-[#425a4d] transition hover:bg-[#f7f8f5]"
            onClick={() => void logout().catch(() => setError('Signed out locally, but the server could not revoke the refresh token.'))}
          >
            Sign out
          </button>
          {error && <p role="alert" className="mt-4 text-sm text-[#a1453e]">{error}</p>}
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#f7f8f5] p-0 text-[#263a31] sm:p-5 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1240px] overflow-hidden rounded-none bg-white shadow-[0_30px_90px_-56px_rgba(29,63,51,0.38)] sm:rounded-[30px] lg:grid-cols-[1.02fr_0.98fr]">
        <aside className="relative hidden flex-col overflow-hidden bg-[#edf2e9] px-10 py-10 lg:flex xl:px-14 xl:py-12">
          <div className="absolute -left-24 top-44 size-72 rounded-full bg-white/70 blur-3xl" />
          <div className="absolute -right-20 bottom-10 size-64 rounded-full bg-[#dce8d9]/80 blur-3xl" />
          <div className="relative">
            <BrandMark />
            <div className="mt-20 max-w-lg">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#668070]">A community for curious minds</p>
              <h1 className="mt-5 text-[42px] font-semibold leading-[1.12] tracking-[-0.045em] text-[#203e34] xl:text-[50px]">
                Learn better,
                <br />
                <span className="font-serif font-medium italic text-[#64836d]">together.</span>
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-7 text-[#6b7d72]">
                Discover thoughtful resources, share what works, and make progress with people who are learning alongside you.
              </p>
            </div>
            <LearningPreview />
          </div>
          <div className="relative mt-auto flex items-center justify-between pt-8 text-xs text-[#819087]">
            <span>Knowledge grows when it's shared.</span>
            <span>01 - 03</span>
          </div>
        </aside>

        <section className="flex min-h-screen flex-col px-6 py-7 sm:px-12 lg:min-h-0 lg:px-14 lg:py-10 xl:px-20">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <div className="mx-auto flex w-full max-w-[390px] flex-1 flex-col justify-center py-10 lg:py-5">
            <div className="mb-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7d9183]">
                {isRegister ? 'Start your learning journey' : 'Your learning circle awaits'}
              </p>
              <h2 className="mt-3 text-[32px] font-semibold tracking-[-0.04em] text-[#203b32]">
                {isRegister ? 'Create your account' : 'Welcome back'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#78857d]">
                {isRegister
                  ? 'Join a community where good resources and shared knowledge help everyone grow.'
                  : 'Sign in to pick up where you left off and keep learning with your community.'}
              </p>
            </div>

            <button
              type="button"
              onClick={startGoogleLogin}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#dfe5de] bg-white text-sm font-semibold text-[#354a3e] transition hover:border-[#bac9bd] hover:bg-[#fafbf9] focus:outline-none focus:ring-4 focus:ring-[#527c63]/10"
            >
              <GoogleMark />
              Continue with Google
            </button>

            <div className="my-6 flex items-center gap-4">
              <span className="h-px flex-1 bg-[#e9ede8]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[#a1aaa3]">or continue with email</span>
              <span className="h-px flex-1 bg-[#e9ede8]" />
            </div>

            <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
              {isRegister && (
                <>
                  <Field label="Full name" name="fullName" value={fullName} onChange={setFullName} autoComplete="name" maxLength={255} />
                  <Field label="Username" name="username" value={username} onChange={setUsername} autoComplete="username" minLength={3} maxLength={50} />
                </>
              )}
              <Field label="Email address" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" />
              <div className="relative">
                <Field
                  label="Password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={setPassword}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  minLength={isRegister ? 8 : undefined}
                  maxLength={72}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-[34px] rounded-md px-1.5 py-1 text-xs font-semibold text-[#718278] hover:text-[#315a45] focus:outline-none focus:ring-2 focus:ring-[#527c63]/30"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {isRegister && (
                <Field
                  label="Confirm password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                />
              )}

              {error && (
                <p role="alert" className="rounded-xl border border-[#f1d4cf] bg-[#fff7f5] px-3.5 py-3 text-sm text-[#a1453e]">
                  {error}
                </p>
              )}

              {isRegister && (
                <p className="text-xs leading-5 text-[#89958d]">
                  Choose a password with at least 8 characters.
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="mt-1 flex h-12 w-full items-center justify-center rounded-xl bg-[#214e43] px-4 text-sm font-semibold text-white shadow-[0_8px_18px_-10px_rgba(33,78,67,0.8)] transition hover:bg-[#193e35] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-[#78857d]">
              {isRegister ? 'Already part of a community?' : 'New to the community?'}{' '}
              <Link
                to={isRegister ? '/login' : '/register'}
                className="font-semibold text-[#315e49] underline decoration-[#9db3a3] decoration-1 underline-offset-4 hover:text-[#1c4437]"
              >
                {isRegister ? 'Sign in' : 'Create an account'}
              </Link>
            </p>
          </div>
          <footer className="text-center text-[11px] text-[#a0aaa2]">
            A welcoming space to discover, organize, and share what you learn.
          </footer>
        </section>
      </div>
    </main>
  )
}
