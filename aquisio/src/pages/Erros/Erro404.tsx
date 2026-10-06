import { Link, useLocation, useNavigate } from 'react-router-dom'
import './style.css'

export default function Erro404() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="error-page-wrapper" role="main" aria-labelledby="error-404-title">
      <div className="error-page-card">
        <div className="error-page-icon-box error-page-icon-box--404" aria-hidden="true">
          <svg
            className="error-page-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="8" y1="11" x2="14" y2="11" />
          </svg>
        </div>

        <span className="error-page-badge error-page-badge--404">Erro 404 • Não Encontrado</span>

        <h1 id="error-404-title" className="error-page-title">
          Página Não Encontrada
        </h1>

        <p className="error-page-description">
          O endereço que você tentou acessar não existe, foi removido ou está temporariamente indisponível. Verifique se a URL foi digitada corretamente.
        </p>

        <div className="error-page-context" role="note" aria-label="Caminho não encontrado">
          <strong>Caminho pesquisado:</strong> {location.pathname}
        </div>

        <div className="error-page-actions">
          <button
            type="button"
            className="error-page-btn error-page-btn--primary"
            onClick={() => navigate(-1)}
          >
            Voltar à página anterior
          </button>
          <Link to="/inicio" className="error-page-btn error-page-btn--secondary">
            Ir para Página Inicial
          </Link>
        </div>
      </div>
    </div>
  )
}
