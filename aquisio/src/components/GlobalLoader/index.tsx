import Logo from '../../assets/iconeLogo.svg'
import './style.css'

export type LoadingScreenProps = {
  /** Mensagem exibida abaixo do indicador. */
  message?: string
  /**
   * `fullscreen` (padrão) cobre a viewport inteira — uso no Suspense de rotas
   * e no carregamento inicial da aplicação.
   * `inline` ocupa o espaço do contêiner pai — uso dentro de um card ou painel.
   */
  variant?: 'fullscreen' | 'inline'
}

function LoadingScreen({ message = 'Carregando...', variant = 'fullscreen' }: LoadingScreenProps) {
  return (
    <div
      className={`loading-screen${variant === 'inline' ? ' loading-screen--inline' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="loading-screen__card">
        <div className="loading-screen__mark">
          <span className="loading-screen__ring" aria-hidden="true" />
          <img src={Logo} alt="" className="loading-screen__logo" aria-hidden="true" />
        </div>
        <span className="loading-screen__wordmark">AQUISIO</span>
        <div className="loading-screen__bar" aria-hidden="true">
          <span className="loading-screen__bar-fill" />
        </div>
        {message && <p className="loading-screen__message">{message}</p>}
      </div>
    </div>
  )
}

export default LoadingScreen
