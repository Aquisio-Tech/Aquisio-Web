import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry';
import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { ProdutosService } from '../../../services/apiServices'
import { mapProdutoToView, mapProdutoFormToPayload, type ProdutoView as Produto } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Código', 'Descrição', 'Categoria', 'Unidade', 'NCM', 'Status']

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function Produtos() {
  const [filters, setFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [dbRows, setDbRows] = useState<Produto[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await ProdutosService.list()
      setDbRows(items.map(mapProdutoToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar produtos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Modals state
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [searchParams, setSearchParams] = useSearchParams()
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedProd, setSelectedProd] = useState<Produto | null>(null)

  useEffect(() => {
    const openId = searchParams.get('open')
    const novo = searchParams.get('novo')
    if (novo === '1') {
      setCadastroOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    } else if (openId && dbRows.length > 0) {
      const p = dbRows.find((row) => row.id === openId)
      if (p) {
        setSelectedProd(p)
        setEdicaoOpen(true)
      }
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, dbRows, setSearchParams])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: PRD001' },
    { type: 'text', key: 'descricao', label: 'Descrição', placeholder: 'Descrição do produto...' },
    {
      type: 'lookup', lookupEntity: 'categorias',
      key: 'categoria',
      label: 'Categoria',
      placeholder: 'Buscar categoria...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'categorias', cb })
      },
    },
    { type: 'text', key: 'ncm', label: 'NCM', placeholder: 'NCM...' },
    {
      type: 'select',
      key: 'pendencia',
      label: 'Qualidade do Cadastro',
      options: [
        { value: 'sem_categoria', label: 'Sem Categoria' },
        { value: 'sem_fiscal', label: 'Sem Dados Fiscais' },
        { value: 'sem_unidade', label: 'Sem Unidade Principal' },
      ],
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = (p: Produto) => {
    setSelectedProd(p)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const p = dbRows.find(row => row.id === id)
    if (p) {
      setSelectedProd(p)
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
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(p => ({
      id: p.id,
      cells: [
        { type: 'link', label: p.codigo, onClick: () => handleView(p) },
        p.descricao || '-',
        p.categoria || '-',
        p.unidade || '-',
        p.ncm || '-',
        { type: 'status', label: p.status, variant: p.status === 'Ativo' ? 'success' : 'neutral' }
      ]
    }))

    return allRowsAsDataTableRow.filter((row) => {
      const cod = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const desc = String(row.cells[1])
      const cat = String(row.cells[2])
      const ncm = String(row.cells[4])
      const status = typeof row.cells[5] === 'object' && row.cells[5] !== null && 'label' in row.cells[5] ? row.cells[5].label : String(row.cells[5] ?? '')

      if (filters.codigo && !cod.toLowerCase().includes(filters.codigo.toLowerCase())) return false
      if (filters.descricao && !desc.toLowerCase().includes(filters.descricao.toLowerCase())) return false
      const categoriaDisplays = resolveLookupDisplays('categorias', filters.categoria);
      if (filters.categoria && !categoriaDisplays.some(d => cat.toLowerCase().includes(d)) && !cat.toLowerCase().includes(filters.categoria.toLowerCase())) return false
      if (filters.ncm && !ncm.toLowerCase().includes(filters.ncm.toLowerCase())) return false
      if (filters.pendencia === 'sem_categoria' && cat !== '-' && cat !== '—' && cat.trim() !== '') return false
      if (filters.pendencia === 'sem_fiscal' && ncm !== '-' && ncm !== '—' && ncm.trim() !== '') return false
      if (filters.pendencia === 'sem_unidade') {
        const prodObj = dbRows.find((p) => p.id === row.id)
        if (prodObj && prodObj.unidade && prodObj.unidade !== '-' && prodObj.unidade !== '—') return false
      }
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Produtos / Serviços" />
      <FilterPanel fields={filterFields} defaultValues={{ status: 'ativo' }} onChange={setFilters} onClear={() => setFilters({ status: 'ativo' })} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Cadastrar Produto"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('produtos.xlsx', CABECALHO, filtered, 'Produtos')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar os produtos: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Código', 'Descrição', 'Categoria', 'Unidade', 'NCM', 'Status']} rows={filtered} onEdit={handleEdit} />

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
          await ProdutosService.create(mapProdutoFormToPayload(data))
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        produto={selectedProd}
        onOpenLookup={handleOpenLookup}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await ProdutosService.update(id, mapProdutoFormToPayload(data))
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        produto={selectedProd}
        onShowHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedProd && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico de Produto - ${selectedProd.codigo}`}
          entity="Produtos"
          entityId={selectedProd.id}
        />
      )}
    </div>
  )
}

export default Produtos
