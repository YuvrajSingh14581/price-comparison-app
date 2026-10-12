import { useState, type FormEvent } from 'react'
import { useAuth, type AuthMode } from '../state/AuthContext'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignIn() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<AuthMode>('login')
  const [touched, setTouched] = useState(false)
  const [passwordTouched, setPasswordTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isValid = EMAIL_RE.test(email.trim())
  const showError = touched && !isValid && email.length > 0
  const showRequired = touched && email.length === 0

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    setPasswordTouched(true)
    if (!isValid || !password) return

    setError(null)
    setIsSubmitting(true)
    try {
      await signIn(email.trim(), password, mode)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to authenticate. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="signin-page">
      <div className="signin-orb" />
      <form className="signin-card" onSubmit={handleSubmit} noValidate>
        <h1 className="signin-title">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="signin-subtitle">Sign in to compare prices and save your finds.</p>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          className={`signin-input ${showError || showRequired ? 'has-error' : ''}`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched(true)}
          aria-invalid={showError || showRequired}
          aria-describedby="signin-error"
        />
        {showRequired && (
          <p className="signin-error" id="signin-error">
            Enter your email to continue.
          </p>
        )}
        {showError && (
          <p className="signin-error" id="signin-error">
            That doesn't look like a valid email address.
          </p>
        )}
        <input
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          placeholder="Password"
          className="signin-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setPasswordTouched(true)}
          aria-invalid={passwordTouched && password.length === 0}
          required
          aria-label="Password"
        />
        {passwordTouched && password.length === 0 && (
          <p className="signin-error" role="alert">Enter your password.</p>
        )}
        {error && <p className="signin-error" role="alert">{error}</p>}
        <button type="submit" className="signin-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <button
          type="button"
          className="signin-switch"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login')
            setError(null)
          }}
        >
          {mode === 'login' ? 'New here? Create an account' : 'Already registered? Sign in'}
        </button>
      </form>
    </div>
  )
}
