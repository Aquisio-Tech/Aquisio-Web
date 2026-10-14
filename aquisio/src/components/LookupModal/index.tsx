import { useState, useEffect, useRef, useMemo } from 'react'
import IconeLupa from '../../assets/iconeLupa.svg'
import { LookupModalProps, LookupRow, SearchFrame, LookupFilterField } from './types'
import { ENTITY_REGISTRY, inferEntityKey } from './entityRegistry'
import CustomSelect from '../CustomSelect'
import { activeModals } from '../Modal'
import { useId } from 'react'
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
    return {
      entityKey: registeredConfig.entityKey,
      title: titleProp || registeredConfig.title,
      headers: resolvedKey === 'departamentos' || shouldUseRegisteredHeaders ? registeredConfig.headers : headersProp,
      searchPlaceholder: searchPlaceholderProp || registeredConfig.searchPlaceholder || 'Pesquisar...',
      filters: registeredConfig.filters,
      rows: [],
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
  isMultiSelect,
  initialSelectedItems,
  onSelectMulti,
}: LookupModalProps) {
  const [stack, setStack] = useState<SearchFrame[]>([])
  const [currentFrame, setCurrentFrame] = useState<SearchFrame>(() =>
    createInitialFrame(entity, title, headers, rows, searchPlaceholder)
  )
  const [isLoadingRows, setIsLoadingRows] = useState(false)
  const [rowsError, setRowsError] = useState<string | null>(null)
  const [selectedItemsMap, setSelectedItemsMap] = useState<Map<string, {id: string, display: string, data?: any}>>(new Map())
  const modalId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)

  const activeMultiSelect = isMultiSelect && stack.length === 0

  // Reset or initialize when modal is opened
  useEffect(() => {
    if (isOpen) {
      setStack([])
      const frame = createInitialFrame(entity, title, headers, rows, searchPlaceholder)
      setCurrentFrame(frame)
      setIsLoadingRows(false)
      setRowsError(null)
      setTimeout(() => inputRef.current?.focus(), 80)
      
      if (isMultiSelect) {
        const map = new Map<string, {id: string, display: string, data?: any}>()
        initialSelectedItems?.forEach(item => map.set(item.id, item))
        setSelectedItemsMap(map)
      } else {
        setSelectedItemsMap(new Map())
    }
    }
  }, [isOpen, entity, title, headers, rows, searchPlaceholder, isMultiSelect, initialSelectedItems])

  // Load rows from the API for entities that declare a remote loader
  useEffect(() => {
    if (!isOpen) return
    const resolvedKey = entity || inferEntityKey(title)
    const loadRows = resolvedKey ? ENTITY_REGISTRY[resolvedKey]?.loadRows : undefined
    if (!loadRows) return

    let cancelled = false
    setIsLoadingRows(true)
    setRowsError(null)
    loadRows()
      .then((loaded) => {
        if (cancelled) return
        setCurrentFrame((prev) => (prev.entityKey === resolvedKey ? { ...prev, rows: loaded } : prev))

        // Preload any nested entities defined in the filters
        const currentConfig = resolvedKey ? ENTITY_REGISTRY[resolvedKey] : undefined
        currentConfig?.filters?.forEach((f) => {
          if (f.type === 'lookup' && f.nestedEntity) {
            const nested = ENTITY_REGISTRY[f.nestedEntity]
            if (nested?.loadRows && nested.rows.length === 0) {
              nested.loadRows().catch(() => {})
            }
          }
        })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setRowsError(error instanceof Error ? error.message : 'Não foi possível carregar os registros.')
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRows(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, entity, title])

  // Handle ESC key: go back if nested, otherwise close
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (activeModals[activeModals.length - 1] === modalId) {
          if (stack.length > 0) {
            handleGoBack()
          } else {
            onClose()
          }
        }
      }
      if (e.key === 'Tab' && activeModals[activeModals.length - 1] === modalId) {
        const focusable = modalRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        if (!focusable?.length) return
        const first = focusable[0]; const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    if (isOpen) {
      restoreFocusRef.current = document.activeElement as HTMLElement
      activeModals.push(modalId)
      document.addEventListener('keydown', onKeyDown)
    }
    return () => {
      if (isOpen) {
        const index = activeModals.indexOf(modalId)
        if (index > -1) {
          activeModals.splice(index, 1)
        }
      }
      document.removeEventListener('keydown', onKeyDown)
      if (!isOpen) restoreFocusRef.current?.focus()
    }
  }, [isOpen, stack, onClose, modalId])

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
      rows: [],
      query: '',
      filterValues: {},
      targetParentFilterKey: filterDef.key,
      parentTitle: currentFrame.title,
    })
    setIsLoadingRows(Boolean(childConfig.loadRows))
    setRowsError(null)

    setTimeout(() => inputRef.current?.focus(), 80)

    if (childConfig.loadRows) {
      const childKey = childConfig.entityKey
      childConfig
        .loadRows()
        .then((loaded) => {
          setCurrentFrame((prev) => (prev.entityKey === childKey ? { ...prev, rows: loaded } : prev))
        })
        .catch((error: unknown) => {
          setRowsError(error instanceof Error ? error.message : 'Não foi possível carregar os registros.')
        })
        .finally(() => setIsLoadingRows(false))
    }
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
        // Set to code/id so the input displays the code per design requirements
        const codeVal = selectedRow.data?.codigo || selectedRow.id
        updatedFilterValues[targetFilterKey] = codeVal
      }

      setStack(remainingStack)
      setCurrentFrame({
        ...parentFrame,
        filterValues: updatedFilterValues,
      })
      setTimeout(() => inputRef.current?.focus(), 80)
    } else {
      // Root level: trigger caller callback and close modal
      if (!selectedRow.id.trim()) {
        setRowsError('O registro selecionado não possui um ID válido.')
        return
      }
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
        let valLower = fVal.toLowerCase().trim()
        
        const filterDef = currentFrame.filters.find(f => f.key === fKey)
        let possibleDisplays: string[] = []
        let exactMatchFound = false

        if (filterDef && filterDef.type === 'lookup' && filterDef.nestedEntity) {
          const config = ENTITY_REGISTRY[filterDef.nestedEntity]
          if (config) {
            const matches = config.rows.filter((nr: any) => 
              nr.id.toLowerCase().includes(valLower) || 
              nr.display.toLowerCase().includes(valLower) ||
              (nr.data?.codigo && nr.data.codigo.toLowerCase().includes(valLower))
            )
            possibleDisplays = matches.map((m: any) => 
              (m.display.includes(' - ') ? m.display.split(' - ').slice(1).join(' - ') : m.display).toLowerCase()
            )

            // If it's an exact match, we might want to also use the exact code
            const exactMatch = matches.find((nr: any) => 
              nr.id.toLowerCase() === valLower || 
              nr.display.toLowerCase() === valLower ||
              (nr.data?.codigo && nr.data.codigo.toLowerCase() === valLower) ||
              valLower.startsWith(nr.id.toLowerCase() + ' - ') ||
              (nr.data?.codigo && valLower.startsWith(nr.data.codigo.toLowerCase() + ' - '))
            )
            if (exactMatch) {
              valLower = (exactMatch.data?.codigo || exactMatch.id).toLowerCase()
              exactMatchFound = true
            }
          }
        }

        // Check in data object if available
        if (r.data && r.data[fKey] !== undefined) {
          const fieldDataVal = String(r.data[fKey]).toLowerCase()
          if (possibleDisplays.length > 0) {
            const matchedAny = possibleDisplays.some(d => fieldDataVal.includes(d)) || fieldDataVal.includes(valLower)
            if (!matchedAny) return false
          } else {
            if (!fieldDataVal.includes(valLower)) return false
          }
        } else {
          // Fallback check in cells
          if (possibleDisplays.length > 0) {
            const matchCell = r.cells.some((cell) => {
              const cellLower = cell.toLowerCase()
              return possibleDisplays.some(d => cellLower.includes(d)) || cellLower.includes(valLower)
            })
            if (!matchCell) return false
          } else {
            const matchCell = r.cells.some((cell) => cell.toLowerCase().includes(valLower))
            if (!matchCell) return false
          }
        }
      }

      return true
    })
  }, [currentFrame])

  function handleToggleSelection(row: LookupRow) {
    setSelectedItemsMap(prev => {
      const next = new Map(prev)
      if (next.has(row.id)) {
        next.delete(row.id)
      } else {
        next.set(row.id, { id: row.id, display: row.display, data: row.data })
      }
      return next
    })
  }

  function handleSelectAll() {
    setSelectedItemsMap(prev => {
      const next = new Map(prev)
      const allSelected = filteredRows.length > 0 && filteredRows.every(r => next.has(r.id))
      if (allSelected) {
        filteredRows.forEach(r => next.delete(r.id))
      } else {
        filteredRows.forEach(r => next.set(r.id, { id: r.id, display: r.display, data: r.data }))
      }
      return next
    })
  }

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
                      <CustomSelect
                        id={`lookup-filter-${field.key}`}
                        value={val}
                        onChange={(newVal) => handleFilterValueChange(field.key, newVal)}
                        options={field.options || []}
                      />
                    )}

                    {field.type === 'lookup' && (() => {
                      let inputValue = val;
                      let lookupDisplay = '';

                      if (field.nestedEntity) {
                        const config = ENTITY_REGISTRY[field.nestedEntity];
                        if (config && config.rows.length > 0) {
                          const match = config.rows.find((r: any) => 
                            r.id.toLowerCase() === inputValue.toLowerCase() || 
                            r.display.toLowerCase() === inputValue.toLowerCase() ||
                            (r.data?.codigo && r.data.codigo.toLowerCase() === inputValue.toLowerCase()) ||
                            inputValue.toLowerCase().startsWith(r.id.toLowerCase() + ' - ') ||
                            (r.data?.codigo && inputValue.toLowerCase().startsWith(r.data.codigo.toLowerCase() + ' - '))
                          );
                          if (match) {
                            inputValue = match.data?.codigo || match.id;
                            lookupDisplay = match.display.includes(' - ') ? match.display.split(' - ').slice(1).join(' - ') : match.display;
                          } else if (inputValue) {
                            lookupDisplay = 'Não encontrado';
                          }
                        }
                      } else if (inputValue.includes(' - ')) {
                        const parts = inputValue.split(' - ');
                        inputValue = parts[0];
                        lookupDisplay = parts.slice(1).join(' - ');
                      }

                      return (
                        <div className="lookup-modal__nested-lookup-container" style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
                          <div className="lookup-modal__nested-input-wrap">
                            <input
                              type="text"
                              className="lookup-modal__nested-input"
                              placeholder={field.placeholder || 'Selecione...'}
                              value={inputValue}
                              onChange={(e) => handleFilterValueChange(field.key, e.target.value)}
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
                          {inputValue && lookupDisplay && (
                            <div style={{ fontSize: '12px', fontWeight: 500, color: lookupDisplay === 'Não encontrado' ? '#ef4444' : '#64748b', paddingLeft: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                              {lookupDisplay}
                            </div>
                          )}
                        </div>
                      );
                    })()}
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
                {activeMultiSelect && (
                  <th className="lookup-modal__th" style={{ width: '40px', textAlign: 'center' }}>
                    <input 
                      type="checkbox" 
                      checked={filteredRows.length > 0 && filteredRows.every(r => selectedItemsMap.has(r.id))}
                      onChange={handleSelectAll}
                      title="Selecionar todos os filtrados"
                    />
                  </th>
                )}
                {currentFrame.headers.map((h, idx) => (
                  <th key={idx} className="lookup-modal__th">
                    {h}
                  </th>
                ))}
                {!activeMultiSelect && <th className="lookup-modal__th lookup-modal__th--action">Ação</th>}
              </tr>
            </thead>
            <tbody>
              {isLoadingRows ? (
                <tr>
                  <td colSpan={currentFrame.headers.length + 1} className="lookup-modal__empty">
                    Carregando registros...
                  </td>
                </tr>
              ) : rowsError ? (
                <tr>
                  <td colSpan={currentFrame.headers.length + 1} className="lookup-modal__empty" role="alert">
                    Não foi possível carregar os registros: {rowsError}
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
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
                    onClick={() => {
                      if (activeMultiSelect) {
                        handleToggleSelection(row)
                      } else {
                        handleRowSelection(row)
                      }
                    }}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (activeMultiSelect) handleToggleSelection(row)
                        else handleRowSelection(row)
                      }
                    }}
                  >
                    {activeMultiSelect && (
                      <td className="lookup-modal__td" style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          checked={selectedItemsMap.has(row.id)}
                          onChange={() => handleToggleSelection(row)}
                        />
                      </td>
                    )}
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
                    {!activeMultiSelect && (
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
                    )}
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
            {activeMultiSelect && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onSelectMulti?.(Array.from(selectedItemsMap.values()) as any[])
                  onClose()
                }}
              >
                Confirmar ({selectedItemsMap.size})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default LookupModal
