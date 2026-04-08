import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const initialForm = {
  fullName: '',
  email: '',
  password: '',
}

function AuthPage({ theme, themeLabel, onToggleTheme }) {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      if (mode === 'login') {
        await signIn({
          email: form.email,
          password: form.password,
        })
      } else {
        await signUp({
          email: form.email,
          password: form.password,
          fullName: form.fullName,
        })
        setSuccess(
          'Account created. If email confirmation is enabled in Supabase, confirm your email before logging in.',
        )
      }
    } catch (nextError) {
      setError(nextError.message || 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="hero-panel">
        <div className="hero-head">
          <div className="brand">
            <span className="brand-badge">E</span>
            <span>EquiSplit</span>
          </div>
          <button className="theme-toggle" onClick={onToggleTheme} type="button">
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        <div className="hero-copy">
          <p className="eyebrow">Multi-user bill splitting</p>
          <h1>Shared expenses without the spreadsheet chaos.</h1>
          <p className="muted">
            Create groups, split bills equally or unequally, simplify debts, and
            keep every member synced instantly with Supabase Realtime.
          </p>
        </div>

        <div className="hero-grid">
          <div className="glass-stat">
            <strong>Real-time</strong>
            <span>Expenses and settlements update live for every member.</span>
          </div>
          <div className="glass-stat">
            <strong>Optimized</strong>
            <span>Debt simplification minimizes the number of final payments.</span>
          </div>
          <div className="glass-stat">
            <strong>Production-ready</strong>
            <span>Supabase auth, RLS, modular React hooks, and clean UX.</span>
          </div>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-head">
          <div>
            <p className="eyebrow">Welcome</p>
            <h2>{mode === 'login' ? 'Log in to your workspace' : 'Create your account'}</h2>
            <p className="muted">{themeLabel}</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication modes">
          <button
            className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}
            type="button"
          >
            Login
          </button>
          <button
            className={mode === 'register' ? 'active' : ''}
            onClick={() => setMode('register')}
            type="button"
          >
            Sign up
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {mode === 'register' ? (
            <div className="field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                onChange={(event) =>
                  setForm((currentForm) => ({
                    ...currentForm,
                    fullName: event.target.value,
                  }))
                }
                placeholder="Aarav Mehta"
                required
                value={form.fullName}
              />
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              onChange={(event) =>
                setForm((currentForm) => ({
                  ...currentForm,
                  email: event.target.value,
                }))
              }
              placeholder="you@example.com"
              required
              type="email"
              value={form.email}
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              minLength={6}
              onChange={(event) =>
                setForm((currentForm) => ({
                  ...currentForm,
                  password: event.target.value,
                }))
              }
              placeholder="At least 6 characters"
              required
              type="password"
              value={form.password}
            />
          </div>

          {error ? <div className="error-banner">{error}</div> : null}
          {success ? <div className="success-banner">{success}</div> : null}

          <div className="submit-row">
            <button className="primary-button" disabled={submitting} type="submit">
              {submitting
                ? 'Working...'
                : mode === 'login'
                  ? 'Login'
                  : 'Create account'}
            </button>
            <button className="ghost-button" onClick={onToggleTheme} type="button">
              {themeLabel}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}

export default AuthPage
