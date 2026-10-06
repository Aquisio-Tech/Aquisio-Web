import './style.css'

export type PipelineStepProps = {
  label: string
  count: number
  value: string
  isActive?: boolean
  isLast?: boolean
}

function PipelineStep({ label, count, value, isActive, isLast }: PipelineStepProps) {
  return (
    <div className={`pipeline-step${isActive ? ' pipeline-step--active' : ''}`}>
      <div className="pipeline-step__content">
        <span className="pipeline-step__label">{label}</span>
        <div className="pipeline-step__metrics">
          <span className="pipeline-step__count">{count}</span>
          <span className="pipeline-step__value">{value}</span>
        </div>
      </div>
      {!isLast && <div className="pipeline-step__arrow" aria-hidden="true" />}
    </div>
  )
}

export default PipelineStep
