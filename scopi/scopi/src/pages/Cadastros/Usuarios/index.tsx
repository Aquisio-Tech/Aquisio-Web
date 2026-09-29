import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { UsuariosService, Usuario, DepartamentosService, Departamento } from '../../../services/mockServices'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'

const PERFIL_OPTIONS = [
  { value: 'administrador', label: 'Administrador' },
  { value: 'cadastrador', label: 'Cadastrador' },
  { value: 'comprador', label: 'Comprador' },
  { value: 'gerente', label: 'Gerente' },
  { value: 'contabilidade', label: 'Contabilidade' },
  { value: 'usuario', label: 'Usuário' },
]

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

function Usuarios() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<Usuario[]>([])
  const [deps, setDeps] = useState<Departamento[]>([])

  const loadData = () => {
    UsuariosService.list().then(setDbRows)
    DepartamentosService.list().then(setDeps)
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
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'matricula', label: 'Matrícula', placeholder: 'Ex: 10001' },
    { type: 'text', key: 'nome', label: 'Nome do Usuário', placeholder: 'Nome do usuário...' },
    {
      type: 'lookup',
      key: 'departamento',
      label: 'Departamento',
      placeholder: 'Buscar departamento...',
      onLookup: (_val, onSelect) => {
        setLookupState({ open: true, entity: 'departamentos', cb: onSelect })
      },
    },
    { type: 'select', key: 'perfil', label: 'Perfil', options: PERFIL_OPTIONS },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const handleView = (u: Usuario) => {
    setSelectedUsuario(u)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const u = dbRows.find(row => row.id === id)
    if (u) {
      setSelectedUsuario(u)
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
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(u => {
      const depNome = deps.find(d => d.id === u.departamentoId)?.nome || u.departamentoId
      return {
        id: u.id,
        cells: [
          { type: 'link', label: u.matricula, onClick: () => handleView(u) },
          u.nome,
          u.email,
          depNome,
          u.perfil,
          { type: 'status', label: u.status, variant: u.status === 'Ativo' ? 'success' : 'neutral' }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const cells = row.cells
      const mat = typeof cells[0] === 'object' && 'label' in cells[0] ? cells[0].label : String(cells[0])
      const nome = String(cells[1])
      const dept = String(cells[3])
      const perfil = String(cells[4])
      const status = typeof cells[5] === 'object' && 'label' in cells[5] ? cells[5].label : String(cells[5])

      if (filters.matricula && !mat.includes(filters.matricula)) return false
      if (filters.nome && !nome.toLowerCase().includes(filters.nome.toLowerCase())) return false
      if (filters.departamento && !dept.toLowerCase().includes(filters.departamento.toLowerCase())) return false
      if (filters.perfil && !perfil.toLowerCase().includes(filters.perfil.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows, deps])

  return (
    <div className="page-container">
      <PageHeader title="Usuários" />

      <FilterPanel
        fields={filterFields}
        onChange={setFilters}
        onClear={() => setFilters({})}
      />

      <ActionBar
        primaryLabel="Cadastrar Usuário"
        onPrimary={() => setCadastroOpen(true)}
        secondaryLabel="Exportar"
        onSecondary={() => {}}
        count={filtered.length}
      />

      <DataTable
        headers={['Matrícula', 'Nome', 'E-mail Corporativo', 'Departamento', 'Perfil', 'Status']}
        rows={filtered}
        onEdit={handleEdit}
      />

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
          await UsuariosService.create(data)
          loadData() // Refresh list
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        usuario={selectedUsuario}
        departamentoNomeStr={deps.find(d => d.id === selectedUsuario?.departamentoId)?.nome || ''}
        onOpenLookup={handleOpenLookup}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await UsuariosService.update(id, data)
          loadData() // Refresh list
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        usuario={selectedUsuario}
        departamentoNomeStr={deps.find(d => d.id === selectedUsuario?.departamentoId)?.nome || ''}
        onShowHistory={handleShowHistory}
      />

      {/* History Modal */}
      {historyOpen && selectedUsuario && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico - ${selectedUsuario.matricula}`}
          entity="Usuarios"
          entityId={selectedUsuario.id}
        />
      )}
    </div>
  )
}

export default Usuarios
