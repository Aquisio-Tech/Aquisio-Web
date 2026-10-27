import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import TopHeader from '../../../components/TopHeader'
import PortalDevBar from '../../../components/PortalDevBar'
import Alerta from '../../../assets/iconeAlerta.svg'
import IconeSenha from '../../../assets/iconeSenha.svg'
import Usuario from '../../../assets/iconeUser.svg'
import { API_URL } from '../../../services/api'
import { isTokenDemo } from '../Cotacao/demo'
import './style.css'

type FieldErrors = {
  documento?: string
  razaoSocial?: string
  token?: string
}

const MOCK_FORNECEDOR = {
  tipoDocumento: 'cnpj' as const,
  documento: '72.381.189/0001-10',
  razaoSocial: 'Dell Computadores do Brasil Ltda',
}

export default function AcessoFornecedor() {
  const { token: tokenFromUrl = '' } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [documento, setDocumento] = useState('')
  const [razaoSocial, setRazaoSocial] = useState('')
  const [token, setToken] = useState(tokenFromUrl || 'demo')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingFornecedor, setLoadingFornecedor] = useState(true)
  const [tipoDocumento, setTipoDocumento] = useState<'cpf' | 'cnpj'>('cnpj')

  useEffect(() => {
    // Modo teste / sem backend
    if (!tokenFromUrl || tokenFromUrl === 'SEU_TOKEN' || tokenFromUrl === 'demo' || tokenFromUrl === 'teste') {
      setTipoDocumento(MOCK_FORNECEDOR.tipoDocumento)
      setDocumento(MOCK_FORNECEDOR.documento)
      setRazaoSocial(MOCK_FORNECEDOR.razaoSocial)
      setLoadingFornecedor(false)
      return
    }

    fetch(`${API_URL}/portal/cotacao/${encodeURIComponent(tokenFromUrl)}`, { headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(data.message || 'Não foi possível localizar o convite.')
        }

        const fornecedor = data.data
        setTipoDocumento(fornecedor.fornecedor_tipo_documento === 'cpf' ? 'cpf' : 'cnpj')
        setDocumento(fornecedor.fornecedor_documento || '')
        setRazaoSocial(fornecedor.fornecedor || '')
      })
      .catch((error: unknown) => {
        // Token real: nunca preencher com dados de demonstração.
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

    if (token === 'invalido') {
      setErrorMessage('Token inválido ou não autorizado.')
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
        if (token === 'demo' || token === 'teste') {
          toast.success('Acesso validado com sucesso.')
          navigate(`/portal/cotacao/${token}/preencher`, { replace: true })
          return
        }
        throw new Error(data.message || 'Não foi possível validar o acesso.')
      }

      navigate(`/portal/cotacao/${token}/preencher`, { replace: true })
    } catch (error) {
      if (isTokenDemo(token)) {
        toast.success('Acesso validado (demonstração).')
        navigate(`/portal/cotacao/${token}/preencher`, { replace: true })
        return
      }
      // Antes, qualquer erro (inclusive token inválido) liberava o acesso com "sucesso".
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
      {(import.meta.env.DEV || isTokenDemo(token)) && <PortalDevBar />}
    </div>
  )
}
