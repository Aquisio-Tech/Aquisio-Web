import React, { useState } from 'react'
import './accordion.css'

interface AccordionSectionProps {
  title: string
  defaultOpen?: boolean
  isOpen?: boolean
  onToggle?: (nextOpen: boolean) => void
  badge?: React.ReactNode
  icon?: string
  children: React.ReactNode
  style?: React.CSSProperties
}

export default function AccordionSection({
  title,
  defaultOpen = true,
  isOpen: controlledIsOpen,
  onToggle,
  badge,
  icon,
  children,
  style,
}: AccordionSectionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isExpanded = controlledIsOpen !== undefined ? controlledIsOpen : internalOpen

  const handleToggle = () => {
    const next = !isExpanded
    if (controlledIsOpen === undefined) {
      setInternalOpen(next)
    }
    if (onToggle) {
      onToggle(next)
    }
  }

  return (
    <div className={`accordion-section ${isExpanded ? 'is-open' : 'is-collapsed'}`} style={style}>
      <button
        type="button"
        className="accordion-section__header"
        onClick={handleToggle}
        aria-expanded={isExpanded}
      >
        <div className="accordion-section__title-wrap">
          <span className={`accordion-section__chevron ${isExpanded ? 'open' : ''}`} aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </span>
          {icon && <img src={icon} alt="" className="accordion-section__icon" />}
          <span className="accordion-section__title">{title}</span>
          {badge && <span className="accordion-section__badge">{badge}</span>}
        </div>
      </button>

      {isExpanded && (
        <div className="accordion-section__body">
          {children}
        </div>
      )}
    </div>
  )
}
