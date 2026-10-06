
import './style.css'

export type KpiCardProps = {
  label: string
  value: string | number
  subtext: string
  trend: 'up' | 'down' | 'neutral'
  trendValue: string
  icon?: string
}

function KpiCard({ label, value, subtext, trend, trendValue, icon }: KpiCardProps) {
  return (
    <div className="kpi-card">
      <div className="kpi-card__header">
        <span className="kpi-card__label">{label}</span>
        {icon && <span className="kpi-card__icon" aria-hidden>{icon}</span>}
      </div>
      <div className="kpi-card__body">
        <span className="kpi-card__value">{value}</span>
      </div>
      <div className="kpi-card__footer">
        <span className={`kpi-card__trend kpi-card__trend--${trend}`}>
          {trend === 'up' && '↑ '}
          {trend === 'down' && '↓ '}
          {trendValue}
        </span>
        <span className="kpi-card__subtext">{subtext}</span>
      </div>
    </div>
  )
}

export default KpiCard
