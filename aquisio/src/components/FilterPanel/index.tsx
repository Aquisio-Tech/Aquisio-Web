import { useState, useEffect, useRef, Fragment } from 'react'
import IconeCalendario from '../../assets/iconeCalendario.svg'
import IconeLupa from '../../assets/iconeLupa.svg'
import { ENTITY_REGISTRY } from '../LookupModal/entityRegistry'
import type { LookupRow } from '../LookupModal/types'
import CustomSelect from '../CustomSelect'
import './style.css'
import { useSearchParams } from 'react-router-dom'

export type FilterSelectOption = { label: string; value: string }

export type FilterFieldDef =
  | { type: 'text'; key: string; label: string; placeholder?: string; wide?: boolean; breakBefore?: boolean }
  | { type: 'select'; key: string; label: string; options: FilterSelectOption[]; wide?: boolean; breakBefore?: boolean }
  | { type: 'date'; key: string; label: string; wide?: boolean; breakBefore?: boolean }
  | {
      type: 'lookup'
      key: string
      label: string
      placeholder?: string
      wide?: boolean
      breakBefore?: boolean
      lookupEntity?: string
      onLookup: (currentValue: string, onSelect: (value: string, display: string, row?: LookupRow) => void) => void
    }

export type FilterPanelProps = {
  fields: FilterFieldDef[]
  onChange: (values: Record<string, string>) => void
  onClear?: () => void
  defaultValues?: Record<string, string>
}

function FilterPanel({ fields, onChange, onClear, defaultValues }: FilterPanelProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = { ...defaultValues }
    fields.forEach((field) => {
      const value = searchParams.get(field.key)
      if (value) initial[field.key] = value
    })
    return initial
  })
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [, setLookupVersion] = useState(0)

  function handleChange(key: string, value: string) {
    const next = { ...values, [key]: value }
    if (!value) delete next[key]
    setValues(next)
    const nextParams = new URLSearchParams(searchParams)
    if (value) nextParams.set(key, value); else nextParams.delete(key)
    nextParams.delete('page')
    setSearchParams(nextParams, { replace: true })
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => onChange(next), 300)
  }

  function handleClear() {
    const resetValues = { ...defaultValues }
    setValues(resetValues)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    onChange(resetValues)
    const nextParams = new URLSearchParams(searchParams)
    fields.forEach((field) => nextParams.delete(field.key))
    nextParams.delete('page')
    setSearchParams(nextParams, { replace: true })
    onClear?.()
  }

  useEffect(() => {
    fields.forEach((f) => {
      if (f.type === 'lookup' && f.lookupEntity) {
        const config = ENTITY_REGISTRY[f.lookupEntity]
        if (config && config.loadRows && config.rows.length === 0) {
          config.loadRows()
            .then(() => setLookupVersion((v) => v + 1))
            .catch(console.error)
        }
      }
    })
  }, [fields])

  useEffect(() => {
    onChange(values)
    // Query params are the source of truth when a list is opened from a shared URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="filter-panel">
      <div className="filter-panel__header">
        <span className="filter-panel__title">FILTROS</span>
      </div>
      <div className="filter-panel__fields">
        {fields.map((f) => (
          <Fragment key={f.key}>
            {f.breakBefore && <div className="filter-panel__break" />}
            <div className={`filter-panel__field${f.wide || f.key === 'chave' ? ' filter-panel__field--wide' : ''}`}>
            <label className="filter-panel__label" htmlFor={`filter-${f.key}`}>
              {f.label}
            </label>

            {f.type === 'text' && (
              <input
                id={`filter-${f.key}`}
                type="text"
                className="filter-panel__input"
                placeholder={f.placeholder && f.placeholder.trim() !== '' ? f.placeholder : (f.key === 'codigo' || f.key === 'matricula' ? 'Ex: 001' : `Digite ${f.label.toLowerCase()}...`)}
                value={values[f.key] ?? ''}
                onChange={(e) => handleChange(f.key, e.target.value)}
              />
            )}

            {f.type === 'date' && (
              <div className="filter-panel__date-wrap">
                <input
                  id={`filter-${f.key}`}
                  type="date"
                  className="filter-panel__input filter-panel__input--date"
                  value={values[f.key] ?? ''}
                  onChange={(e) => handleChange(f.key, e.target.value)}
                />
                <img src={IconeCalendario} className="filter-panel__date-icon" alt="" aria-hidden />
              </div>
            )}

            {f.type === 'select' && (
              <div className="filter-panel__select-wrap">
                <CustomSelect
                  id={`filter-${f.key}`}
                  value={values[f.key] ?? ''}
                  onChange={(val) => handleChange(f.key, val)}
                  options={
                    f.options.some((opt) => String(opt.value) === '')
                      ? f.options
                      : [{ value: '', label: 'Todos' }, ...f.options]
                  }
                />
              </div>
            )}

            {f.type === 'lookup' && (
              <div className="filter-panel__lookup-wrap">
                <input
                  id={`filter-${f.key}`}
                  type="text"
                  className="filter-panel__input filter-panel__input--lookup"
                  placeholder={f.placeholder && f.placeholder.trim() !== '' ? f.placeholder : `Buscar ${f.label.toLowerCase()}...`}
                  value={values[f.key] ?? ''}
                  onChange={(e) => handleChange(f.key, e.target.value)}
                />
                <button
                  type="button"
                  className="filter-panel__lookup-btn"
                  title="Busca avançada"
                  onClick={() =>
                    f.onLookup(values[f.key] ?? '', (val: string, display: string, row?: LookupRow) => {
                      const code = row?.data?.codigo || (display && display.includes(' - ') ? display.split(' - ')[0].trim() : val)
                      handleChange(f.key, code || val)
                    })
                  }
                >
                  <img src={IconeLupa} alt="Buscar" style={{ width: '20px', height: '20px', opacity: 0.75 }} />
                </button>
              </div>
            )}
            </div>
          </Fragment>
        ))}

        <div className="filter-panel__actions">
          <label className="filter-panel__label" aria-hidden="true" style={{ visibility: 'hidden' }}>Ações</label>
          <button type="button" className="filter-panel__clear-btn" onClick={handleClear}>
            Limpar
          </button>
        </div>
      </div>
    </div>
  )
}

export default FilterPanel
