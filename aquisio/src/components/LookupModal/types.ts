export type LookupRow = {
  id: string
  display: string
  cells: string[]
  data?: Record<string, any>
}

export type LookupFilterField = {
  key: string
  label: string
  type: 'text' | 'select' | 'lookup'
  placeholder?: string
  options?: { label: string; value: string }[]
  nestedEntity?: string
  nestedTitle?: string
}

export type LookupEntityConfig = {
  entityKey: string
  title: string
  headers: string[]
  searchPlaceholder?: string
  filters: LookupFilterField[]
  rows: LookupRow[]
  filterFn?: (rows: LookupRow[], term: string, filterValues: Record<string, string>) => LookupRow[]
  loadRows?: () => Promise<LookupRow[]>
}

export type SearchFrame = {
  entityKey: string
  title: string
  headers: string[]
  searchPlaceholder: string
  filters: LookupFilterField[]
  rows: LookupRow[]
  query: string
  filterValues: Record<string, string>
  targetParentFilterKey?: string
  parentTitle?: string
}

export type LookupModalProps = {
  isOpen: boolean
  onClose: () => void
  onSelect: (id: string, display: string, row?: LookupRow) => void
  onSelectMulti?: (items: { id: string; display: string; data?: any }[]) => void
  isMultiSelect?: boolean
  initialSelectedItems?: { id: string; display: string; data?: any }[]
  initialFilterValues?: Record<string, string>
  lockedRowFilter?: (row: LookupRow) => boolean
  lockedFilterNotice?: string
  
  // Entity identifier (e.g. 'produtos', 'departamentos', 'fornecedores', 'usuarios', etc.)
  entity?: string
  
  // Custom properties (for backward compatibility)
  title?: string
  headers?: string[]
  rows?: LookupRow[]
  searchPlaceholder?: string
}
