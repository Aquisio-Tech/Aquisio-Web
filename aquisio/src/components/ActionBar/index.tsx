import IconeInserir from '../../assets/iconeInserir.svg'
import IconeDownload from '../../assets/iconeDownload.svg'
import IconeAtualizar from '../../assets/iconeAtualizar.svg'
import './style.css'

export type ActionBarProps = {
  primaryLabel?: string
  primaryIcon?: string | false
  onPrimary?: () => void
  secondaryLabel?: string
  onSecondary?: () => void
  onReload?: () => void
  count?: number
}

function ActionBar({ primaryLabel, primaryIcon, onPrimary, secondaryLabel, onSecondary, onReload, count }: ActionBarProps) {
  const resolvedPrimaryIcon = primaryIcon === false ? null : (primaryIcon || IconeInserir)
  const ocultarExportarVazio = count === 0 && Boolean(secondaryLabel?.toLowerCase().includes('exportar'))

  return (
    <div className="action-bar">
      <div className="action-bar__left">
        {primaryLabel && (
          <button type="button" className="action-bar__btn action-bar__btn--primary" onClick={onPrimary}>
            {resolvedPrimaryIcon && (
              <img src={resolvedPrimaryIcon} alt="" aria-hidden className="action-bar__icon action-bar__icon--primary" />
            )}
            {primaryLabel}
          </button>
        )}
        {secondaryLabel && !ocultarExportarVazio && (
          <button type="button" className="action-bar__btn action-bar__btn--secondary" onClick={onSecondary}>
            <img src={IconeDownload} alt="" aria-hidden className="action-bar__icon action-bar__icon--secondary" />
            {secondaryLabel}
          </button>
        )}
        <button type="button" className="action-bar__btn action-bar__btn--secondary" onClick={() => onReload ? onReload() : window.location.reload()} title="Recarregar dados">
          <img src={IconeAtualizar} alt="Recarregar" aria-hidden className="action-bar__icon action-bar__icon--secondary" />
          Recarregar
        </button>
      </div>
      {count !== undefined && (
        <span className="action-bar__count">
          {count} registro{count !== 1 ? 's' : ''} encontrado{count !== 1 ? 's' : ''}
        </span>
      )}
    </div>
  )
}

export default ActionBar
