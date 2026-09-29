import { ComponentProps, ReactNode } from 'react'
import IconeLupa from '../../assets/iconeLupa.svg'
import { ENTITY_REGISTRY } from '../LookupModal/entityRegistry'
import './style.css'

export type FormFieldType = 'text' | 'email' | 'tel' | 'password' | 'number' | 'date' | 'select' | 'textarea' | 'lookup'

export interface Option {
  value: string | number
  label: string
}

export interface FormFieldProps extends Omit<ComponentProps<'input'>, 'type' | 'onChange'> {
  label?: string
  type?: FormFieldType
  options?: Option[]
  error?: string
  required?: boolean
  readonly?: boolean // mapped to readOnly
  value?: string | number
  onChange?: (value: string) => void
  onLookup?: () => void
  lookupEntity?: string
  // Allow passing raw children for complex fields (like custom lookups)
  children?: ReactNode
}

export default function FormField({
  label,
  type = 'text',
  options = [],
  error,
  required,
  readonly,
  value,
  children,
  className = '',
  onLookup,
  onChange,
  lookupEntity,
  ...rest
}: FormFieldProps) {
  const isReadOnly = readonly || rest.readOnly

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (onChange) {
      onChange(e.target.value)
    }
  }

  let inputValue = String(value || '')
  let lookupDisplay = ''

  if (type === 'lookup' && lookupEntity) {
    const config = ENTITY_REGISTRY[lookupEntity]
    if (config) {
      const match = config.rows.find((r: any) => 
        r.id.toLowerCase() === inputValue.toLowerCase() || 
        r.display.toLowerCase() === inputValue.toLowerCase() ||
        (r.data?.codigo && r.data.codigo.toLowerCase() === inputValue.toLowerCase()) ||
        inputValue.toLowerCase().startsWith(r.id.toLowerCase() + ' - ') ||
        (r.data?.codigo && inputValue.toLowerCase().startsWith(r.data.codigo.toLowerCase() + ' - '))
      )
      
      if (match) {
        inputValue = match.data?.codigo || match.id
        lookupDisplay = match.display.includes(' - ') ? match.display.split(' - ').slice(1).join(' - ') : match.display
      } else {
        if (inputValue) {
          lookupDisplay = 'Não encontrado'
        }
      }
    }
  }

  return (
    <div className={`ff-container ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label className="ff-label">
          {label}
          {required && <span className="ff-required">*</span>}
        </label>
      )}

      {children ? (
        children
      ) : type === 'textarea' ? (
        <textarea
          className="ff-input ff-textarea"
          readOnly={isReadOnly}
          value={value}
          onChange={handleChange}
          {...(rest as any)}
        />
      ) : type === 'select' ? (
        <select
          className="ff-input ff-select"
          disabled={isReadOnly}
          value={value}
          onChange={handleChange}
          {...(rest as any)}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : type === 'lookup' ? (
        <div className="ff-lookup-container" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div className="ff-lookup-wrap">
            <input
              type="text"
              className="ff-input ff-input--lookup"
              readOnly={isReadOnly}
              value={inputValue}
              onChange={handleChange}
              {...(rest as any)}
            />
            <button
              type="button"
              className="ff-lookup-btn"
              title={label ? `Buscar ${label}` : 'Buscar'}
              onClick={onLookup}
              disabled={isReadOnly}
            >
              <img src={IconeLupa} alt="Buscar" style={{ width: '20px', height: '20px', opacity: 0.75 }} />
            </button>
          </div>
          {lookupEntity && inputValue && (
            <div style={{ fontSize: '12px', fontWeight: 500, color: lookupDisplay === 'Não encontrado' ? '#ef4444' : '#64748b', paddingLeft: '2px' }}>
              {lookupDisplay}
            </div>
          )}
        </div>
      ) : (
        <input
          type={type}
          className="ff-input"
          readOnly={isReadOnly}
          value={value}
          onChange={handleChange}
          {...(rest as any)}
        />
      )}

      {error && <span className="ff-error">{error}</span>}
    </div>
  )
}
