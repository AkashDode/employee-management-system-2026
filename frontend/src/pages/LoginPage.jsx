import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Users,
  UserRound,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

function LoginPage() {
  const navigate = useNavigate()
  const { login, isAuthenticated } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!username.trim() || !password) {
      setError('Please enter your username and password.')
      return
    }

    setLoading(true)

    try {
      await login(username.trim(), password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const status = err.response?.status

      if (status === 401) {
        setError('Invalid username or password.')
      } else if (status === 400) {
        setError('Please check your login details.')
      } else if (!err.response) {
        setError('Unable to connect to the server. Please try again.')
      } else {
        setError(
          err.response?.data?.message ||
          'Login failed. Please try again.',
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <div className="brand-logo">
          <div className="brand-icon">
            <Users size={25} />
          </div>
          <span>EMS<span className="brand-highlight">Portal</span></span>
        </div>

        <div className="brand-content">
          <span className="eyebrow">
            EMPLOYEE MANAGEMENT SYSTEM
          </span>

          <h1>
            Empower your people.
            <br />
            <span>Drive your organization.</span>
          </h1>

          <p>
            A smarter workspace for managing employees,
            simplifying HR operations, and building
            a stronger organization.
          </p>

          <div className="brand-features">
            <div className="brand-feature">
              <ShieldCheck size={19} />
              <span>Secure authentication</span>
            </div>

            <div className="brand-feature">
              <Users size={19} />
              <span>Centralized employee management</span>
            </div>
          </div>
        </div>

        <div className="brand-footer">
          © 2026 EMS Portal. All rights reserved.
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="login-container">
          <div className="mobile-brand">
            <div className="brand-icon">
              <Users size={23} />
            </div>
            <span>EMS<span className="brand-highlight">Portal</span></span>
          </div>

          <div className="login-heading">
            <div className="login-icon">
              <LockKeyhole size={23} />
            </div>

            <h2>Welcome back</h2>

            <p>
              Sign in with your credentials to access your account.
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="username">Username</label>

              <div className="input-wrapper">
                <UserRound size={18} />

                <input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value)
                    setError('')
                  }}
                  autoComplete="username"
                  maxLength={80}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>

              <div className="input-wrapper">
                <LockKeyhole size={18} />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                  autoComplete="current-password"
                  maxLength={128}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button
              className="login-button"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in'}

              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="login-security">
            <ShieldCheck size={17} />
            <span>Your connection is protected by secure authentication.</span>
          </div>

          <div className="login-bottom">
            Employee Management System
          </div>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
