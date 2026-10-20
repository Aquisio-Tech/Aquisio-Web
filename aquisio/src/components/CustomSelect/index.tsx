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
  const [dropdownPos, setDropdownPos] = useState<{
    top?: number
    bottom?: number
    left: number
    width: number
    maxHeight: number
  }>({ left: 0, width: 0, maxHeight: 260 })
  const containerRef = useRef<HTMLDivElement>(null)
  const dropdownRef = useRef<HTMLUListElement>(null)

  const normalizedValue = String(value ?? '').trim().toLowerCase()
  const selectedOption = options.find((o) => {
    const oVal = String(o.value).trim().toLowerCase()
    const oLabel = String(o.label).trim().toLowerCase()
    return Boolean(normalizedValue) && (oVal === normalizedValue || oLabel === normalizedValue)
  })
  const displayLabel = selectedOption ? selectedOption.label : placeholder

  const updatePosition = () => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const openUpwards = spaceBelow < 220 && spaceAbove > spaceBelow
    const maxHeight = openUpwards
      ? Math.max(120, Math.min(280, spaceAbove - 16))
      : Math.max(120, Math.min(280, spaceBelow - 16))

    setDropdownPos({
      top: openUpwards ? undefined : rect.bottom + 4,
      bottom: openUpwards ? window.innerHeight - rect.top + 4 : undefined,
      left: rect.left,
      width: rect.width,
      maxHeight,
    })
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && dropdownRef.current.contains(event.target as Node)) {
        return
      }
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleScrollOrResize(e: Event) {
      if (dropdownRef.current && dropdownRef.current.contains(e.target as Node)) {
        return
      }
      setIsOpen(false)
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      window.addEventListener('scroll', handleScrollOrResize, true)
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
    if (!isOpen) {
      updatePosition()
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
            position: 'fixed',
            top: dropdownPos.top !== undefined ? `${dropdownPos.top}px` : 'auto',
            bottom: dropdownPos.bottom !== undefined ? `${dropdownPos.bottom}px` : 'auto',
            left: `${dropdownPos.left}px`,
            width: `${dropdownPos.width}px`,
            maxHeight: `${dropdownPos.maxHeight}px`,
            margin: 0,
            zIndex: 99999,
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
