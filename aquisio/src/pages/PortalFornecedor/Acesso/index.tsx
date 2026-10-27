import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import TopHeader from '../../../components/TopHeader'
import Alerta from '../../../assets/iconeAlerta.svg'
import IconeSenha from '../../../assets/iconeSenha.svg'
import Usuario from '../../../assets/iconeUser.svg'
import { API_URL } from '../../../services/api'
import './style.css'

type FieldErrors = {
  documento?: string
  razaoSocial?: string
  token?: string
}

export default function AcessoFornecedor() {
  const { token: tokenFromUrl = '' } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [documento, setDocumento] = useState('')
  const [razaoSocial, setRazaoSocial] = useState('')
  const [token, setToken] = useState(tokenFromUrl)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingFornecedor, setLoadingFornecedor] = useState(Boolean(tokenFromUrl))
  const [tipoDocumento, setTipoDocumento] = useState<'cpf' | 'cnpj'>('cnpj')

  useEffect(() => {
    if (!tokenFromUrl) {
      setLoadingFornecedor(false)
      return
    }

    setLoadingFornecedor(true)
    fetch(`${API_URL}/portal/cotacao/${encodeURIComponent(tokenFromUrl)}`, { headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(data.message || 'Não foi possível localizar o convite.')
        }

        const fornecedor = data.data
        if (fornecedor) {
          setTipoDocumento(fornecedor.fornecedor_tipo_documento === 'cpf' ? 'cpf' : 'cnpj')
          setDocumento(fornecedor.fornecedor_documento || '')
          setRazaoSocial(fornecedor.fornecedor || '')
        }
      })
      .catch((error: unknown) => {
        setErrorMessage(error instanceof Error ? error.message : 'Não foi possível localizar o convite.')
      })
      .finally(() => setLoadingFornecedor(false))
  }, [tokenFromUrl])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {}

    if (!documento.trim()) errors.documento = 'Informe o CNPJ ou CPF do fornecedor.'
    if (!razaoSocial.trim()) errors.razaoSocial = 'Informe a razão social do fornecedor.'
    if (!token.trim()) errors.token = 'Informe o token recebido no convite.'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setErrorMessage(null)
      return
    }

    try {
      setLoading(true)
      setErrorMessage(null)
      const response = await fetch(`${API_URL}/portal/cotacao/${encodeURIComponent(token)}/acesso`, {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ documento, razao_social: razaoSocial, token }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || 'Não foi possível validar o acesso.')
      }

      navigate(`/portal/cotacao/${encodeURIComponent(token)}/preencher`, { replace: true })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível validar o acesso. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page fornecedor-acesso-page">
      <TopHeader variant="auth" systemName="Fornecedor" />
      <main className="login-body">
        <div className="login-card">
          <div className="login-heading">
            <div className="login-brand" aria-label="AQUISIO">
              <span className="login-brand__wordmark">AQUISIO</span>
            </div>
            <div className="login-title-row">
              <h1>Login</h1>
              <span>Acesso de Fornecedores</span>
            </div>
          </div>

          {errorMessage && (
            <div className="form-alert" role="alert">
              <img className="form-alert__icon" src={Alerta} alt="" aria-hidden="true" />
              <div className="form-alert__content">
                <strong className="form-alert__title">Acesso não validado</strong>
                <p className="form-alert__message">{errorMessage}</p>
              </div>
            </div>
          )}

          <form className="login-form" noValidate onSubmit={handleSubmit}>
            <div className="fornecedor-identificacao">
              <div className="form-field">
                <label htmlFor="fornecedor-documento">{tipoDocumento === 'cpf' ? 'CPF' : 'CNPJ'}</label>
                <div className={`input-container fornecedor-field-readonly${fieldErrors.documento ? ' input-error' : ''}`}>
                  <img className="field-icon" src={Usuario} alt="" aria-hidden="true" />
                  <input
                    id="fornecedor-documento"
                    name="documento"
                    inputMode="numeric"
                    placeholder={tipoDocumento === 'cpf' ? 'CPF do fornecedor' : 'CNPJ do fornecedor'}
                    value={documento}
                    readOnly
                    aria-readonly="true"
                    required
                  />
                </div>
                {fieldErrors.documento && <span className="field-error">{fieldErrors.documento}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="fornecedor-razao-social">Razão social</label>
                <div className={`input-container fornecedor-field-readonly${fieldErrors.razaoSocial ? ' input-error' : ''}`}>
                  <input
                    id="fornecedor-razao-social"
                    name="razao_social"
                    placeholder="Razão social do fornecedor"
                    value={razaoSocial}
                    readOnly
                    aria-readonly="true"
                    required
                  />
                </div>
                {fieldErrors.razaoSocial && <span className="field-error">{fieldErrors.razaoSocial}</span>}
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="fornecedor-token">Token do convite</label>
              <div className={`input-container${fieldErrors.token ? ' input-error' : ''}`}>
                <img className="field-icon" src={IconeSenha} alt="" aria-hidden="true" />
                <input
                  id="fornecedor-token"
                  name="token"
                  placeholder="Digite ou cole o token recebido no e-mail da cotação"
                  value={token}
                  disabled={loading || loadingFornecedor}
                  onChange={(event) => setToken(event.target.value)}
                  required
                />
              </div>
              {fieldErrors.token && <span className="field-error">{fieldErrors.token}</span>}
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Validando...' : 'Acessar cotação'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
