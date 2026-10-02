import { Link, useNavigate } from 'react-router-dom'
import type { FormEvent } from 'react'
import { useState } from 'react'
import TopHeader from '../../components/TopHeader'
import IconeScopi from '../../assets/iconeScopi.svg'
import Email from '../../assets/iconeEmail.svg'
import Senha from '../../assets/iconeSenha.svg'
import VisualizarSenha from '../../assets/iconeVisualizar.svg'
import OcultarSenha from '../../assets/iconeOcultar.svg'
import Alerta from '../../assets/iconeAlerta.svg'
import { authService, type LoginError } from '../../services/authService'
import './style.css'

function LoginUsuario() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null)
  const [isBlocked, setIsBlocked] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: { email?: string; password?: string } = {}
    const emailTrimmed = email.trim()

    if (!emailTrimmed) {
      errors.email = 'Informe seu e-mail corporativo.'
    } else if (!/^\S+@\S+(\.\S+)?$/.test(emailTrimmed)) {
      errors.email = 'Digite um e-mail corporativo válido.'
    }

    if (!password) {
      errors.password = 'Informe sua senha.'
    }

    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      setErrorMessage(null)
      return
    }

    try {
      setLoading(true)
      setErrorMessage(null)

      await authService.login(emailTrimmed, password)

      // Redireciona para o dashboard inicial autenticado
      navigate('/inicio')
    } catch (err: any) {
      const loginErr = err as LoginError
      setIsBlocked(Boolean(loginErr.bloqueado))

      if (typeof loginErr.tentativas_restantes === 'number') {
        setRemainingAttempts(loginErr.tentativas_restantes)
      }

      setErrorMessage(loginErr.message || 'Falha ao autenticar. Verifique suas credenciais.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <TopHeader variant="auth" />

      <main className="login-body">
        <div className="login-card">
          <div className="login-heading">
            <div className="login-brand" aria-label="AQUISIO">
              <img src={IconeScopi} alt="AQUISIO" className="login-brand__wordmark" />
            </div>
            <div className="login-title-row">
              <h1>Login</h1>
              <span>Acesso Corporativo</span>
            </div>
          </div>

          {errorMessage && (
            <div className="form-alert" role="alert">
              <img className="form-alert__icon" src={Alerta} alt="" aria-hidden="true" />
              <div className="form-alert__content">
                <strong className="form-alert__title">
                  {isBlocked ? 'Acesso Bloqueado' : 'Credenciais incorretas'}
                </strong>
                <p className="form-alert__message">
                  {errorMessage}
                  {!isBlocked && remainingAttempts !== null && remainingAttempts > 0 && (
                    <> Restam <strong>{remainingAttempts}</strong> tentativa{remainingAttempts === 1 ? '' : 's'}.</>
                  )}
                </p>
              </div>
            </div>
          )}

          <form className="login-form" noValidate onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="email">E-mail corporativo</label>
              <div className={`input-container${fieldErrors.email ? ' input-error' : ''}`}>
                <img className="field-icon" src={Email} alt="" aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="email@scopi.com"
                  value={email}
                  disabled={loading}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setErrorMessage(null)
                    setFieldErrors((current) => ({ ...current, email: undefined }))
                  }}
                  required
                />
              </div>
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-field">
              <div className="password-heading">
                <label htmlFor="password">Senha</label>
                <Link to="/esqueci-senha">Esqueci minha senha</Link>
              </div>
              <div className={`input-container${fieldErrors.password ? ' input-error' : ''}`}>
                <img className="field-icon" src={Senha} alt="" aria-hidden="true" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Senha"
                  value={password}
                  disabled={loading}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setErrorMessage(null)
                    setFieldErrors((current) => ({ ...current, password: undefined }))
                  }}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={showPassword ? 'Ocultar senha' : 'Visualizar senha'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  <img
                    className="field-icon"
                    src={showPassword ? OcultarSenha : VisualizarSenha}
                    alt=""
                    aria-hidden="true"
                  />
                </button>
              </div>
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

export default LoginUsuario
