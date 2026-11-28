import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import HistoryModal from '../../../components/HistoryModal'
import { CondicoesPagamentoService } from '../../../services/apiServices'
import { mapCondicaoToView, mapCondicaoFormToPayload, type CondicaoPagamentoView as CondicaoPagamento } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Código', 'Descrição', 'Parcelas', 'Dias', 'Status']

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function CondicoesPagamento() {
  const [filters, setFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [dbRows, setDbRows] = useState<CondicaoPagamento[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await CondicoesPagamentoService.list()
      setDbRows(items.map(mapCondicaoToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar condições de pagamento.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Modals state
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedCondicao, setSelectedCondicao] = useState<CondicaoPagamento | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: CP001' },
    { type: 'text', key: 'descricao', label: 'Descrição', placeholder: 'Descrição da condição...' },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = (c: CondicaoPagamento) => {
    setSelectedCondicao(c)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const c = dbRows.find(row => row.id === id)
    if (c) {
      setSelectedCondicao(c)
      setEdicaoOpen(true)
    }
  }

  const handleShowHistory = () => {
    setViewOpen(false)
    setHistoryOpen(true)
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(c => ({
      id: c.id,
      cells: [
        { type: 'link', label: c.codigo, onClick: () => handleView(c) },
        c.descricao,
        c.qtdParcelas ?? 0,
        c.diasParcelas || '-',
        { type: 'status', label: c.status, variant: c.status === 'Ativo' ? 'success' : 'neutral' }
      ]
    }))

    return allRowsAsDataTableRow.filter((row) => {
      const cod = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const desc = String(row.cells[1])
      const status = typeof row.cells[4] === 'object' && row.cells[4] !== null && 'label' in row.cells[4] ? row.cells[4].label : String(row.cells[4] ?? '')

      if (filters.codigo && !cod.toLowerCase().includes(filters.codigo.toLowerCase())) return false
      if (filters.descricao && !desc.toLowerCase().includes(filters.descricao.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Condições de Pagamento" />
      <FilterPanel fields={filterFields} defaultValues={{ status: 'ativo' }} onChange={setFilters} onClear={() => setFilters({ status: 'ativo' })} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Cadastrar Condição"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('condicoes-de-pagamento.xlsx', CABECALHO, filtered, 'Condições')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as condições: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Código', 'Descrição', 'Parcelas', 'Dias', 'Status']} rows={filtered} onEdit={handleEdit} />

      {/* Cadastro Modal */}
      <CadastroModal
        isOpen={cadastroOpen}
        onClose={() => setCadastroOpen(false)}
        onSave={async (data) => {
          await CondicoesPagamentoService.create(mapCondicaoFormToPayload(data))
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        condicao={selectedCondicao}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await CondicoesPagamentoService.update(id, mapCondicaoFormToPayload(data))
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        condicao={selectedCondicao}
        onShowHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedCondicao && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico de Condição de Pagamento - ${selectedCondicao.codigo}`}
          entity="CondicoesPagamento"
          entityId={selectedCondicao.id}
        />
      )}
    </div>
  )
}

export default CondicoesPagamento
