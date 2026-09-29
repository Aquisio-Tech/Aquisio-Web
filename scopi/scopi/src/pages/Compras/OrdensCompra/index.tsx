import { useState, useMemo } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow, DataTableAction } from '../../../components/DataTable'
import LookupModal, { LookupRow } from '../../../components/LookupModal'
import IconePDF from '../../../assets/iconePDF.svg'
import IconeEmail from '../../../assets/iconeEmail.svg'
import CadastroModal from './Listagem/components/CadastroModal'
import EdicaoModal from './Listagem/components/EdicaoModal'
import VisualizacaoModal from './Listagem/components/VisualizacaoModal'

const FORNECEDOR_LOOKUP: LookupRow[] = [
  { id: 'F-001', display: 'F-001 - Fornecedor Alpha Ltda', cells: ['F-001', 'Fornecedor Alpha Ltda'] },
  { id: 'F-002', display: 'F-002 - Fornecedor Beta S/A', cells: ['F-002', 'Fornecedor Beta S/A'] },
]

const COT_LOOKUP: LookupRow[] = [
  { id: 'COT-041', display: 'COT-2026-041', cells: ['COT-2026-041', 'Aberta'] },
  { id: 'COT-040', display: 'COT-2026-040', cells: ['COT-2026-040', 'Concluída'] },
]

import { OrdensCompraService, OrdemCompra } from '../../../services/mockServices'

const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto' },
  { value: 'autorizado', label: 'Autorizado' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'parcialmente atendido', label: 'Parcialmente Atendido' },
  { value: 'concluído', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' },
]

function OrdensCompra() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<OrdemCompra[]>([])

  useMemo(() => {
    OrdensCompraService.list().then(setDbRows)
  }, [])
  const [lookupState, setLookupState] = useState<{ open: boolean, type: string, cb: any }>({ open: false, type: '', cb: null })
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [selectedOc, setSelectedOc] = useState<OrdemCompra | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: OC-2026-001' },
    {
      type: 'lookup', key: 'fornecedor', label: 'Fornecedor', placeholder: 'Buscar fornecedor...',
      onLookup: (_val, cb) => setLookupState({ open: true, type: 'fornecedor', cb })
    },
    {
      type: 'lookup', key: 'cotacao', label: 'Cotação', placeholder: 'Buscar cotação...',
      onLookup: (_val, cb) => setLookupState({ open: true, type: 'cotacao', cb })
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(oc => {
      let variant: any = 'neutral'
      if (oc.status === 'Aberto' || oc.status === 'Parcialmente Atendido') variant = 'warning'
      if (oc.status === 'Autorizado' || oc.status === 'Enviado') variant = 'info'
      if (oc.status === 'Concluído') variant = 'success'
      if (oc.status === 'Cancelado') variant = 'error'

      return {
        id: oc.id,
        cells: [
          { type: 'link', label: oc.codigo, onClick: () => { setSelectedOc(oc); setViewOpen(true) } },
          oc.fornecedor,
          oc.fornecedorCodigo,
          oc.data,
          oc.valor,
          { type: 'status', label: oc.status, variant }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0])
      const forn = String(row.cells[1])
      const status = typeof row.cells[5] === 'object' && 'label' in row.cells[5] ? row.cells[5].label : String(row.cells[5])

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.fornecedor && !forn.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().includes(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters])

  return (
    <div className="page-container">
      <PageHeader title="Ordens de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar primaryLabel="Emitir Ordem" onPrimary={() => setCadastroOpen(true)} secondaryLabel="Exportar" onSecondary={() => {}} count={filtered.length} />
      <DataTable
        headers={['Número', 'Fornecedor', 'Cód. Fornecedor', 'Emissão', 'Valor Total', 'Status']}
        rows={filtered}
        onEdit={(id) => {
          const oc = dbRows.find(o => o.id === id)
          if (oc) {
            setSelectedOc(oc)
            setEdicaoOpen(true)
          }
        }}
        actions={[
          {
            icon: IconePDF,
            title: 'Imprimir PDF',
            onClick: (id) => console.log('Print PDF', id),
          },
          {
            icon: IconeEmail,
            title: 'Enviar por E-mail',
            onClick: (id) => console.log('Send Email', id),
          }
        ]}
      />
      <LookupModal
        title={lookupState.type === 'fornecedor' ? 'Buscar Fornecedor' : 'Buscar Cotação'}
        headers={lookupState.type === 'fornecedor' ? ['Código', 'Nome'] : ['Cotação', 'Status']}
        rows={lookupState.type === 'fornecedor' ? FORNECEDOR_LOOKUP : COT_LOOKUP}
        isOpen={lookupState.open}
        onClose={() => setLookupState(s => ({ ...s, open: false }))}
        onSelect={(id, display) => { lookupState.cb?.(id, display); setLookupState(s => ({ ...s, open: false })) }}
      />
      
      <CadastroModal
        isOpen={cadastroOpen}
        onClose={() => setCadastroOpen(false)}
        onSave={async () => {
          setCadastroOpen(false)
          OrdensCompraService.list().then(setDbRows)
        }}
        onOpenLookup={(entity, cb) => setLookupState({ open: true, type: entity, cb })}
      />

      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => { setEdicaoOpen(false); setSelectedOc(null) }}
        ordem={selectedOc}
        onSave={async () => {
          setEdicaoOpen(false)
          OrdensCompraService.list().then(setDbRows)
        }}
        onOpenLookup={(entity, cb) => setLookupState({ open: true, type: entity, cb })}
      />

      <VisualizacaoModal onShowHistory={() => {}}
        isOpen={viewOpen}
        onClose={() => { setViewOpen(false); setSelectedOc(null) }}
        ordem={selectedOc}
      />
    </div>
  )
}

export default OrdensCompra
