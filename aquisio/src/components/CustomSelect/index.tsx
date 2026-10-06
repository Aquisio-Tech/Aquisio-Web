import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import IconeSeta from '../../assets/iconeSeta.svg'
import './style.css'

export type CustomSelectOption = {
  value: string
  label: string
}

export type CustomSelectProps = {
  id?: string
  value: string
  onChange: (value: string) => void
  options: CustomSelectOption[]
  disabled?: boolean
  className?: string
  placeholder?: string
}

export default function CustomSelect({ id, value, onChange, options, disabled, className = '', placeholder = 'Selecione...' }: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const dropdownRef = useRef<HTMLUListElement>(null)

  const selectedOption = options.find((o) => String(o.value) === String(value))
  const displayLabel = selectedOption ? selectedOption.label : placeholder

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      // Allow click inside portal
      if (dropdownRef.current && dropdownRef.current.contains(event.target as Node)) {
        return
      }
      // Allow click inside trigger
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleScrollOrResize(e: Event) {
      if (dropdownRef.current && dropdownRef.current.contains(e.target as Node)) {
        return // Allow scroll inside the dropdown itself
      }
      setIsOpen(false) // Close if scrolled outside
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      window.addEventListener('scroll', handleScrollOrResize, true) // capture phase
      window.addEventListener('resize', handleScrollOrResize)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [isOpen])

  function toggleOpen() {
    if (disabled) return
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
      })
    }
    setIsOpen(!isOpen)
  }

  function handleSelect(val: string) {
    onChange(val)
    setIsOpen(false)
  }

  return (
    <div className={`custom-select ${disabled ? 'custom-select--disabled' : ''} ${className}`} ref={containerRef} id={id}>
      <button
        type="button"
        className={`custom-select__trigger ${isOpen ? 'custom-select__trigger--open' : ''}`}
        onClick={toggleOpen}
        disabled={disabled}
      >
        <span className="custom-select__label">{displayLabel}</span>
        <img src={IconeSeta} className="custom-select__icon" alt="" aria-hidden="true" />
      </button>

      {isOpen && !disabled && createPortal(
        <ul
          className="custom-select__dropdown"
          role="listbox"
          ref={dropdownRef}
          style={{
            top: coords.top,
            left: coords.left,
            width: coords.width,
            margin: 0,
            marginTop: '4px'
          }}
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value)
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                className={`custom-select__option ${isSelected ? 'custom-select__option--selected' : ''}`}
                onClick={() => handleSelect(opt.value)}
              >
                {opt.label}
              </li>
            )
          })}
        </ul>,
        document.body
      )}
    </div>
  )
}
