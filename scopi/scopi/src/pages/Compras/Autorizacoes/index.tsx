import { useState, useMemo } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'

import { OrdensCompraService, OrdemCompra } from '../../../services/mockServices'

const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto' },
  { value: 'autorizado', label: 'Autorizado' },
]

function ComprasAutorizacoes() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<OrdemCompra[]>([])

  useMemo(() => {
    OrdensCompraService.list().then(setDbRows)
  }, [])
  const [lookupOpen, setLookupOpen] = useState(false)
  const [lookupCb, setLookupCb] = useState<((v: string, d: string) => void) | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: OC-2026-088' },
    {
      type: 'lookup',
      key: 'fornecedor',
      label: 'Fornecedor',
      placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => {
        setLookupCb(() => cb)
        setLookupOpen(true)
      },
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows
      .filter(oc => oc.status === 'Aberto' || oc.status === 'Autorizado')
      .map(oc => {
      let variant: any = 'neutral'
      if (oc.status === 'Aberto') variant = 'warning'
      if (oc.status === 'Autorizado') variant = 'info'

      return {
        id: oc.id,
        cells: [
          { type: 'link', label: oc.codigo, onClick: () => {} },
          oc.fornecedor,
          oc.data,
          oc.valor,
          { type: 'status', label: oc.status, variant }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0])
      const forn = String(row.cells[1])
      const status = typeof row.cells[4] === 'object' && 'label' in row.cells[4] ? row.cells[4].label : String(row.cells[4])

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.fornecedor && !forn.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().includes(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters])

  return (
    <div className="page-container">
      <PageHeader title="Autorizações de Ordens de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar primaryLabel="Autorizar Selecionadas" onPrimary={() => {}} secondaryLabel="Exportar" onSecondary={() => {}} count={filtered.length} />
      <DataTable headers={['Número', 'Fornecedor', 'Emissão', 'Valor Total', 'Status']} rows={filtered} hasCheckbox />
      <LookupModal
        title="Buscar Fornecedor"
        entity="fornecedores"
        isOpen={lookupOpen}
        onClose={() => setLookupOpen(false)}
        onSelect={(id, display) => {
          lookupCb?.(id, display)
          setLookupOpen(false)
        }}
      />
    </div>
  )
}

export default ComprasAutorizacoes
