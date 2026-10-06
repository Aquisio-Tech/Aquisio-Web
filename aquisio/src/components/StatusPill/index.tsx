import './style.css'

export type StatusPillType = 'success' | 'info' | 'warning' | 'neutral' | 'error'

export type StatusPillProps = {
  label: string
  type?: StatusPillType
  className?: string
}

function StatusPill({ label, type = 'neutral', className = '' }: StatusPillProps) {
  return (
    <span className={`status-pill status-pill--${type} ${className}`.trim()}>
      {label}
    </span>
  )
}

export default StatusPill
