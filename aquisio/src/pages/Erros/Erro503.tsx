import { Link } from 'react-router-dom'
import ErrorPageTemplate from './ErrorPageTemplate'
const MaintenanceIcon = (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
)

export default function Erro503() {
  const handleRecarregar = () => {
    window.location.reload()
  }

  return (
    <ErrorPageTemplate
      code="503"
      badge="Erro 503 · Sistema em Manutenção"
      title="Sistema em Manutenção"
      description="O sistema AQUISIO está passando por melhorias técnicas ou está temporariamente fora de operação para atualização programada. Voltaremos em instantes."
      icon={MaintenanceIcon}
      iconVariant="warning"
      actions={
        <>
          <button
            type="button"
            className="error-page-btn error-page-btn--primary"
            onClick={handleRecarregar}
          >
            Verificar disponibilidade
          </button>
          <Link to="/inicio" className="error-page-btn error-page-btn--secondary">
            Ir para Página Inicial
          </Link>
        </>
      }
    />
  )
}
