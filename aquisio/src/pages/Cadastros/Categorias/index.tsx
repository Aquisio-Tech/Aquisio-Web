import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { CategoriasService } from '../../../services/apiServices'
import { mapCategoriaToView, mapCategoriaFormToPayload, type CategoriaView as Categoria } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Código', 'Nome', 'Produtos Vinculados', 'Status']

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function Categorias() {
  const [filters, setFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [dbRows, setDbRows] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await CategoriasService.list()
      setDbRows(items.map((c, i) => mapCategoriaToView(c, i)))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar categorias.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Modals state
  const [searchParams, setSearchParams] = useSearchParams()
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedCat, setSelectedCat] = useState<Categoria | null>(null)

  useEffect(() => {
    const openId = searchParams.get('open')
    const novo = searchParams.get('novo')
    if (novo === '1') {
      setCadastroOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    } else if (openId && dbRows.length > 0) {
      const c = dbRows.find((row) => row.id === openId)
      if (c) {
        setSelectedCat(c)
        setEdicaoOpen(true)
      }
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, dbRows, setSearchParams])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: CAT001' },
    { type: 'text', key: 'nome', label: 'Nome da Categoria', placeholder: 'Nome da categoria...' },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = (c: Categoria) => {
    setSelectedCat(c)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const c = dbRows.find(row => row.id === id)
    if (c) {
      setSelectedCat(c)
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
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(cat => ({
      id: cat.id,
      cells: [
        { type: 'link', label: cat.codigo, onClick: () => handleView(cat) },
        cat.nome,
        cat.produtosVinculados ?? 0,
        { type: 'status', label: cat.status, variant: cat.status === 'Ativo' ? 'success' : 'neutral' }
      ]
    }))

    return allRowsAsDataTableRow.filter((row) => {
      const cod = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const nome = String(row.cells[1])
      const status = typeof row.cells[3] === 'object' && row.cells[3] !== null && 'label' in row.cells[3] ? row.cells[3].label : String(row.cells[3] ?? '')

      if (filters.codigo && !cod.toLowerCase().includes(filters.codigo.toLowerCase())) return false
      if (filters.nome && !nome.toLowerCase().includes(filters.nome.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Categorias" />
      <FilterPanel fields={filterFields} defaultValues={{ status: 'ativo' }} onChange={setFilters} onClear={() => setFilters({ status: 'ativo' })} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Cadastrar Categoria"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('categorias.xlsx', CABECALHO, filtered, 'Categorias')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as categorias: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Código', 'Nome', 'Produtos Vinculados', 'Status']} rows={filtered} onEdit={handleEdit} />

      {/* Global Lookup inside the page for both the filter and the forms */}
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
          await CategoriasService.create(mapCategoriaFormToPayload(data))
          loadData()
        }}
      />

      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        categoria={selectedCat}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await CategoriasService.update(id, mapCategoriaFormToPayload(data))
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        categoria={selectedCat}
        onShowHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedCat && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico de Categoria - ${selectedCat.codigo}`}
          entity="Categorias"
          entityId={selectedCat.id}
        />
      )}
    </div>
  )
}

export default Categorias
