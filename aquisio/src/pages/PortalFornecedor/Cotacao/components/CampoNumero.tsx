import { useId, useRef } from 'react'
import { formatDecimalBR, parseDecimalBR } from '../proposta'

type Tipo = 'dinheiro' | 'percentual' | 'inteiro' | 'quantidade'

interface CampoNumeroProps {
  label: string
  value: string
  onChange: (value: string) => void
  tipo: Tipo
  /** Texto curto antes do valor (ex.: "R$"). */
  prefixo?: string
  /** Texto curto depois do valor (ex.: "%", "dias", "UN"). */
  sufixo?: string
  placeholder?: string
  erro?: string
  ajuda?: string
  obrigatorio?: boolean
  disabled?: boolean
  readOnly?: boolean
  id?: string
}

/** Mantém só dígitos, vírgula e ponto enquanto a pessoa digita. */
function filtrar(valor: string, tipo: Tipo): string {
  if (tipo === 'inteiro') return valor.replace(/\D/g, '').slice(0, 4)
  return valor.replace(/[^\d.,]/g, '')
}

/** Ao sair do campo, devolve o valor no formato brasileiro padrão. */
function normalizar(valor: string, tipo: Tipo): string {
  if (valor.trim() === '') return ''
  const num = parseDecimalBR(valor)
  if (Number.isNaN(num)) return valor
  if (tipo === 'dinheiro') return formatDecimalBR(num, 2, 2)
  if (tipo === 'inteiro') return String(Math.trunc(num))
  if (tipo === 'quantidade') return formatDecimalBR(num, 0, 6)
  return formatDecimalBR(num, 0, 2)
}

/**
 * Campo numérico do portal: aceita "1.250,00" ou "1250,5", formata ao sair do campo
 * e mostra prefixo/sufixo fora do texto editável (antes, o prazo era exibido como
 * "10 dias" DENTRO do input e o Backspace não conseguia apagar o número).
 */
export default function CampoNumero({
  label,
  value,
  onChange,
  tipo,
  prefixo,
  sufixo,
  placeholder,
  erro,
  ajuda,
  obrigatorio,
  disabled,
  readOnly,
  id: idInformado,
}: CampoNumeroProps) {
  const idGerado = useId()
  const id = idInformado ?? `num-${idGerado}`
  const descricaoId = `${id}-desc`
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className={`sp-field${erro ? ' sp-field--error' : ''}`}>
      <label htmlFor={id} className="sp-field__label">
        {label}
        {obrigatorio && <span className="sp-field__req" aria-hidden="true"> *</span>}
      </label>
      <div
        className={`sp-input${disabled ? ' sp-input--disabled' : ''}${readOnly ? ' sp-input--readonly' : ''}`}
        onClick={() => inputRef.current?.focus()}
      >
        {prefixo && <span className="sp-input__affix" aria-hidden="true">{prefixo}</span>}
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode={tipo === 'inteiro' ? 'numeric' : 'decimal'}
          autoComplete="off"
          className={`sp-input__control${tipo === 'percentual' ? '' : ' sp-input__control--num'}${prefixo ? ' sp-input__control--has-prefix' : ''}${sufixo ? ' sp-input__control--has-suffix' : ''}`}
          value={value}
          placeholder={placeholder ?? (tipo === 'dinheiro' ? '0,00' : '')}
          disabled={disabled}
          readOnly={readOnly}
          required={obrigatorio}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro || ajuda ? descricaoId : undefined}
          onChange={(event) => onChange(filtrar(event.target.value, tipo))}
          onBlur={() => {
            const normalizado = normalizar(value, tipo)
            if (normalizado !== value) onChange(normalizado)
          }}
        />
        {sufixo && <span className="sp-input__affix sp-input__affix--end" aria-hidden="true">{sufixo}</span>}
      </div>
      {(erro || ajuda) && (
        <span id={descricaoId} className={erro ? 'sp-field__error' : 'sp-field__help'}>
          {erro || ajuda}
        </span>
      )}
    </div>
  )
}
