import { resolveLookupDisplays } from '../../../../components/LookupModal/entityRegistry';
import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../../components/FilterPanel'
import ActionBar from '../../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../../components/DataTable'
import LookupModal from '../../../../components/LookupModal'
import HistoryModal from '../../../../components/HistoryModal'
import { OrdensCompraService } from '../../../../services/apiServices'
import { mapOrdemCompraToView, type OrdemCompraView as OrdemCompra } from '../../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'

const STATUS_OPTIONS = [
  { value: 'emitida', label: 'Emitida' },
  { value: 'aprovada', label: 'Aprovada' },
  { value: 'enviada', label: 'Enviada' },
  { value: 'entregue', label: 'Entregue' },
  { value: 'cancelada', label: 'Cancelada' },
]

function OrdensCompraListagem() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<OrdemCompra[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await OrdensCompraService.list()
      setDbRows(items.map(mapOrdemCompraToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar ordens de compra.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Modals state
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedOC, setSelectedOC] = useState<OrdemCompra | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número da OC', placeholder: 'Ex: OC-2026-001' },
    {
      type: 'lookup', lookupEntity: 'fornecedores',
      key: 'fornecedor',
      label: 'Fornecedor',
      placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'fornecedores', cb })
      },
    },
    {
      type: 'lookup', lookupEntity: 'cotacoes',
      key: 'cotacao',
      label: 'Cotação',
      placeholder: 'Buscar cotação...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'cotacoes', cb })
      },
    },
    {
      type: 'lookup', lookupEntity: 'compradores', key: 'comprador', label: 'Comprador', placeholder: 'Buscar comprador...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'compradores', cb })
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const handleView = (oc: OrdemCompra) => {
    setSelectedOC(oc)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const oc = dbRows.find(row => row.id === id)
    if (oc) {
      setSelectedOC(oc)
      setEdicaoOpen(true)
    }
  }

  const handleShowHistory = () => {
    setViewOpen(false)
    setHistoryOpen(true)
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(oc => {
      let variant: any = 'neutral'
      if (oc.status === 'Aberto') variant = 'warning'
      if (oc.status === 'Autorizado' || oc.status === 'Enviado' || oc.status === 'Parcialmente Atendido') variant = 'info'
      if (oc.status === 'Concluído') variant = 'success'
      if (oc.status === 'Cancelado') variant = 'error'

      return {
        id: oc.id,
        cells: [
          { type: 'link', label: oc.codigo, onClick: () => handleView(oc) },
          oc.comprador || '—',
          oc.fornecedor,
          oc.fornecedorCodigo || '—',
          oc.data,
          oc.valor,
          { type: 'status', label: oc.status, variant }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0])
      const comprador = String(row.cells[1])
      const forn = String(row.cells[2])
      const status = typeof row.cells[6] === 'object' && 'label' in row.cells[6] ? row.cells[6].label : String(row.cells[6])

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.comprador) {
        const compradorDisplays = resolveLookupDisplays('compradores', filters.comprador);
        if (!compradorDisplays.some(d => comprador.toLowerCase().includes(d)) && !comprador.toLowerCase().includes(filters.comprador.toLowerCase())) return false;
      }
      const fornecedorDisplays = resolveLookupDisplays('fornecedores', filters.fornecedor);
      if (filters.fornecedor && !fornecedorDisplays.some(d => forn.toLowerCase().includes(d)) && !forn.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Ordens de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar onReload={loadData} primaryLabel="Nova OC" onPrimary={() => setCadastroOpen(true)} secondaryLabel="Exportar" onSecondary={() => {}} count={filtered.length} />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as ordens de compra: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Nº Ordem', 'Comprador Responsável', 'Fornecedor', 'Cód. Fornecedor', 'Data', 'Valor Total', 'Status']} rows={filtered} onEdit={handleEdit} />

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

      {/* Cadastro Modal */}
      <CadastroModal
        isOpen={cadastroOpen}
        onClose={() => setCadastroOpen(false)}
        onOpenLookup={handleOpenLookup}
        onSave={async (data) => {
          await OrdensCompraService.create(data)
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        ordem={selectedOC}
        onOpenLookup={handleOpenLookup}
        onSave={async (id, data) => {
          await OrdensCompraService.update(id, data)
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        ordem={selectedOC}
        onShowHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedOC && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico - ${selectedOC.codigo}`}
          entity="OrdensCompra"
          entityId={selectedOC.id}
        />
      )}
    </div>
  )
}

export default OrdensCompraListagem
