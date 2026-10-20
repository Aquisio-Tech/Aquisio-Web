import { Link, useLocation, useNavigate } from 'react-router-dom'
import { usePermissions } from '../../hooks/usePermissions'
import ErrorPageTemplate from './ErrorPageTemplate'
const LockIcon = (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    <circle cx="12" cy="16" r="1.5" fill="#dc2626" />
  </svg>
)

export default function Erro403() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, role } = usePermissions()
  const from = (location.state as { from?: string } | null)?.from

  return (
    <ErrorPageTemplate
      code="403"
      badge="Erro 403 · Acesso Não Autorizado"
      title="Acesso Não Autorizado"
      description="Você não possui privilégios de acesso para visualizar este módulo ou executar esta ação. Caso necessite de permissão, entre em contato com o administrador do sistema."
      icon={LockIcon}
      iconVariant="error"
      contextDetails={
        (from || role || user?.email) ? (
          <>
            {from && <div><strong>Rota solicitada:</strong> {from}</div>}
            {role && <div><strong>Perfil ativo:</strong> {role}</div>}
            {user?.email && <div><strong>Usuário:</strong> {user.email}</div>}
          </>
        ) : undefined
      }
      actions={
        <>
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
        </>
      }
    />
  )
}
