import { type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import TopHeader from '../../components/TopHeader'
import './style.css'

export type ErrorPageTemplateProps = {
  code: string
  badge: string
  title: string
  description: string
  icon?: string | ReactNode
  iconVariant?: 'error' | 'info' | 'warning'
  contextDetails?: ReactNode
  actions: ReactNode
  inDashboard?: boolean
}

export default function ErrorPageTemplate({
  code,
  badge,
  title,
  description,
  icon,
  iconVariant = 'error',
  contextDetails,
  actions,
  inDashboard,
}: ErrorPageTemplateProps) {
  let isInsideDashboard = Boolean(inDashboard)
  try {
    const outletCtx = useOutletContext<{ inDashboard?: boolean } | null>()
    if (inDashboard === undefined && outletCtx?.inDashboard) {
      isInsideDashboard = true
    }
  } catch {
    // Graceful fallback if rendered outside Router context
  }

  const iconColor = iconVariant === 'error' ? '#dc2626' : iconVariant === 'warning' ? '#d97706' : '#2563eb'

  const cardContent = (
    <div className="error-page-card" role="main" aria-labelledby={`error-${code}-title`}>
      <div className={`error-page-icon-box error-page-icon-box--${iconVariant}`} aria-hidden="true">
        {typeof icon === 'string' ? (
          <img
            src={icon}
            alt=""
            className={`error-page-system-icon error-page-system-icon--${iconVariant}`}
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none'
            }}
          />
        ) : icon ? (
          icon
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        )}
      </div>

      <span className={`error-page-badge error-page-badge--${iconVariant}`}>{badge}</span>

      <h1 id={`error-${code}-title`} className="error-page-title">
        {title}
      </h1>

      <p className="error-page-description">
        {description}
      </p>

      {contextDetails && (
        <div className="error-page-context" role="note" aria-label="Detalhes contextuais">
          {contextDetails}
        </div>
      )}

      <div className="error-page-actions">
        {actions}
      </div>
    </div>
  )

  if (isInsideDashboard) {
    return (
      <div className="error-dashboard-container">
        {cardContent}
      </div>
    )
  }

  return (
    <div className="error-standalone-page">
      <TopHeader variant="auth" />
      <main className="error-page-body">
        {cardContent}
      </main>
      <footer className="error-page-footer">
        <p>© 2026 Aquisio. Todos os direitos reservados.</p>
      </footer>
    </div>
  )
}
