import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry'
import HistoryModal from '../../../components/HistoryModal'
import { SolicitacoesService } from '../../../services/apiServices'
import { mapSolicitacaoToView, mapSolicitacaoFormToPayload, type SolicitacaoView as Solicitacao } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import SolicitacaoItensTabelaModal from './components/SolicitacaoItensTabelaModal'
import { exportarCsv } from '../../../utils/exportarCsv'

const CABECALHO = ['Número', 'Departamento', 'Solicitante', 'Itens', 'Data', 'Status']

const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto' },
  { value: 'autorizado', label: 'Autorizado' },
  { value: 'concluído', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' },
]

function SolicitacoesListagem() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<Solicitacao[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await SolicitacoesService.list()
      setDbRows(items.map(mapSolicitacaoToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar solicitações.')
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
  const [itensModalOpen, setItensModalOpen] = useState(false)
  const [selectedSolForItens, setSelectedSolForItens] = useState<Solicitacao | null>(null)
  const [selectedSol, setSelectedSol] = useState<Solicitacao | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: SOL-2026-001' },
    {
      type: 'lookup', lookupEntity: 'departamentos',
      key: 'departamento',
      label: 'Departamento',
      placeholder: 'Buscar departamento...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'departamentos', cb })
      },
    },
    { type: 'text', key: 'solicitante', label: 'Solicitante', placeholder: 'Nome do solicitante...' },
    { type: 'date', key: 'dataInicio', label: 'Data Início' },
    { type: 'date', key: 'dataFim', label: 'Data Fim' },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = async (s: Solicitacao) => {
    try {
      const full = await SolicitacoesService.getById(s.id)
      setSelectedSol(mapSolicitacaoToView(full))
    } catch {
      setSelectedSol(s)
    }
    setViewOpen(true)
  }

  const handleEdit = async (id: string) => {
    try {
      const full = await SolicitacoesService.getById(id)
      setSelectedSol(mapSolicitacaoToView(full))
    } catch {
      const s = dbRows.find(row => row.id === id)
      if (s) setSelectedSol(s)
    }
    setEdicaoOpen(true)
  }

  const handleShowHistory = () => {
    setViewOpen(false)
    setHistoryOpen(true)
  }

  const handleOpenItens = (id: string) => {
    const sol = dbRows.find(row => row.id === id)
    if (sol) {
      setSelectedSolForItens(sol)
      setItensModalOpen(true)
    }
  }

  const handleSaveItensForSol = async (updatedItems: any[]) => {
    if (!selectedSolForItens) return
    await SolicitacoesService.update(selectedSolForItens.id, {
      itens: updatedItems,
    })
    await loadData()
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(sol => {
      let variant: any = 'neutral'
      if (sol.status === 'Aberto') variant = 'warning'
      if (sol.status === 'Autorizado') variant = 'info'
      if (sol.status === 'Concluído') variant = 'success'
      if (sol.status === 'Cancelado') variant = 'error'

      const itensCount = sol.itens?.length || 0

      return {
        id: sol.id,
        cells: [
          { type: 'link', label: sol.codigo, onClick: () => handleView(sol) },
          sol.departamento,
          sol.solicitante,
          { type: 'link', label: `${itensCount} item(ns)`, onClick: () => handleOpenItens(sol.id) },
          sol.data,
          { type: 'status', label: sol.status, variant }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const depto = String(row.cells[1])
      const solic = String(row.cells[2])
      const status = typeof row.cells[5] === 'object' && row.cells[5] !== null && 'label' in row.cells[5] ? row.cells[5].label : String(row.cells[5] ?? '')

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.departamento) {
        const deptoDisplays = resolveLookupDisplays('departamentos', filters.departamento)
        if (!deptoDisplays.some((d) => depto.toLowerCase().includes(d))) return false
      }
      if (filters.solicitante) {
        const solicDisplays = resolveLookupDisplays('usuarios', filters.solicitante)
        if (!solicDisplays.some((s) => solic.toLowerCase().includes(s))) return false
      }
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Solicitações de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Nova Solicitação"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => exportarCsv('solicitacoes.csv', CABECALHO, filtered)}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as solicitações: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Número', 'Departamento', 'Solicitante', 'Itens', 'Data', 'Status']} rows={filtered} onEdit={handleEdit} />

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
          await SolicitacoesService.create(mapSolicitacaoFormToPayload(data))
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        solicitacao={selectedSol}
        onOpenLookup={handleOpenLookup}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await SolicitacoesService.update(id, mapSolicitacaoFormToPayload(data))
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        solicitacao={selectedSol}
        onShowHistory={handleShowHistory}
      />

      {/* Itens da Solicitação Modal */}
      {itensModalOpen && selectedSolForItens && (
        <SolicitacaoItensTabelaModal
          isOpen={itensModalOpen}
          onClose={() => { setItensModalOpen(false); setSelectedSolForItens(null) }}
          itens={selectedSolForItens.itens || []}
          onSaveItem={handleSaveItensForSol}
          onOpenLookup={handleOpenLookup}
          onHistory={() => { setSelectedSol(selectedSolForItens); setHistoryOpen(true); }}
        />
      )}

      {/* History Modal */}
      {historyOpen && selectedSol && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico da Solicitação - ${selectedSol.codigo}`}
          entity="Solicitacoes"
          entityId={selectedSol.id}
        />
      )}
    </div>
  )
}

export default SolicitacoesListagem
