import { Link, useLocation, useNavigate } from 'react-router-dom'
import { usePermissions } from '../../hooks/usePermissions'
import './style.css'

export default function Erro403() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, role } = usePermissions()
  const from = (location.state as { from?: string } | null)?.from

  return (
    <div className="error-page-wrapper" role="main" aria-labelledby="error-403-title">
      <div className="error-page-card">
        <div className="error-page-icon-box error-page-icon-box--403" aria-hidden="true">
          <svg
            className="error-page-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            <circle cx="12" cy="16" r="1" />
          </svg>
        </div>

        <span className="error-page-badge error-page-badge--403">Erro 403 • Proibido</span>

        <h1 id="error-403-title" className="error-page-title">
          Acesso Não Autorizado
        </h1>

        <p className="error-page-description">
          Você não possui privilégios de acesso para visualizar este módulo ou executar esta ação. Caso necessite de permissão, entre em contato com o administrador do sistema.
        </p>

        {(from || role || user?.email) && (
          <div className="error-page-context" role="note" aria-label="Detalhes da tentativa de acesso">
            {from && <div><strong>Rota solicitada:</strong> {from}</div>}
            {role && <div><strong>Perfil ativo:</strong> {role}</div>}
            {user?.email && <div><strong>Usuário:</strong> {user.email}</div>}
          </div>
        )}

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
