import { useEffect, useMemo, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthPage from './components/AuthPage'
import Dashboard from './components/Dashboard'
import { isSupabaseConfigured } from './lib/supabase'

function ConfigNotice() {
  return (
    <div className="config-screen">
      <div className="config-card">
        <p className="eyebrow">Environment setup required</p>
        <h1>Connect EquiSplit to Supabase</h1>
        <p className="muted">
          Add <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> to your environment before
          starting the app.
        </p>
        <p className="helper-text">
          The repository includes <code>.env.example</code> and a SQL schema in{' '}
          <code>supabase/schema.sql</code>.
        </p>
      </div>
    </div>
  )
}

function AppShell() {
  const { session, loading } = useAuth()
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  const themeLabel = useMemo(
    () => (theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'),
    [theme],
  )

  if (!isSupabaseConfigured) {
    return <ConfigNotice />
  }

  if (loading) {
    return (
      <div className="screen-center">
        <div className="loading-panel">
          <div className="spinner" />
          <p>Restoring your workspace...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <AuthPage
        theme={theme}
        themeLabel={themeLabel}
        onToggleTheme={() =>
          setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
        }
      />
    )
  }

  return (
    <Dashboard
      theme={theme}
      themeLabel={themeLabel}
      onToggleTheme={() =>
        setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
      }
    />
  )
}

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}

export default App
