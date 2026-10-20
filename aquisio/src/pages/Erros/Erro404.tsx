import { Link, useLocation, useNavigate } from 'react-router-dom'
import ErrorPageTemplate from './ErrorPageTemplate'
const SearchNotFoundIcon = (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
)

export default function Erro404() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <ErrorPageTemplate
      code="404"
      badge="Erro 404 · Página Não Encontrada"
      title="Página Não Encontrada"
      description="O endereço que você tentou acessar não existe, foi removido ou está temporariamente indisponível. Verifique se a URL foi digitada corretamente."
      icon={SearchNotFoundIcon}
      iconVariant="info"
      contextDetails={
        <div>
          <strong>Caminho pesquisado:</strong> {location.pathname}
        </div>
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
