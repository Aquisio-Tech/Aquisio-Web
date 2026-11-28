import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import HistoryModal from '../../../components/HistoryModal'
import { UnidadesMedidaService } from '../../../services/apiServices'
import { mapUnidadeToView, mapUnidadeFormToPayload, type UnidadeMedidaView as UnidadeMedida } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Código', 'Sigla', 'Descrição', 'Status']

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function UnidadesMedida() {
  const [filters, setFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [dbRows, setDbRows] = useState<UnidadeMedida[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await UnidadesMedidaService.list()
      setDbRows(items.map((u, i) => mapUnidadeToView(u, i)))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar unidades de medida.')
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
  const [selectedUnidade, setSelectedUnidade] = useState<UnidadeMedida | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: UM001' },
    { type: 'text', key: 'sigla', label: 'Sigla', placeholder: 'Ex: UN' },
    { type: 'text', key: 'descricao', label: 'Descrição', placeholder: 'Descrição da unidade...' },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = (u: UnidadeMedida) => {
    setSelectedUnidade(u)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const u = dbRows.find(row => row.id === id)
    if (u) {
      setSelectedUnidade(u)
      setEdicaoOpen(true)
    }
  }

  const handleShowHistory = () => {
    setViewOpen(false)
    setHistoryOpen(true)
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(u => ({
      id: u.id,
      cells: [
        { type: 'link', label: u.codigo || '-', onClick: () => handleView(u) },
        u.sigla || '-',
        u.descricao || '-',
        { type: 'status', label: u.status, variant: u.status === 'Ativo' ? 'success' : 'neutral' }
      ]
    }))

    return allRowsAsDataTableRow.filter((row) => {
      const codigo = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const sigla = String(row.cells[1])
      const desc = String(row.cells[2])
      const status = typeof row.cells[3] === 'object' && row.cells[3] !== null && 'label' in row.cells[3] ? row.cells[3].label : String(row.cells[3] ?? '')

      if (filters.codigo && !codigo.toLowerCase().includes(filters.codigo.toLowerCase())) return false
      if (filters.sigla && !sigla.toLowerCase().includes(filters.sigla.toLowerCase())) return false
      if (filters.descricao && !desc.toLowerCase().includes(filters.descricao.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Unidades de Medida" />
      <FilterPanel fields={filterFields} defaultValues={{ status: 'ativo' }} onChange={setFilters} onClear={() => setFilters({ status: 'ativo' })} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Cadastrar Unidade"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('unidades-de-medida.xlsx', CABECALHO, filtered, 'Unidades')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as unidades: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Código', 'Sigla', 'Descrição', 'Status']} rows={filtered} onEdit={handleEdit} />

      {/* Cadastro Modal */}
      <CadastroModal
        isOpen={cadastroOpen}
        onClose={() => setCadastroOpen(false)}
        onSave={async (data) => {
          await UnidadesMedidaService.create(mapUnidadeFormToPayload(data))
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        unidade={selectedUnidade}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await UnidadesMedidaService.update(id, mapUnidadeFormToPayload(data))
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        unidade={selectedUnidade}
        onShowHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedUnidade && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico de Unidade de Medida - ${selectedUnidade.sigla}`}
          entity="UnidadesMedida"
          entityId={selectedUnidade.id}
        />
      )}
    </div>
  )
}

export default UnidadesMedida
