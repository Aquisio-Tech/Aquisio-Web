import { useId, type ReactNode } from 'react'

interface BaseProps {
  label: string
  value: string
  onChange: (value: string) => void
  erro?: string
  ajuda?: ReactNode
  obrigatorio?: boolean
  disabled?: boolean
  readOnly?: boolean
  id?: string
  className?: string
}

interface CampoTextoProps extends BaseProps {
  placeholder?: string
  multilinha?: boolean
  maxLength?: number
  type?: 'text' | 'date'
  min?: string
  inputMode?: 'text' | 'numeric'
  autoComplete?: string
}

function useIds(idInformado?: string) {
  const gerado = useId()
  const id = idInformado ?? `campo-${gerado}`
  return { id, descricaoId: `${id}-desc` }
}

function Rotulo({ id, label, obrigatorio }: { id: string; label: string; obrigatorio?: boolean }) {
  return (
    <label htmlFor={id} className="sp-field__label">
      {label}
      {obrigatorio && <span className="sp-field__req" aria-hidden="true"> *</span>}
    </label>
  )
}

function Descricao({ id, erro, ajuda }: { id: string; erro?: string; ajuda?: ReactNode }) {
  if (!erro && !ajuda) return null
  return (
    <span id={id} className={erro ? 'sp-field__error' : 'sp-field__help'}>
      {erro || ajuda}
    </span>
  )
}

export function CampoTexto({
  label,
  value,
  onChange,
  erro,
  ajuda,
  obrigatorio,
  disabled,
  readOnly,
  id: idInformado,
  className = '',
  placeholder,
  multilinha,
  maxLength,
  type = 'text',
  min,
  inputMode,
  autoComplete = 'off',
}: CampoTextoProps) {
  const { id, descricaoId } = useIds(idInformado)
  const comum = {
    id,
    value,
    placeholder,
    disabled,
    readOnly,
    maxLength,
    required: obrigatorio,
    'aria-invalid': erro ? true : undefined,
    'aria-describedby': erro || ajuda ? descricaoId : undefined,
  }

  return (
    <div className={`sp-field${erro ? ' sp-field--error' : ''} ${className}`.trim()}>
      <Rotulo id={id} label={label} obrigatorio={obrigatorio} />
      {multilinha ? (
        <textarea {...comum} rows={3} className="sp-textarea" onChange={(e) => onChange(e.target.value)} />
      ) : (
        <div className={`sp-input${disabled ? ' sp-input--disabled' : ''}${readOnly ? ' sp-input--readonly' : ''}`}>
          <input
            {...comum}
            type={type}
            min={min}
            inputMode={inputMode}
            autoComplete={autoComplete}
            className="sp-input__control"
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      )}
      <Descricao id={descricaoId} erro={erro} ajuda={ajuda} />
    </div>
  )
}

interface CampoSelecaoProps extends BaseProps {
  opcoes: { value: string; label: string }[]
  placeholder?: string
}

export function CampoSelecao({
  label,
  value,
  onChange,
  erro,
  ajuda,
  obrigatorio,
  disabled,
  readOnly,
  id: idInformado,
  className = '',
  opcoes,
  placeholder = 'Selecione',
}: CampoSelecaoProps) {
  const { id, descricaoId } = useIds(idInformado)

  return (
    <div className={`sp-field${erro ? ' sp-field--error' : ''} ${className}`.trim()}>
      <Rotulo id={id} label={label} obrigatorio={obrigatorio} />
      <select
        id={id}
        className="sp-select"
        value={value}
        disabled={disabled || readOnly}
        required={obrigatorio}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro || ajuda ? descricaoId : undefined}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {opcoes.map((opcao) => (
          <option key={opcao.value} value={opcao.value}>
            {opcao.label}
          </option>
        ))}
      </select>
      <Descricao id={descricaoId} erro={erro} ajuda={ajuda} />
    </div>
  )
}
