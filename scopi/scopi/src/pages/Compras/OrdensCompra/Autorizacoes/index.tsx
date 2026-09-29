import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../../components/FilterPanel'
import ActionBar from '../../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../../components/DataTable'
import LookupModal from '../../../../components/LookupModal'
import { OrdensCompraService, OrdemCompra } from '../../../../services/mockServices'
import AutorizacaoModal from './components/AutorizacaoModal'

function OrdensCompraAutorizacoes() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<OrdemCompra[]>([])

  const loadData = () => {
    OrdensCompraService.list().then(setDbRows)
  }

  useEffect(() => {
    loadData()
  }, [])

  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [authOpen, setAuthOpen] = useState(false)
  const [selectedOC, setSelectedOC] = useState<OrdemCompra | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número da OC', placeholder: 'Ex: OC-2026-001' },
    {
      type: 'lookup',
      key: 'fornecedor',
      label: 'Fornecedor',
      placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'fornecedores', cb })
      },
    },
    { type: 'select', key: 'status', label: 'Status', options: [{ value: 'aberto', label: 'Aberto' }, { value: 'autorizado', label: 'Autorizado' }] },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const handleEdit = (id: string) => {
    const oc = dbRows.find(row => row.id === id)
    if (oc) {
      setSelectedOC(oc)
      setAuthOpen(true)
    }
  }

  const handleAprovar = async (id: string, obs: string) => {
    await OrdensCompraService.update(id, { status: 'Autorizado' as any })
    console.log('Aprovou OC com obs:', obs)
    loadData()
  }

  const handleRejeitar = async (id: string, obs: string) => {
    await OrdensCompraService.update(id, { status: 'Cancelada' as any })
    console.log('Rejeitou OC com obs:', obs)
    loadData()
  }

  const filtered = useMemo(() => {
    // Somente Emitida aparece na fila de autorização
    const allRowsAsDataTableRow: DataTableRow[] = dbRows
      .filter(oc => oc.status === 'Aberto')
      .map(oc => {
      return {
        id: oc.id,
        cells: [
          { type: 'link', label: oc.codigo, onClick: () => handleEdit(oc.id) },
          oc.fornecedor,
          oc.fornecedorCodigo || '—',
          oc.data,
          oc.valor,
          { type: 'status', label: oc.status, variant: 'warning' }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0])
      const forn = String(row.cells[1])

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.fornecedor && !forn.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Autorização de Ordens de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar primaryLabel="" onPrimary={() => {}} secondaryLabel="Exportar" onSecondary={() => {}} count={filtered.length} />
      <DataTable headers={['Nº Ordem', 'Fornecedor', 'Cód. Fornecedor', 'Data', 'Valor Total', 'Status']} rows={filtered} onEdit={handleEdit} />

      {/* Global Lookup */}
      {lookupState.open && (
        <LookupModal
          isOpen={lookupState.open}
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display) => {
            lookupState.cb?.(id, display)
            setLookupState({ ...lookupState, open: false })
          }}
          entity={lookupState.entity as any}
        />
      )}

      {/* Auth Modal */}
      <AutorizacaoModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        ordem={selectedOC}
        onAprovar={handleAprovar}
        onRejeitar={handleRejeitar}
      />
    </div>
  )
}

export default OrdensCompraAutorizacoes
