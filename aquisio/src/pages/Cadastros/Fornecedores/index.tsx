import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry';
import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { FornecedoresService } from '../../../services/apiServices'
import { mapFornecedorToView, mapFornecedorFormToPayload, type FornecedorView as Fornecedor } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import { onlyDigits, maskCpfCnpj } from '../../../utils/masks'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Código', 'CNPJ / CPF', 'Razão Social', 'Nome Fantasia', 'Cidade/UF', 'Categorias', 'Status']

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function Fornecedores() {
  const [filters, setFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [dbRows, setDbRows] = useState<Fornecedor[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await FornecedoresService.list()
      setDbRows(items.map(mapFornecedorToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar fornecedores.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Modals state
  const [lookupState, setLookupState] = useState<{
    open: boolean;
    entity: string;
    cb?: (id: string, display: string) => void;
    multiCb?: (items: any[]) => void;
    isMulti?: boolean;
    selectedItems?: {id: string, display: string}[];
  }>({ open: false, entity: '' })
  const [searchParams, setSearchParams] = useSearchParams()
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedFornecedor, setSelectedFornecedor] = useState<Fornecedor | null>(null)

  useEffect(() => {
    const openId = searchParams.get('open')
    const novo = searchParams.get('novo')
    if (novo === '1') {
      setCadastroOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    } else if (openId && dbRows.length > 0) {
      const f = dbRows.find((row) => row.id === openId)
      if (f) {
        setSelectedFornecedor(f)
        setEdicaoOpen(true)
      }
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, dbRows, setSearchParams])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: FOR001' },
    { type: 'text', key: 'cnpj', label: 'CNPJ / CPF', placeholder: '00.000.000/0000-00' },
    { type: 'text', key: 'razaoSocial', label: 'Razão Social / Fantasia', placeholder: 'Buscar por nome...' },
    { type: 'text', key: 'cidadeUF', label: 'Cidade / UF', placeholder: 'Ex: São Paulo' },
    {
      type: 'lookup', lookupEntity: 'categorias',
      key: 'categoria',
      label: 'Categoria Principal',
      placeholder: 'Buscar categoria...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'categorias', cb })
      },
    },
    {
      type: 'select',
      key: 'pendencia',
      label: 'Qualidade do Cadastro',
      options: [
        { value: 'sem_categoria', label: 'Sem Categoria' },
        { value: 'incompleto', label: 'Cadastro Incompleto' },
      ],
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = (f: Fornecedor) => {
    setSelectedFornecedor(f)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const f = dbRows.find(row => row.id === id)
    if (f) {
      setSelectedFornecedor(f)
      setEdicaoOpen(true)
    }
  }

  const handleShowHistory = () => {
    setViewOpen(false)
    setHistoryOpen(true)
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb, isMulti: false })
  }

  const handleOpenLookupMulti = (entity: string, selectedItems: {id: string, display: string}[], multiCb: (items: any[]) => void) => {
    setLookupState({ open: true, entity, multiCb, isMulti: true, selectedItems })
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(f => ({
      id: f.id,
      cells: [
        { type: 'link', label: f.codigo || '-', onClick: () => handleView(f) },
        f.documento || f.cnpj || '-',
        f.razaoSocial || '-',
        f.nomeFantasia || '-',
        f.cidadeUF || (f.cidade ? `${f.cidade}/${f.estado}` : '-'),
        f.categorias ? f.categorias.map(c => c.nome).join(', ') : (f.categoria || '-'),
        { type: 'status', label: f.status, variant: f.status === 'Ativo' ? 'success' : 'neutral' }
      ]
    }))

    return allRowsAsDataTableRow.filter((row) => {
      const codigo = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const cnpj = String(row.cells[1])
      const razao = String(row.cells[2])
      const fantasia = String(row.cells[3])
      const cidade = String(row.cells[4])
      const cat = String(row.cells[5])
      const status = typeof row.cells[6] === 'object' && row.cells[6] !== null && 'label' in row.cells[6] ? row.cells[6].label : String(row.cells[6] ?? '')

      if (filters.codigo && !codigo.toLowerCase().includes(filters.codigo.toLowerCase())) return false
       if (filters.cnpj && !onlyDigits(cnpj).includes(onlyDigits(filters.cnpj))) return false
      if (filters.razaoSocial && !razao.toLowerCase().includes(filters.razaoSocial.toLowerCase()) && !fantasia.toLowerCase().includes(filters.razaoSocial.toLowerCase())) return false
      if (filters.cidadeUF && !cidade.toLowerCase().includes(filters.cidadeUF.toLowerCase())) return false
      const categoriaDisplays = resolveLookupDisplays('categorias', filters.categoria);
      if (filters.categoria && !categoriaDisplays.some(d => cat.toLowerCase().includes(d)) && !cat.toLowerCase().includes(filters.categoria.toLowerCase())) return false
      if (filters.pendencia === 'sem_categoria' && cat !== '-' && cat !== '—' && cat.trim() !== '') return false
      if (filters.pendencia === 'incompleto') {
        const fornObj = dbRows.find((f) => f.id === row.id)
        const semEnd = !cidade || cidade === '-' || cidade === '—' || cidade.trim() === ''
        const semEmail = !fornObj?.email || fornObj.email.trim() === ''
        if (!semEnd && !semEmail) return false
      }
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Fornecedores" />
      <FilterPanel fields={filterFields} defaultValues={{ status: 'ativo' }} onChange={setFilters} onClear={() => setFilters({ status: 'ativo' })} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Cadastrar Fornecedor"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('fornecedores.xlsx', CABECALHO, filtered, 'Fornecedores')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar os fornecedores: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Código', 'CNPJ/CPF', 'Razão Social', 'Nome Fantasia', 'Cidade/UF', 'Categoria', 'Status']} rows={filtered} onEdit={handleEdit} />

      {/* Global Lookup inside the page for both the filter and the forms */}
      {lookupState.open && (
        <LookupModal
          isOpen={lookupState.open}
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display) => {
            lookupState.cb?.(id, display)
            setLookupState({ ...lookupState, open: false })
          }}
          isMultiSelect={lookupState.isMulti}
          initialSelectedItems={lookupState.selectedItems}
          onSelectMulti={(items) => {
            lookupState.multiCb?.(items)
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
        onOpenLookupMulti={handleOpenLookupMulti}
        onSave={async (data) => {
          await FornecedoresService.create(mapFornecedorFormToPayload(data))
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        fornecedor={selectedFornecedor}
        onOpenLookup={handleOpenLookup}
        onOpenLookupMulti={handleOpenLookupMulti}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await FornecedoresService.update(id, mapFornecedorFormToPayload(data))
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        fornecedor={selectedFornecedor}
        onHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedFornecedor && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico de Fornecedor - ${selectedFornecedor.codigo || selectedFornecedor.cnpj}`}
          entity="Fornecedores"
          entityId={selectedFornecedor.id}
        />
      )}
    </div>
  )
}

export default Fornecedores
