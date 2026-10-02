import { useState, useEffect, useRef, useMemo } from 'react'
import IconeLupa from '../../assets/iconeLupa.svg'
import { LookupModalProps, LookupRow, SearchFrame, LookupFilterField } from './types'
import { ENTITY_REGISTRY, inferEntityKey } from './entityRegistry'
import './style.css'

export type { LookupRow, LookupModalProps, LookupFilterField }

function createInitialFrame(
  entityProp?: string,
  titleProp?: string,
  headersProp?: string[],
  rowsProp?: LookupRow[],
  searchPlaceholderProp?: string
): SearchFrame {
  const resolvedKey = entityProp || inferEntityKey(titleProp)
  const registeredConfig = resolvedKey ? ENTITY_REGISTRY[resolvedKey] : undefined

  if (registeredConfig) {
    const shouldUseRegisteredHeaders = !headersProp || headersProp.length <= 2 || headersProp.length < registeredConfig.headers.length
    const shouldUseRegisteredRows = !rowsProp || rowsProp.length === 0 || (rowsProp[0]?.cells.length ?? 0) < registeredConfig.headers.length

    return {
      entityKey: registeredConfig.entityKey,
      title: titleProp || registeredConfig.title,
      headers: shouldUseRegisteredHeaders ? registeredConfig.headers : headersProp,
      searchPlaceholder: searchPlaceholderProp || registeredConfig.searchPlaceholder || 'Pesquisar...',
      filters: registeredConfig.filters,
      rows: shouldUseRegisteredRows ? registeredConfig.rows : rowsProp,
      query: '',
      filterValues: {},
    }
  }

  return {
    entityKey: 'custom',
    title: titleProp || 'Buscar Registro',
    headers: headersProp || ['Código', 'Descrição'],
    searchPlaceholder: searchPlaceholderProp || 'Pesquisar...',
    filters: [],
    rows: rowsProp || [],
    query: '',
    filterValues: {},
  }
}

function LookupModal({
  isOpen,
  onClose,
  onSelect,
  entity,
  title,
  headers,
  rows,
  searchPlaceholder,
}: LookupModalProps) {
  const [stack, setStack] = useState<SearchFrame[]>([])
  const [currentFrame, setCurrentFrame] = useState<SearchFrame>(() =>
    createInitialFrame(entity, title, headers, rows, searchPlaceholder)
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)

  // Reset or initialize when modal is opened
  useEffect(() => {
    if (isOpen) {
      setStack([])
      const frame = createInitialFrame(entity, title, headers, rows, searchPlaceholder)
      setCurrentFrame(frame)
      setTimeout(() => inputRef.current?.focus(), 80)
    }
  }, [isOpen, entity, title, headers, rows, searchPlaceholder])

  // Handle ESC key: go back if nested, otherwise close
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (stack.length > 0) {
          handleGoBack()
        } else {
          onClose()
        }
      }
      if (e.key === 'Tab') {
        const focusable = modalRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        if (!focusable?.length) return
        const first = focusable[0]; const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    if (isOpen) {
      restoreFocusRef.current = document.activeElement as HTMLElement
      document.addEventListener('keydown', onKeyDown)
    }
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (!isOpen) restoreFocusRef.current?.focus()
    }
  }, [isOpen, stack, onClose])

  // Enter a nested search level
  function handleOpenNestedLookup(filterDef: LookupFilterField) {
    if (!filterDef.nestedEntity) return

    const childConfig = ENTITY_REGISTRY[filterDef.nestedEntity]
    if (!childConfig) return

    // Push current frame onto stack
    setStack((prev) => [...prev, currentFrame])

    // Morph to child frame
    setCurrentFrame({
      entityKey: childConfig.entityKey,
      title: filterDef.nestedTitle || childConfig.title,
      headers: childConfig.headers,
      searchPlaceholder: childConfig.searchPlaceholder || 'Pesquisar...',
      filters: childConfig.filters,
      rows: childConfig.rows,
      query: '',
      filterValues: {},
      targetParentFilterKey: filterDef.key,
      parentTitle: currentFrame.title,
    })

    setTimeout(() => inputRef.current?.focus(), 80)
  }

  // Go back to the previous search frame in the stack
  function handleGoBack() {
    if (stack.length === 0) return

    const previousFrame = stack[stack.length - 1]
    setStack((prev) => prev.slice(0, -1))
    setCurrentFrame(previousFrame)
    setTimeout(() => inputRef.current?.focus(), 80)
  }

  // Handle selecting a row
  function handleRowSelection(selectedRow: LookupRow) {
    if (stack.length > 0) {
      // It's a nested lookup!
      const parentFrame = stack[stack.length - 1]
      const remainingStack = stack.slice(0, -1)
      const targetFilterKey = currentFrame.targetParentFilterKey

      let updatedFilterValues = { ...parentFrame.filterValues }
      if (targetFilterKey) {
        // Use clean display value or first meaningful cell
        const displayVal = selectedRow.cells[1] || selectedRow.display || selectedRow.id
        updatedFilterValues[targetFilterKey] = displayVal
      }

      setStack(remainingStack)
      setCurrentFrame({
        ...parentFrame,
        filterValues: updatedFilterValues,
      })
      setTimeout(() => inputRef.current?.focus(), 80)
    } else {
      // Root level: trigger caller callback and close modal
      onSelect(selectedRow.id, selectedRow.display, selectedRow)
      onClose()
    }
  }

  // Filter change inside current frame
  function handleFilterValueChange(key: string, value: string) {
    setCurrentFrame((prev) => ({
      ...prev,
      filterValues: {
        ...prev.filterValues,
        [key]: value,
      },
    }))
  }

  // Clear all filters for current frame
  function handleClearFilters() {
    setCurrentFrame((prev) => ({
      ...prev,
      query: '',
      filterValues: {},
    }))
  }

  // Compute filtered rows
  const filteredRows = useMemo(() => {
    const q = currentFrame.query.toLowerCase().trim()
    const { filterValues, rows: allRows } = currentFrame

    return allRows.filter((r) => {
      // 1. Term search
      if (q) {
        const matchesDisplay = r.display.toLowerCase().includes(q)
        const matchesCells = r.cells.some((c) => c.toLowerCase().includes(q))
        if (!matchesDisplay && !matchesCells) return false
      }

      // 2. Contextual filters
      for (const [fKey, fVal] of Object.entries(filterValues)) {
        if (!fVal || fVal.trim() === '') continue
        const valLower = fVal.toLowerCase().trim()

        // Check in data object if available
        if (r.data && r.data[fKey] !== undefined) {
          const fieldDataVal = String(r.data[fKey]).toLowerCase()
          if (!fieldDataVal.includes(valLower)) return false
        } else {
          // Fallback check in cells
          const matchCell = r.cells.some((cell) => cell.toLowerCase().includes(valLower))
          if (!matchCell) return false
        }
      }

      return true
    })
  }, [currentFrame])

  const isNested = stack.length > 0

  if (!isOpen) return null

  return (
    <div
      className="lookup-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={currentFrame.title}
    >
       <div className="lookup-modal" ref={modalRef} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="lookup-modal__header">
          <div className="lookup-modal__header-left">
            {isNested && (
              <button
                type="button"
                className="lookup-modal__back-btn"
                onClick={handleGoBack}
                title={`Voltar para ${currentFrame.parentTitle || 'nível anterior'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: '-4px' }}>
                  <path d="m15 18-6-6 6-6"/>
                </svg>
                <span>Voltar</span>
              </button>
            )}

            <div className="lookup-modal__title-group">
              <img
                src={IconeLupa}
                className="lookup-modal__title-icon"
                alt=""
                aria-hidden="true"
              />
              <span className="lookup-modal__title">{currentFrame.title}</span>
              {isNested && (
                <span className="lookup-modal__level-badge">
                  Nível {stack.length + 1}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="lookup-modal__close"
            onClick={onClose}
            aria-label="Fechar modal de busca"
          >
            ✕
          </button>
        </div>

        {/* Specific Contextual Filters */}
        {currentFrame.filters.length > 0 && (
          <div className="lookup-modal__filters-panel">
            <div className="lookup-modal__filters-header">
              <span className="lookup-modal__filters-title">FILTROS</span>
            </div>

            <div className="lookup-modal__filters-grid">
              {currentFrame.filters.map((field) => {
                const val = currentFrame.filterValues[field.key] || ''

                return (
                  <div key={field.key} className="lookup-modal__filter-item">
                    <label className="lookup-modal__filter-label">
                      {field.label}
                    </label>

                    {field.type === 'text' && (
                      <input
                        type="text"
                        className="lookup-modal__filter-input"
                        placeholder={field.placeholder || ''}
                        value={val}
                        onChange={(e) =>
                          handleFilterValueChange(field.key, e.target.value)
                        }
                      />
                    )}

                    {field.type === 'select' && (
                      <select
                        className="lookup-modal__filter-select"
                        value={val}
                        onChange={(e) =>
                          handleFilterValueChange(field.key, e.target.value)
                        }
                      >
                        {field.options?.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}

                    {field.type === 'lookup' && (
                      <div className="lookup-modal__nested-input-wrap">
                        <input
                          type="text"
                          className="lookup-modal__nested-input"
                          placeholder={field.placeholder || 'Selecione...'}
                          value={val}
                          onChange={(e) =>
                            handleFilterValueChange(field.key, e.target.value)
                          }
                        />
                        <button
                          type="button"
                          className="lookup-modal__nested-btn"
                          title={`Buscar ${field.label} (busca aninhada)`}
                          onClick={() => handleOpenNestedLookup(field)}
                        >
                          <img src={IconeLupa} alt="Buscar" style={{ width: '20px', height: '20px', opacity: 0.75 }} />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="lookup-modal__search-row">
          <label htmlFor="lookup-search">Pesquisar registros</label>
          <input
            id="lookup-search"
            ref={inputRef}
            type="search"
            value={currentFrame.query}
            placeholder={currentFrame.searchPlaceholder}
            onChange={(event) => setCurrentFrame((prev) => ({ ...prev, query: event.target.value }))}
          />
        </div>

        {/* Results Table */}
        <div className="lookup-modal__table-wrap">
          <table className="lookup-modal__table">
            <thead>
              <tr>
                {currentFrame.headers.map((h, idx) => (
                  <th key={idx} className="lookup-modal__th">
                    {h}
                  </th>
                ))}
                <th className="lookup-modal__th lookup-modal__th--action">Ação</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={currentFrame.headers.length + 1}
                    className="lookup-modal__empty"
                  >
                    Nenhum registro encontrado para os filtros informados.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="lookup-modal__row"
                    onClick={() => handleRowSelection(row)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRowSelection(row)
                    }}
                  >
                    {row.cells.map((cellText, cIdx) => (
                      <td
                        key={cIdx}
                        className={`lookup-modal__td${cIdx === 0 ? ' lookup-modal__td--first' : ''}`}
                      >
                        {cellText === 'Ativo' ? (
                          <span className="badge badge-success">Ativo</span>
                        ) : cellText === 'Inativo' ? (
                          <span className="badge badge-neutral">Inativo</span>
                        ) : (
                          cellText
                        )}
                      </td>
                    ))}
                    <td className="lookup-modal__td lookup-modal__td--action">
                      <button
                        type="button"
                        className="lookup-modal__select-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRowSelection(row)
                        }}
                      >
                        Selecionar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal Footer */}
        <div className="lookup-modal__footer">
          <div className="lookup-modal__footer-left">
            <span className="lookup-modal__count">
              {filteredRows.length} registro(s) encontrado(s)
            </span>
          </div>

          <div className="lookup-modal__footer-right">
            {currentFrame.filters.length > 0 && (
              <button
                type="button"
                className="lookup-modal__clear-filters-btn"
                onClick={handleClearFilters}
              >
                Limpar Filtros
              </button>
            )}
            <button
              type="button"
              className="lookup-modal__cancel"
              onClick={onClose}
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LookupModal
