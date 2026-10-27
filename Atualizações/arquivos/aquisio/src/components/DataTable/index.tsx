import { useState, useMemo, useRef, useEffect, Fragment, type ReactNode, type CSSProperties } from 'react'
import IconeEditar from '../../assets/iconeEditar.svg'
import IconeAtualizar from '../../assets/iconeAtualizar.svg'
import IconeApagar from '../../assets/iconeApagar.svg'
import StatusPill, { StatusPillType } from '../StatusPill'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
  getSortedRowModel,
  type SortingState,
} from '@tanstack/react-table'

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
  type Modifier,
} from '@dnd-kit/core'
import { restrictToHorizontalAxis } from '@dnd-kit/modifiers'
import {
  arrayMove,
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useLocation } from 'react-router-dom'

import './style.css'

export type DataTableCell =
  | string
  | number
  | null
  | undefined
  | ReactNode
  | { type: 'status'; label: string; variant: StatusPillType }
  | { type: 'link'; label: string; onClick: () => void }

export type DataTableRow = {
  id: string
  cells: DataTableCell[]
}

export type DataTableAction = {
  icon: string
  title: string
  onClick: (id: string) => void
}

export type DataTableProps = {
  headers: string[]
  rows: DataTableRow[]
  hasCheckbox?: boolean
  selectedIds?: string[]
  onSelectionChange?: (ids: string[]) => void
  onEdit?: (id: string) => void
  actions?: DataTableAction[]
  expandable?: boolean
  renderExpanded?: (id: string) => ReactNode
}

function isStatusCell(cell: unknown): cell is { type: 'status'; label: string; variant: StatusPillType } {
  return typeof cell === 'object' && cell !== null && (cell as any).type === 'status' && 'label' in (cell as any) && 'variant' in (cell as any)
}

function isLinkCell(cell: unknown): cell is { type: 'link'; label: string; onClick: () => void } {
  return typeof cell === 'object' && cell !== null && (cell as any).type === 'link' && 'label' in (cell as any) && typeof (cell as any).onClick === 'function'
}

function renderCellData(cell: DataTableCell, isFirst: boolean) {
  if (cell === null || cell === undefined) {
    return '—'
  }
  if (typeof cell === 'string' || typeof cell === 'number') {
    return <span className={isFirst ? 'dt__td--first' : ''}>{cell}</span>
  }
  if (isStatusCell(cell)) {
    return <StatusPill label={cell.label} type={cell.variant} />
  }
  if (isLinkCell(cell)) {
    return (
      <button type="button" className="dt__link-cell" onClick={cell.onClick}>
        {cell.label}
      </button>
    )
  }
  if (typeof cell === 'object') {
    return cell as ReactNode
  }
  return '—'
}

const SortUpIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
)

const SortDownIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14M5 12l7 7 7-7" />
  </svg>
)

const LOCKED_IDS = new Set(['actions', 'selection', 'expand', 'dummy_actions'])

const LockedHeader = ({ header }: { header: any }) => {
  const cls = header.column.id === 'actions' ? 'dt__th--actions'
    : header.column.id === 'dummy_actions' ? 'dt__th--dummy'
    : 'dt__th--check'
  return (
    <th className={`dt__th ${cls}`} style={{ width: header.column.getSize() }}>
      {flexRender(header.column.columnDef.header, header.getContext())}
    </th>
  )
}

const LockedCell = ({ cell }: { cell: any }) => {
  const cls = cell.column.id === 'actions' ? 'dt__td--actions'
    : cell.column.id === 'dummy_actions' ? 'dt__td--dummy'
    : (cell.column.id === 'selection' || cell.column.id === 'expand') ? 'dt__td--check'
    : ''
  return (
    <td className={`dt__td ${cls}`} style={{ width: cell.column.getSize() }}>
      {flexRender(cell.column.columnDef.cell, cell.getContext())}
    </td>
  )
}

const DraggableHeader = ({ header, table }: { header: any, table: any }) => {
  const { attributes, isDragging, listeners, setNodeRef, transform } = useSortable({
    id: header.column.id,
  })

  const style: CSSProperties = {
    opacity: isDragging ? 0.8 : 1,
    position: 'relative',
    transform: CSS.Translate.toString(transform),
    transition: 'transform 0.2s ease-in-out',
    whiteSpace: 'nowrap',
    width: header.column.getSize(),
    zIndex: isDragging ? 10 : undefined,
  }

  return (
    <th className="dt__th" ref={setNodeRef} style={style}>
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div {...attributes} {...listeners} style={{ cursor: 'grab', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {flexRender(header.column.columnDef.header, header.getContext())}
        </div>
        {header.column.getCanSort() && (
            <button type="button" className={`dt__sort-icon ${header.column.getIsSorted() ? 'is-sorted' : ''}`} onClick={header.column.getToggleSortingHandler()} title="Ordenar" aria-label="Ordenar coluna">
            {header.column.getIsSorted() === 'desc' ? <SortDownIcon /> : <SortUpIcon />}
            </button>
        )}
      </div>
      <div
        onMouseDown={header.getResizeHandler()}
        onTouchStart={header.getResizeHandler()}
        className={`dt__resizer ${header.column.getIsResizing() ? 'isResizing' : ''}`}
      />
    </th>
  )
}

const SortableCell = ({ cell }: { cell: any }) => {
  const { isDragging, setNodeRef, transform } = useSortable({
    id: cell.column.id,
  })

  const style: CSSProperties = {
    opacity: isDragging ? 0.8 : 1,
    position: 'relative',
    transform: CSS.Translate.toString(transform),
    transition: 'transform 0.2s ease-in-out',
    width: cell.column.getSize(),
    zIndex: isDragging ? 10 : undefined,
  }

  return (
    <td className="dt__td" ref={setNodeRef} style={style}>
      {flexRender(cell.column.columnDef.cell, cell.getContext())}
    </td>
  )
}

const EMPTY_ACTIONS: DataTableAction[] = []

function DataTable({
  headers,
  rows,
  onEdit,
  actions = EMPTY_ACTIONS,
  hasCheckbox = false,
  selectedIds,
  onSelectionChange,
  expandable = false,
  renderExpanded,
}: DataTableProps) {
  const [page, setPage] = useState<number | ''>(1)
  const [pageSize, setPageSize] = useState(10)
  const [containerWidth, setContainerWidth] = useState(0)
  const [isMeasured, setIsMeasured] = useState(true)
  const [internalSelected, setInternalSelected] = useState<Set<string>>(new Set())
  const selected = useMemo(() => {
    if (selectedIds !== undefined) return new Set(selectedIds)
    return internalSelected
  }, [selectedIds, internalSelected])
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const location = useLocation()
  const cacheKey = `aquisio_dt_v2_${location.pathname}`

  const initialCache = useMemo(() => {
    try {
      const stored = sessionStorage.getItem(cacheKey)
      if (stored) return JSON.parse(stored)
    } catch (e) { }
    return {}
  }, [cacheKey])

  const [sorting, setSorting] = useState<SortingState>(() => initialCache.sorting || [{ id: 'col-0', desc: true }])
  const [columnSizing, setColumnSizing] = useState<Record<string, number>>(() => initialCache.columnSizing || {})

  const containerRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const height = entry.contentRect.height
        const width = entry.contentRect.width
        if (height <= 0) continue

        setPageSize((prev) => {
          // Calculate rows that fit. 40px is the exact header height. 
          // We removed the 12px buffer because observing the container means no scrollbar feedback loop can occur!
          const calculated = Math.max(1, Math.floor((height - 40) / 44))
          return calculated !== prev ? calculated : prev
        })

        setContainerWidth((prev) => Math.abs(prev - width) > 10 ? width : prev)
        setIsMeasured(true)
      }
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [rows])

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = typeof page === 'number' ? page : 1
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const paginated = useMemo(() => {
    return isMeasured ? rows.slice((safePage - 1) * pageSize, safePage * pageSize) : []
  }, [isMeasured, rows, safePage, pageSize])

  function toggleRow(id: string) {
    const next = new Set(selected)
    next.has(id) ? next.delete(id) : next.add(id)
    if (selectedIds === undefined) {
      setInternalSelected(next)
    }
    onSelectionChange?.(Array.from(next))
  }

  function toggleAll() {
    let next: Set<string>
    if (selected.size === paginated.length) {
      next = new Set()
    } else {
      next = new Set(paginated.map((r) => r.id))
    }
    if (selectedIds === undefined) {
      setInternalSelected(next)
    }
    onSelectionChange?.(Array.from(next))
  }

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const columns = useMemo<ColumnDef<DataTableRow>[]>(() => {
    const cols: ColumnDef<DataTableRow>[] = []

    if (hasCheckbox) {
      cols.push({
        id: 'selection',
        header: () => (
          <input
            type="checkbox"
            className="dt__checkbox"
            checked={selected.size === paginated.length && paginated.length > 0}
            onChange={toggleAll}
            aria-label="Selecionar todos"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            className="dt__checkbox"
            checked={selected.has(row.original.id)}
            onChange={() => toggleRow(row.original.id)}
            aria-label="Selecionar linha"
          />
        ),
        size: 40,
      })
    }

    if (expandable) {
      cols.push({
        id: 'expand',
        header: () => null,
         cell: ({ row }) => (
           <button type="button" className="dt__action-btn" aria-expanded={expanded.has(row.original.id)} aria-label={expanded.has(row.original.id) ? 'Recolher detalhes' : 'Expandir detalhes'} onClick={() => toggleExpand(row.original.id)} style={{ opacity: 1, pointerEvents: 'auto', fontSize: 16 }}>
            {expanded.has(row.original.id) ? '▾' : '▸'}
          </button>
        ),
        size: 40,
      })
    }

    const hasActions = onEdit || actions.length > 0
    const actionCount = (actions.length + (onEdit ? 1 : 0))
    const actionsWidth = hasActions ? Math.max(64, actionCount * 40 + 16) : 0
    const dummyWidth = !hasActions ? 48 : 0
    const checkWidth = hasCheckbox ? 48 : 0
    const expandWidth = expandable ? 48 : 0

    const remainingWidth = Math.max(0, containerWidth - actionsWidth - dummyWidth - checkWidth - expandWidth - 2)
    // Mínimo de 120px: com 150px, listagens de 8 colunas (ordens de compra) escondiam a coluna
    // Status atrás da rolagem horizontal mesmo em telas de 1440px.
    const defaultColSize = containerWidth > 0 ? Math.max(120, Math.floor(remainingWidth / headers.length)) : 150

    headers.forEach((h, i) => {
      cols.push({
        id: `col-${i}`,
        accessorFn: (row) => {
          const cell = row.cells[i]
          if (isStatusCell(cell) || isLinkCell(cell)) {
            return cell.label
          }
          if (typeof cell === 'string' || typeof cell === 'number') {
            return cell
          }
          return ''
        },
        header: h,
        cell: ({ row }) => renderCellData(row.original.cells[i], i === 0 && !hasCheckbox && !expandable),
        size: defaultColSize,
      })
  })

  if (hasActions) {
    cols.push({
      id: 'actions',
      header: () => (
        <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end', paddingRight: '4px' }}>
           <button type="button" className="dt__reset-btn" onClick={resetTableConfig} title="Restaurar visualização da tabela" aria-label="Restaurar visualização da tabela">
            <img src={IconeApagar} alt="Apagar personalizações" className="dt__reset-icon" />
          </button>
        </div>
      ),
      size: actionsWidth,
      cell: ({ row }) => (
        <div className="dt__actions-wrap">
          {onEdit && (
            <button type="button" className="dt__action-btn" onClick={() => onEdit(row.original.id)} title="Editar">
              <img src={IconeEditar} alt="Editar" />
            </button>
          )}
          {actions.map((act, i) => (
            <button key={i} type="button" className="dt__action-btn" onClick={() => act.onClick(row.original.id)} title={act.title}>
              <img src={act.icon} alt={act.title} />
            </button>
          ))}
        </div>
      )
    })
  } else {
    cols.push({
      id: 'dummy_actions',
      header: () => (
        <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
             <button type="button" className="dt__reset-btn" onClick={resetTableConfig} title="Restaurar visualização da tabela" aria-label="Restaurar visualização da tabela">
            <img src={IconeApagar} alt="Apagar personalizações" className="dt__reset-icon" />
          </button>
        </div>
      ),
      cell: () => null,
      size: 48,
      enableResizing: false,
      enableSorting: false,
    })
  }

  return cols
}, [headers, hasCheckbox, expandable, onEdit, actions, selected, paginated, expanded, containerWidth])

const defaultColumnOrder = useMemo(() => columns.map(c => c.id!), [columns])

const [columnOrder, setColumnOrder] = useState<string[]>(defaultColumnOrder)

useEffect(() => {
  const defaultOrder = defaultColumnOrder
  const lockedBefore = defaultOrder.filter(id => id === 'selection' || id === 'expand')
  const lockedAfter = defaultOrder.filter(id => id === 'actions' || id === 'dummy_actions')
  const dataCols = defaultOrder.filter(id => !LOCKED_IDS.has(id))

  const cached = initialCache.columnOrder as string[] | undefined
  if (cached) {
    const cachedDataCols = cached.filter((id: string) => !LOCKED_IDS.has(id))
    // Only use cached order if it has exactly the same data columns
    const cachedSet = new Set(cachedDataCols)
    const dataSet = new Set(dataCols)
    const sameDataCols = cachedSet.size === dataSet.size && dataCols.every(id => cachedSet.has(id))
    if (sameDataCols) {
      // Rebuild: locked-before + cached-data-order + locked-after
      setColumnOrder([...lockedBefore, ...cachedDataCols, ...lockedAfter])
      return
    }
  }
  setColumnOrder(defaultOrder)
}, [defaultColumnOrder])

useEffect(() => {
  sessionStorage.setItem(cacheKey, JSON.stringify({
    columnOrder,
    sorting,
    columnSizing
  }))
}, [cacheKey, columnOrder, sorting, columnSizing])

function resetTableConfig() {
  setColumnOrder(columns.map(c => c.id!))
  setSorting([{ id: 'col-0', desc: true }])
  setColumnSizing({})
  sessionStorage.removeItem(cacheKey)
}

const table = useReactTable({
  data: paginated,
  columns,
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  onSortingChange: setSorting,
  onColumnSizingChange: setColumnSizing,
  state: { columnOrder, sorting, columnSizing },
  columnResizeMode: 'onChange',
})

const sensors = useSensors(
  useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
  useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  useSensor(KeyboardSensor, {})
)

const restrictToSortableArea: Modifier = ({ transform, activeNodeRect }) => {
  if (!activeNodeRect) return transform
  
  const table = document.querySelector('.dt__table')
  if (!table) return transform

  const scroll = document.querySelector('.dt__scroll')
  if (!scroll) return transform

  const checks = table.querySelectorAll('.dt__th--check')
  const actions = table.querySelectorAll('.dt__th--actions, .dt__th--dummy')
  
  const scrollRect = scroll.getBoundingClientRect()
  let minX = scrollRect.left
  let maxX = scrollRect.right
  
  if (checks.length > 0) {
    const lastCheck = checks[checks.length - 1]
    minX = Math.max(minX, lastCheck.getBoundingClientRect().right)
  }
  
  if (actions.length > 0) {
    const firstAction = actions[0]
    maxX = Math.min(maxX, firstAction.getBoundingClientRect().left)
  }
  
  const newTransform = { ...transform }
  
  if (minX !== -Infinity) {
    const minTranslate = minX - activeNodeRect.left
    if (newTransform.x < minTranslate) newTransform.x = minTranslate
  }
  
  if (maxX !== Infinity) {
    const maxTranslate = maxX - activeNodeRect.right
    if (newTransform.x > maxTranslate) newTransform.x = maxTranslate
  }
  
  return newTransform
}

function handleDragEnd(event: DragEndEvent) {
  const { active, over } = event
  if (!active || !over || active.id === over.id) return
  if (LOCKED_IDS.has(active.id as string)) return

  setColumnOrder((order) => {
    const oldIndex = order.indexOf(active.id as string)
    const newIndex = order.indexOf(over.id as string)
    if (oldIndex === -1 || newIndex === -1) return order
    const moved = arrayMove(order, oldIndex, newIndex)
    // Always enforce: locked-before | data-cols | locked-after
    const lockedBefore = moved.filter(id => id === 'selection' || id === 'expand')
    const dataCols = moved.filter(id => !LOCKED_IDS.has(id))
    const lockedAfter = moved.filter(id => id === 'actions' || id === 'dummy_actions')
    return [...lockedBefore, ...dataCols, ...lockedAfter]
  })
}

const sortableItems = useMemo(() => {
  return columnOrder.filter(id => !['actions', 'dummy_actions', 'selection', 'expand'].includes(id))
}, [columnOrder])

  return (
    <div className="dt__wrapper">
      <div className="dt__table-container" style={{ position: 'relative' }} ref={containerRef}>
        <div className="dt__scroll" ref={scrollRef}>
        <DndContext collisionDetection={closestCenter} modifiers={[restrictToHorizontalAxis, restrictToSortableArea]} onDragEnd={handleDragEnd} sensors={sensors}>
          <table className="dt__table" style={{ width: `max(100%, ${table.getTotalSize()}px)` }}>
            <thead>
              {table.getHeaderGroups().map(headerGroup => {
                const lockedBefore = headerGroup.headers.filter(h => h.column.id === 'selection' || h.column.id === 'expand')
                const sortable = headerGroup.headers.filter(h => !LOCKED_IDS.has(h.column.id))
                const lockedAfter = headerGroup.headers.filter(h => h.column.id === 'actions' || h.column.id === 'dummy_actions')
                return (
                  <tr key={headerGroup.id} className="dt__tr">
                    {lockedBefore.map(header => (
                      <LockedHeader key={header.id} header={header} />
                    ))}
                    <SortableContext items={sortableItems} strategy={horizontalListSortingStrategy}>
                      {sortable.map(header => (
                        <DraggableHeader key={header.id} header={header} table={table} />
                      ))}
                    </SortableContext>
                    {lockedAfter.map(header => (
                      <LockedHeader key={header.id} header={header} />
                    ))}
                  </tr>
                )
              })}
            </thead>
            <tbody>
              {!isMeasured ? null : paginated.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="dt__empty">Nenhum registro encontrado.</td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row, rIdx) => {
                  const lockedCellsBefore = row.getVisibleCells().filter(c => c.column.id === 'selection' || c.column.id === 'expand')
                  const sortableCells = row.getVisibleCells().filter(c => !LOCKED_IDS.has(c.column.id))
                  const lockedCellsAfter = row.getVisibleCells().filter(c => c.column.id === 'actions' || c.column.id === 'dummy_actions')
                  return (
                    <Fragment key={row.id}>
                      <tr className={`dt__tr${rIdx % 2 === 1 ? ' dt__tr--alt' : ''}`}>
                        {lockedCellsBefore.map(cell => (
                          <LockedCell key={cell.id} cell={cell} />
                        ))}
                        <SortableContext items={sortableItems} strategy={horizontalListSortingStrategy}>
                          {sortableCells.map(cell => (
                            <SortableCell key={cell.id} cell={cell} />
                          ))}
                        </SortableContext>
                        {lockedCellsAfter.map(cell => (
                          <LockedCell key={cell.id} cell={cell} />
                        ))}
                      </tr>
                    {expandable && expanded.has(row.original.id) && renderExpanded && (
                      <tr className="dt__tr--expanded">
                        <td colSpan={columns.length}>
                          <div className="dt__expanded-content">
                            {renderExpanded(row.original.id)}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </DndContext>
      </div>
      </div>

      <div className="dt__pagination">
        <div className="dt__page-nav">
          <button
            type="button"
            className="dt__pg-btn dt__pg-btn--nav"
            disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <span className="dt__pg-info">
            <input
              type="number"
              className="dt__pg-input"
              value={page}
              min={1}
              max={totalPages}
              onChange={(e) => {
                if (e.target.value === '') {
                  setPage('')
                } else {
                  const val = parseInt(e.target.value, 10)
                  if (!isNaN(val)) {
                    if (val > totalPages) setPage(totalPages)
                    else if (val < 1) setPage(1)
                    else setPage(val)
                  }
                }
              }}
            />
            de {totalPages}
          </span>
          <button
            type="button"
            className="dt__pg-btn dt__pg-btn--nav"
            disabled={safePage >= totalPages}
            onClick={() => setPage(safePage + 1)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </div>
      </div>
    </div>
    )
}

    export default DataTable
