import { ComponentProps, ReactNode, useEffect, useId, useRef, useState } from 'react'
import IconeLupa from '../../assets/iconeLupa.svg'
import CustomSelect from '../CustomSelect'
import { ENTITY_REGISTRY, findLookupMatch, inferEntityKey } from '../LookupModal/entityRegistry'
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
  description?: string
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
  description,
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

  const effectiveLookupEntity = lookupEntity || (type === 'lookup' ? (inferEntityKey(label) || inferEntityKey(rest.placeholder)) : undefined)

  const lastMatchRef = useRef<{ id: string, display: string } | null>(null)
  const [entityRows, setEntityRows] = useState<any[]>(() => {
    if ((type === 'lookup' || effectiveLookupEntity) && effectiveLookupEntity) {
      return ENTITY_REGISTRY[effectiveLookupEntity]?.rows || []
    }
    return []
  })

  let inputValue = String(value || '')
  let lookupDisplay = description || ''

  // Se o valor estiver no formato "CODIGO - NOME/DESCRICAO", desmembra imediatamente
  // garantindo que o input NUNCA mostre o texto concatenado (lookups e visualização/disabled).
  if ((type === 'lookup' || isReadOnly || rest.disabled) && inputValue.includes(' - ')) {
    const parts = inputValue.split(' - ')
    inputValue = parts[0].trim()
    if (!lookupDisplay) {
      lookupDisplay = parts.slice(1).join(' - ').trim()
    }
  }

  useEffect(() => {
    if (effectiveLookupEntity) {
      const config = ENTITY_REGISTRY[effectiveLookupEntity]
      if (config?.loadRows) {
        if (config.rows && config.rows.length > 0) {
          setEntityRows(config.rows)
        }
        config.loadRows()
          .then((loaded) => {
            setEntityRows(loaded || [])
          })
          .catch(() => {})
      }
    }
  }, [type, effectiveLookupEntity])

  if (effectiveLookupEntity && inputValue.trim()) {
    const config = ENTITY_REGISTRY[effectiveLookupEntity]
    const rows = entityRows.length > 0 ? entityRows : (config?.rows || [])

    if (rows.length > 0) {
      const match = findLookupMatch(rows, inputValue)
      
      if (match) {
        const cleanDesc = match.display.includes(' - ')
          ? match.display.split(' - ').slice(1).join(' - ')
          : (match.data?.nome || match.data?.descricao || match.data?.razao_social || match.display)

        // Se não houver descrição explícita, usa a descrição resolvida
        if (!lookupDisplay) {
          lookupDisplay = cleanDesc
        }
        
        if (type === 'lookup' && (!lastMatchRef.current || lastMatchRef.current.id !== match.id)) {
          lastMatchRef.current = { id: match.id, display: match.display }
          if (onLookupMatch) {
            setTimeout(() => onLookupMatch(match.id, match.display), 0)
          }
        }
      } else if (!lookupDisplay && type === 'lookup') {
        if (lastMatchRef.current) {
          lastMatchRef.current = null
          if (onLookupMatch) {
            setTimeout(() => onLookupMatch('', ''), 0)
          }
        }
      }
    }
  } else if (!inputValue.trim() && type === 'lookup') {
    if (lastMatchRef.current) {
      lastMatchRef.current = null
      if (onLookupMatch) {
        setTimeout(() => onLookupMatch('', ''), 0)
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
          <div className="ff-lookup-wrap" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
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
            {!isReadOnly && !rest.disabled && onLookup && (
              <button
                type="button"
                className="ff-lookup-btn"
                title={label ? `Buscar ${label}` : 'Buscar'}
                onClick={onLookup}
              >
                <img src={IconeLupa} alt="Buscar" style={{ width: '20px', height: '20px', opacity: 0.75 }} />
              </button>
            )}
          </div>
          {inputValue && lookupDisplay && (
            <div style={{ fontSize: '12px', fontWeight: 500, color: '#64748b', paddingLeft: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
              {lookupDisplay}
            </div>
          )}
        </div>
      ) : (
        <div className="ff-input-wrap" style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
          <input
            type={type}
            className="ff-input"
            id={fieldId}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            readOnly={isReadOnly}
            value={inputValue}
            onChange={handleChange}
            {...(rest as any)}
          />
          {(isReadOnly || rest.disabled) && lookupDisplay && (
            <div style={{ fontSize: '12px', fontWeight: 500, color: '#64748b', paddingLeft: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
              {lookupDisplay}
            </div>
          )}
        </div>
      )}

      {error && <span className="ff-error" id={errorId} role="alert">{error}</span>}
    </div>
  )
}
