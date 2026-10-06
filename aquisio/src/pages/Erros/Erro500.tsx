import { Link } from 'react-router-dom'
import './style.css'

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
    <div className="error-page-wrapper" role="alert" aria-labelledby="error-500-title">
      <div className="error-page-card">
        <div className="error-page-icon-box error-page-icon-box--500" aria-hidden="true">
          <svg
            className="error-page-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <span className="error-page-badge error-page-badge--500">Erro 500 • Falha Interna</span>

        <h1 id="error-500-title" className="error-page-title">
          Algo deu errado
        </h1>

        <p className="error-page-description">
          Ocorreu uma falha inesperada durante o processamento da sua solicitação. A equipe técnica já foi notificada. Por favor, tente recarregar a página.
        </p>

        {mensagem && (
          <div className="error-page-context" role="note" aria-label="Detalhes da falha">
            <strong>Detalhe técnico:</strong> {mensagem}
          </div>
        )}

        <div className="error-page-actions">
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
        </div>
      </div>
    </div>
  )
}
