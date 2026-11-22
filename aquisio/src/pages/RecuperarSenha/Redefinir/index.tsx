import { Link, useSearchParams } from 'react-router-dom'
import type { FormEvent } from 'react'
import { useState, useEffect } from 'react'
import TopHeader from '../../../components/TopHeader'
import Senha from '../../../assets/iconeSenha.svg'
import VisualizarSenha from '../../../assets/iconeVisualizar.svg'
import OcultarSenha from '../../../assets/iconeOcultar.svg'
import Alerta from '../../../assets/iconeAlerta.svg'
import { authService } from '../../../services/authService'
import '../style.css'

type ResetStatus = 'loading' | 'form' | 'success' | 'invalid'

const passwordRules = [
  { label: 'Pelo menos 12 caracteres', test: (value: string) => value.length >= 12 },
  { label: 'Uma letra maiúscula', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'Uma letra minúscula', test: (value: string) => /[a-z]/.test(value) },
  { label: 'Um número', test: (value: string) => /\d/.test(value) },
  { label: 'Um caractere especial', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
]

const RESET_TOKEN_STORAGE_KEY = 'aquisio_reset_token'

function RedefinirSenha() {
  const [searchParams] = useSearchParams()
  const [token] = useState(() => {
    const urlToken = searchParams.get('token')?.trim() || ''
    if (urlToken) {
      try {
        window.sessionStorage.setItem(RESET_TOKEN_STORAGE_KEY, urlToken)
      } catch {
        // Ignora caso sessionStorage esteja indisponível
      }
      return urlToken
    }
    try {
      return window.sessionStorage.getItem(RESET_TOKEN_STORAGE_KEY)?.trim() || ''
    } catch {
      return ''
    }
  })
  const [status, setStatus] = useState<ResetStatus>('loading')
  const [invalidMessage, setInvalidMessage] = useState('')
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  useEffect(() => {
    // Mantém o token em memória/sessionStorage antes de limpar a barra de endereço.
    if (token && window.location.search.includes('token=')) {
      window.history.replaceState(null, '', '/redefinir-senha')
    }
    if (!token) {
      setStatus('invalid')
      setInvalidMessage('Link inválido ou token de recuperação ausente.')
      return
    }

    let cancelled = false
    authService.validarToken(token)
      .then((res) => {
        if (cancelled) return
        if (res.valido) {
          setStatus('form')
        } else {
          try {
            window.sessionStorage.removeItem(RESET_TOKEN_STORAGE_KEY)
          } catch {
            // noop
          }
          setStatus('invalid')
          setInvalidMessage(res.motivo || 'Este link expirou ou foi substituído por uma solicitação mais recente.')
        }
      })
      .catch(() => {
        if (cancelled) return
        setStatus('invalid')
        setInvalidMessage('Não foi possível verificar a validade do link. Tente novamente.')
      })

    return () => {
      cancelled = true
    }
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasSubmitted(true)

    if (!passwordRules.every((rule) => rule.test(password)) || password !== confirmation) {
      return
    }

    try {
      setLoading(true)
      setApiError('')
      await authService.redefinirSenha(token, password, confirmation)
      try {
        window.sessionStorage.removeItem(RESET_TOKEN_STORAGE_KEY)
      } catch {
        // noop
      }
      setStatus('success')
    } catch (err: any) {
      setApiError(err.message || 'Erro ao redefinir sua senha.')
    } finally {
      setLoading(false)
    }
  }

  const passwordsMatch = confirmation.length === 0 || password === confirmation
  const passwordIsValid = passwordRules.every((rule) => rule.test(password))

  if (status === 'loading') {
    return (
      <div className="login-page">
        <TopHeader variant="auth" />
        <main className="login-body">
          <div className="login-card">
            <div className="login-heading">
              <div className="login-brand" aria-label="AQUISIO">
              <span className="login-brand__wordmark">AQUISIO</span>
            </div>
              <div className="login-title-row">
                <h1>Validando link...</h1>
                <span>Acesso Corporativo</span>
              </div>
            </div>
            <section className="status-content">
              <p className="status-message">Verificando a validade do token de segurança...</p>
            </section>
          </div>
        </main>
      </div>
    )
  }

  if (status === 'invalid') {
    return (
      <div className="login-page">
        <TopHeader variant="auth" />
        <main className="login-body">
          <div className="login-card">
            <div className="login-heading">
              <div className="login-brand" aria-label="AQUISIO">
              <span className="login-brand__wordmark">AQUISIO</span>
            </div>
              <div className="login-title-row">
                <h1>Link indisponível</h1>
                <span>Acesso Corporativo</span>
              </div>
            </div>

            <section className="status-content" aria-live="polite">
              <p className="status-message">
                {invalidMessage || 'Este link expirou ou foi substituído por uma solicitação mais recente.'}
              </p>
              <Link className="primary-link-button" to="/esqueci-senha">
                Solicitar novo link
              </Link>
              <Link className="back-link" to="/login">
                Voltar para o login
              </Link>
            </section>
          </div>
        </main>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="login-page">
        <TopHeader variant="auth" />
        <main className="login-body">
          <div className="login-card">
            <div className="login-heading">
              <div className="login-brand" aria-label="AQUISIO">
              <span className="login-brand__wordmark">AQUISIO</span>
            </div>
              <div className="login-title-row">
                <h1>Senha redefinida</h1>
                <span>Acesso Corporativo</span>
              </div>
            </div>

            <section className="status-content" aria-live="polite">
              <p className="status-message">
                Sua senha foi redefinida com sucesso. Agora você já pode acessar sua conta corporativa com a nova senha.
              </p>
              <Link className="primary-link-button" to="/login">
                Ir para o login
              </Link>
            </section>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="login-page">
      <TopHeader variant="auth" />
      <main className="login-body">
        <div className="login-card">
          <div className="login-heading">
            <div className="login-brand" aria-label="AQUISIO">
              <span className="login-brand__wordmark">AQUISIO</span>
            </div>
            <div className="login-title-row">
              <h1>Nova senha</h1>
              <span>Acesso Corporativo</span>
            </div>
          </div>

          {apiError && (
            <div className="form-alert" role="alert">
              <img className="form-alert__icon" src={Alerta} alt="" aria-hidden="true" />
              <div className="form-alert__content">
                <strong className="form-alert__title">Não foi possível redefinir</strong>
                <p className="form-alert__message">{apiError}</p>
              </div>
            </div>
          )}

          <form className="login-form" noValidate onSubmit={handleSubmit}>
            <p className="recovery-description">
              Crie uma nova senha segura para continuar acessando sua conta corporativa.
            </p>

            <div className="form-field">
              <label htmlFor="new-password">Nova senha</label>
              <div className={`input-container${hasSubmitted && !passwordIsValid ? ' input-error' : ''}`}>
                <img className="field-icon" src={Senha} alt="" aria-hidden="true" />
                <input
                  id="new-password"
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  disabled={loading}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={12}
                  aria-invalid={hasSubmitted && !passwordIsValid}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={showPassword ? 'Ocultar senhas' : 'Visualizar senhas'}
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
              <ul className="password-rules" aria-label="Requisitos da senha">
                {passwordRules.map((rule) => {
                  const valid = rule.test(password)
                  return (
                    <li className={valid ? 'rule-valid' : ''} key={rule.label}>
                      <span aria-hidden="true">{valid ? '✓' : '•'}</span>
                      {rule.label}
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="form-field">
              <label htmlFor="confirm-password">Confirmar nova senha</label>
              <div className={`input-container${hasSubmitted && !passwordsMatch ? ' input-error' : ''}`}>
                <img className="field-icon" src={Senha} alt="" aria-hidden="true" />
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmation}
                  disabled={loading}
                  onChange={(event) => setConfirmation(event.target.value)}
                  minLength={12}
                  aria-invalid={hasSubmitted && !passwordsMatch}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={showPassword ? 'Ocultar senhas' : 'Visualizar senhas'}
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
              {hasSubmitted && !passwordsMatch && <span className="field-error">As senhas precisam ser iguais.</span>}
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Salvando nova senha...' : 'Redefinir senha'}
            </button>
            <Link className="back-link" to="/login">
              Cancelar e voltar para o login
            </Link>
          </form>
        </div>
      </main>
    </div>
  )
}

export default RedefinirSenha
