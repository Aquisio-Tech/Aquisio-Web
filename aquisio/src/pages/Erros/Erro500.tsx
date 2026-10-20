import { Link } from 'react-router-dom'
import ErrorPageTemplate from './ErrorPageTemplate'
import IconeAlerta from '../../assets/iconeAlerta.svg'

const AlertIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)

export type Erro500Props = {
  mensagem?: string
  onReset?: () => void
}

export default function Erro500({ mensagem, onReset }: Erro500Props) {
  const handleRecarregar = () => {
    if (onReset) {
      onReset()
    } else {
      window.location.reload()
    }
  }

  return (
    <ErrorPageTemplate
      code="500"
      badge="Erro 500 · Falha Interna"
      title="Algo deu errado"
      description="Ocorreu uma falha inesperada durante o processamento da sua solicitação. A equipe técnica já foi notificada. Por favor, tente recarregar a página."
      icon={AlertIcon}
      iconVariant="error"
      contextDetails={
        mensagem ? (
          <div>
            <strong>Detalhe técnico:</strong> {mensagem}
          </div>
        ) : undefined
      }
      actions={
        <>
          <button
            type="button"
            className="error-page-btn error-page-btn--primary"
            onClick={handleRecarregar}
          >
            Tentar novamente
          </button>
          <Link to="/inicio" className="error-page-btn error-page-btn--secondary">
            Ir para Página Inicial
          </Link>
        </>
      }
    />
  )
}
