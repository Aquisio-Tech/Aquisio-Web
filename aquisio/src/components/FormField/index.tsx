import { ComponentProps, ReactNode, useEffect, useId, useRef } from 'react'
import IconeLupa from '../../assets/iconeLupa.svg'
import CustomSelect from '../CustomSelect'
import { ENTITY_REGISTRY } from '../LookupModal/entityRegistry'
import './style.css'

export type FormFieldType = 'text' | 'email' | 'tel' | 'password' | 'number' | 'date' | 'select' | 'textarea' | 'lookup'

export interface Option {
  value: string | number
  label: string
}

export interface FormFieldProps extends Omit<ComponentProps<'input'>, 'type' | 'onChange' | 'style'> {
  label?: string
  type?: FormFieldType
  options?: Option[]
  error?: string
  required?: boolean
  readonly?: boolean // mapped to readOnly
  value?: string | number
  onChange?: (value: string) => void
  onLookup?: () => void
  onLookupMatch?: (id: string, display: string) => void
  lookupEntity?: string
  id?: string
  // Allow passing raw children for complex fields (like custom lookups)
  children?: ReactNode
  style?: React.CSSProperties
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
  onLookupMatch,
  onChange,
  lookupEntity,
  id: providedId,
  style,
  ...rest
}: FormFieldProps) {
  const generatedId = useId()
  const fieldId = providedId ?? `field-${generatedId}`
  const errorId = `${fieldId}-error`
  const isReadOnly = readonly || rest.readOnly

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (onChange) {
      onChange(e.target.value)
    }
  }

  const lastMatchRef = useRef<{ id: string, display: string } | null>(null)

  let inputValue = String(value || '')
  let lookupDisplay = ''

  useEffect(() => {
    if (type === 'lookup' && lookupEntity) {
      const config = ENTITY_REGISTRY[lookupEntity]
      if (config?.loadRows && config.rows.length === 0) {
        config.loadRows().catch(() => {})
      }
    }
  }, [type, lookupEntity])

  if (type === 'lookup' && lookupEntity) {
    const config = ENTITY_REGISTRY[lookupEntity]
    if (config && config.rows.length > 0) {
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
        
        if (!lastMatchRef.current || lastMatchRef.current.id !== match.id) {
          lastMatchRef.current = { id: match.id, display: match.display }
          if (onLookupMatch) {
            setTimeout(() => onLookupMatch(match.id, match.display), 0)
          }
        }
      } else {
        if (inputValue) {
          lookupDisplay = 'Não encontrado'
        }
        if (lastMatchRef.current) {
          lastMatchRef.current = null
          if (onLookupMatch) {
            setTimeout(() => onLookupMatch('', ''), 0)
          }
        }
      }
    }
  }

  return (
    <div className={`ff-container ${error ? 'has-error' : ''} ${className}`} style={style}>
      {label && (
        <label className="ff-label" htmlFor={fieldId}>
          {label}
          {required && <span className="ff-required">*</span>}
        </label>
      )}

      {children ? (
        children
      ) : type === 'textarea' ? (
        <textarea
          className="ff-input ff-textarea"
          id={fieldId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          readOnly={isReadOnly}
          value={value}
          onChange={handleChange}
          {...(rest as any)}
        />
      ) : type === 'select' ? (
        <CustomSelect
          id={fieldId}
          value={value as string}
          onChange={(val) => {
            if (onChange) {
              onChange(val);
            }
          }}
          options={options.map(o => ({ value: String(o.value), label: o.label }))}
          disabled={isReadOnly}
        />
      ) : type === 'lookup' ? (
        <div className="ff-lookup-container" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div className="ff-lookup-wrap">
            <input
              type="text"
              className="ff-input ff-input--lookup"
              id={fieldId}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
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
          id={fieldId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          readOnly={isReadOnly}
          value={value}
          onChange={handleChange}
          {...(rest as any)}
        />
      )}

      {error && <span className="ff-error" id={errorId} role="alert">{error}</span>}
    </div>
  )
}
