import IconeInserir from '../../assets/iconeInserir.svg'
import IconeDownload from '../../assets/iconeDownload.svg'
import './style.css'

export type ActionBarProps = {
  primaryLabel?: string
  onPrimary?: () => void
  secondaryLabel?: string
  onSecondary?: () => void
  count?: number
}

function ActionBar({ primaryLabel, onPrimary, secondaryLabel, onSecondary, count }: ActionBarProps) {
  return (
    <div className="action-bar">
      <div className="action-bar__left">
        {primaryLabel && (
          <button type="button" className="action-bar__btn action-bar__btn--primary" onClick={onPrimary}>
            <img src={IconeInserir} alt="" aria-hidden className="action-bar__icon action-bar__icon--primary" />
            {primaryLabel}
          </button>
        )}
        {secondaryLabel && (
          <button type="button" className="action-bar__btn action-bar__btn--secondary" onClick={onSecondary}>
            <img src={IconeDownload} alt="" aria-hidden className="action-bar__icon action-bar__icon--secondary" />
            {secondaryLabel}
          </button>
        )}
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
