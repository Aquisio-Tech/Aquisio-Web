import './style.css'

export type ChartBarProps = {
  title: string
  items: { label: string; value: number; color?: string }[]
  total?: number
}

function ChartBar({ title, items, total }: ChartBarProps) {
  const max = total || Math.max(...items.map((i) => i.value), 1)

  return (
    <div className="chart-bar">
      <span className="chart-bar__title">{title}</span>
      <div className="chart-bar__list">
        {items.map((item, idx) => {
          const pct = Math.round((item.value / max) * 100)
          return (
            <div key={idx} className="chart-bar__item">
              <div className="chart-bar__info">
                <span className="chart-bar__label">{item.label}</span>
                <span className="chart-bar__value">{item.value}</span>
              </div>
              <div className="chart-bar__track">
                <div
                  className="chart-bar__fill"
                  style={{
                    transform: `scaleX(${pct / 100})`,
                    backgroundColor: item.color || 'var(--color-primary)',
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default ChartBar
