import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry';
import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { DepartamentosService } from '../../../services/apiServices'
import { mapDepartamentoToView, mapDepartamentoFormToPayload, type DepartamentoView as Departamento } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Código', 'Departamento', 'Gerente Responsável', 'Status']

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function Departamentos() {
  const [filters, setFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [dbRows, setDbRows] = useState<Departamento[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await DepartamentosService.list()
      setDbRows(items.map((d, i) => mapDepartamentoToView(d)))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar departamentos.')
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
  const [selectedDep, setSelectedDep] = useState<Departamento | null>(null)

  useEffect(() => {
    const openId = searchParams.get('open')
    const novo = searchParams.get('novo')
    if (novo === '1') {
      setCadastroOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    } else if (openId && dbRows.length > 0) {
      const d = dbRows.find((row) => row.id === openId)
      if (d) {
        setSelectedDep(d)
        setEdicaoOpen(true)
      }
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, dbRows, setSearchParams])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: DEP001' },
    { type: 'text', key: 'nome', label: 'Nome do Departamento', placeholder: 'Buscar por nome...' },
    {
      type: 'lookup', lookupEntity: 'usuarios',
      key: 'gerente',
      label: 'Gerente Responsável',
      placeholder: 'Buscar gerente...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'usuarios', cb })
      },
    },

    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = (d: Departamento) => {
    setSelectedDep(d)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const d = dbRows.find(row => row.id === id)
    if (d) {
      setSelectedDep(d)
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
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(dep => ({
      id: dep.id,
      cells: [
        { type: 'link', label: dep.codigo, onClick: () => handleView(dep) },
        dep.nome,
        dep.gerenteResponsavel,
        { type: 'status', label: dep.status, variant: dep.status === 'Ativo' ? 'success' : 'neutral' }
      ]
    }))

    return allRowsAsDataTableRow.filter((row) => {
      const cod = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const nome = String(row.cells[1])
      const gerente = String(row.cells[2])
      const status = typeof row.cells[3] === 'object' && row.cells[3] !== null && 'label' in row.cells[3] ? row.cells[3].label : String(row.cells[3] ?? '')

      if (filters.codigo && !cod.toLowerCase().includes(filters.codigo.toLowerCase())) return false
      if (filters.nome && !nome.toLowerCase().includes(filters.nome.toLowerCase())) return false
      const gerenteDisplays = resolveLookupDisplays('usuarios', filters.gerente);
      if (filters.gerente && !gerenteDisplays.some(d => gerente.toLowerCase().includes(d)) && !gerente.toLowerCase().includes(filters.gerente.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Departamentos" />
      <FilterPanel fields={filterFields} defaultValues={{ status: 'ativo' }} onChange={setFilters} onClear={() => setFilters({ status: 'ativo' })} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Novo Departamento"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('departamentos.xlsx', CABECALHO, filtered, 'Departamentos')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar os departamentos: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Código', 'Departamento', 'Gerente Responsável', 'Status']} rows={filtered} onEdit={handleEdit} />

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
          await DepartamentosService.create(mapDepartamentoFormToPayload(data))
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        departamento={selectedDep}
        onOpenLookup={handleOpenLookup}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await DepartamentosService.update(id, mapDepartamentoFormToPayload(data))
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        departamento={selectedDep}
        onShowHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedDep && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico de Departamento - ${selectedDep.codigo}`}
          entity="Departamentos"
          entityId={selectedDep.id}
        />
      )}
    </div>
  )
}

export default Departamentos
