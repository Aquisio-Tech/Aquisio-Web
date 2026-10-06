import './style.css'

export type PageAction = {
  label: string
  icon?: string
  badge?: string
  onClick?: () => void
}

export type PageHeaderProps = {
  tag?: string
  title: string
  description?: string
  primaryAction?: PageAction
  secondaryAction?: PageAction
}

function PageHeader({
  tag,
  title,
  description,
  primaryAction,
  secondaryAction,
}: PageHeaderProps) {
  return (
    <section className="page-header-card">
      <div className="page-header-card__info">
        {tag && (
          <div className="page-header-card__tag-row">
            <span className="page-header-card__tag">{tag}</span>
          </div>
        )}
        <h1 className="page-header-card__title">{title}</h1>
        {description && <p className="page-header-card__description">{description}</p>}
      </div>

      {(primaryAction || secondaryAction) && (
        <div className="page-header-card__actions">
          {secondaryAction && (
            <button
              type="button"
              className="page-header-btn page-header-btn--secondary"
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.icon && (
                <img src={secondaryAction.icon} alt="" aria-hidden className="page-header-btn__icon page-header-btn__icon--secondary" />
              )}
              <span>{secondaryAction.label}</span>
              {secondaryAction.badge && (
                <span className="page-header-btn__badge">{secondaryAction.badge}</span>
              )}
            </button>
          )}

          {primaryAction && (
            <button
              type="button"
              className="page-header-btn page-header-btn--primary"
              onClick={primaryAction.onClick}
            >
              {primaryAction.icon && (
                <img src={primaryAction.icon} alt="" aria-hidden className="page-header-btn__icon page-header-btn__icon--primary" />
              )}
              <span>{primaryAction.label}</span>
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default PageHeader
