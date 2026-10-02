import { Link } from 'react-router-dom'
import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import TopHeader from '../../../components/TopHeader'
import IconeScopi from '../../../assets/iconeScopi.svg'
import Email from '../../../assets/iconeEmail.svg'
import Alerta from '../../../assets/iconeAlerta.svg'
import { authService } from '../../../services/authService'
import '../style.css'

type RecoveryStatus = 'form' | 'sent'

function EsqueciSenha() {
  const [status, setStatus] = useState<RecoveryStatus>('form')
  const [secondsRemaining, setSecondsRemaining] = useState(60)
  const [emailError, setEmailError] = useState('')
  const [lastEmail, setLastEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [generalError, setGeneralError] = useState('')

  useEffect(() => {
    if (status !== 'sent' || secondsRemaining === 0) {
      return
    }

    const timer = window.setInterval(() => {
      setSecondsRemaining((current) => Math.max(current - 1, 0))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [status, secondsRemaining])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')?.toString().trim() ?? ''

    if (!email || !email.includes('@')) {
      setEmailError('Digite um e-mail corporativo válido.')
      return
    }

    setEmailError('')
    setGeneralError('')

    try {
      setLoading(true)
      await authService.solicitarRecuperacao(email)
      setLastEmail(email)
      setStatus('sent')
      setSecondsRemaining(60)
    } catch (err: any) {
      setGeneralError(err.message || 'Erro ao enviar e-mail de recuperação.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (!lastEmail || secondsRemaining > 0 || loading) {
      return
    }

    try {
      setLoading(true)
      await authService.solicitarRecuperacao(lastEmail)
      setSecondsRemaining(60)
    } catch (err: any) {
      setGeneralError(err.message || 'Erro ao reenviar e-mail.')
    } finally {
      setLoading(false)
    }
  }

  if (status === 'sent') {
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
                <h1>Verifique seu e-mail</h1>
                <span>Acesso Corporativo</span>
              </div>
            </div>

            <section className="status-content" aria-live="polite">
              <p className="status-message">
                Se o e-mail <strong>{lastEmail}</strong> estiver cadastrado, enviamos um link seguro para você redefinir sua senha. Verifique também sua caixa de spam.
              </p>
              <p className="countdown-message">
                Você poderá solicitar outro link em <strong>{secondsRemaining}s</strong>.
              </p>
              <button
                className={secondsRemaining === 0 ? 'primary-button' : 'secondary-button'}
                type="button"
                disabled={secondsRemaining > 0 || loading}
                onClick={handleResend}
              >
                {loading ? 'Enviando...' : 'Solicitar novo link'}
              </button>
              <Link className="back-link" to="/">
                Voltar para o login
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
              <img src={IconeScopi} alt="AQUISIO" className="login-brand__wordmark" />
            </div>

            <div className="login-title-row">
              <h1>Recuperar Senha</h1>
              <span>Acesso Corporativo</span>
            </div>
          </div>

          {generalError && (
            <div className="form-alert" role="alert">
              <img className="form-alert__icon" src={Alerta} alt="" aria-hidden="true" />
              <div className="form-alert__content">
                <strong className="form-alert__title">Atenção</strong>
                <p className="form-alert__message">{generalError}</p>
              </div>
            </div>
          )}

          <form className="login-form" noValidate onSubmit={handleSubmit}>
            <p className="recovery-description">
              Insira o seu e-mail corporativo cadastrado. Enviaremos um link de segurança com validade de 1 hora para a redefinição da sua senha.
            </p>

            <div className="form-field">
              <label htmlFor="email">E-mail corporativo</label>
              <div className={`input-container${emailError ? ' input-error' : ''}`}>
                <img className="field-icon" src={Email} alt="" aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="email@scopi.com"
                  disabled={loading}
                  required
                  aria-invalid={Boolean(emailError)}
                />
              </div>
              {emailError && <span className="field-error">{emailError}</span>}
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Enviando e-mail...' : 'Enviar link de recuperação'}
            </button>
            <Link className="back-link" to="/">Voltar para o login</Link>
          </form>
        </div>
      </main>
    </div>
  )
}

export default EsqueciSenha
