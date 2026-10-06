import './style.css'

export default function Erro503() {
  const handleRecarregar = () => {
    window.location.reload()
  }

  return (
    <div className="error-page-wrapper" role="alert" aria-labelledby="error-503-title">
      <div className="error-page-card">
        <div className="error-page-icon-box error-page-icon-box--503" aria-hidden="true">
          <svg
            className="error-page-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>

        <span className="error-page-badge error-page-badge--503">Erro 503 • Manutenção</span>

        <h1 id="error-503-title" className="error-page-title">
          Sistema em Manutenção
        </h1>

        <p className="error-page-description">
          O sistema AQUISIO está passando por melhorias técnicas ou está temporariamente fora de operação para atualização programada. Voltaremos em instantes.
        </p>

        <div className="error-page-actions">
          <button
            type="button"
            className="error-page-btn error-page-btn--primary"
            onClick={handleRecarregar}
          >
            Verificar disponibilidade
          </button>
        </div>
      </div>
    </div>
  )
}
