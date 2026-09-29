import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { DepartamentosService, Departamento } from '../../../services/mockServices'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'



const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function Departamentos() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<Departamento[]>([])

  const loadData = () => {
    DepartamentosService.list().then(setDbRows)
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
  const [selectedDep, setSelectedDep] = useState<Departamento | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: D-001' },
    { type: 'text', key: 'nome', label: 'Nome', placeholder: 'Nome do departamento...' },
    {
      type: 'lookup',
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
      const cod = typeof row.cells[0] === 'object' && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0])
      const nome = String(row.cells[1])
      const gerente = String(row.cells[2])
      const status = typeof row.cells[3] === 'object' && 'label' in row.cells[3] ? row.cells[3].label : String(row.cells[3])

      if (filters.codigo && !cod.toLowerCase().includes(filters.codigo.toLowerCase())) return false
      if (filters.nome && !nome.toLowerCase().includes(filters.nome.toLowerCase())) return false
      if (filters.gerente && !gerente.toLowerCase().includes(filters.gerente.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Departamentos" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar primaryLabel="Cadastrar Departamento" onPrimary={() => setCadastroOpen(true)} secondaryLabel="Exportar" onSecondary={() => {}} count={filtered.length} />
      <DataTable headers={['Código', 'Nome', 'Gerente Responsável', 'Status']} rows={filtered} onEdit={handleEdit} />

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
          await DepartamentosService.create(data)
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
          await DepartamentosService.update(id, data)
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
          title={`Histórico - ${selectedDep.codigo}`}
          entity="Departamentos"
          entityId={selectedDep.id}
        />
      )}
    </div>
  )
}

export default Departamentos
