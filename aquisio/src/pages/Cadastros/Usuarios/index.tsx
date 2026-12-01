import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry'
import HistoryModal from '../../../components/HistoryModal'
import { UsuariosService, DepartamentosService } from '../../../services/apiServices'
import { mapUsuarioToView, mapDepartamentoToView, mapUsuarioFormToPayload, type UsuarioView, type DepartamentoView } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import { usePermissions } from '../../../hooks/usePermissions'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Matrícula', 'Nome', 'E-mail Corporativo', 'Departamento', 'Perfil', 'Status']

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
  const { role, can } = usePermissions()
  const canManageUsers = can('usuarios.manage')
  const perfilOptions = role === 'superadmin'
    ? [{ value: 'superadmin', label: 'Superadmin' }, ...PERFIL_OPTIONS]
    : PERFIL_OPTIONS
  const [filters, setFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [dbRows, setDbRows] = useState<UsuarioView[]>([])
  const [deps, setDeps] = useState<DepartamentoView[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [usuarios, departamentos] = await Promise.all([
        UsuariosService.list(),
        DepartamentosService.list(),
      ])
      setDbRows(usuarios.map(mapUsuarioToView))
      setDeps(departamentos.map(mapDepartamentoToView))
    } catch (err) {
      // Erro propaga para a UI com Retry — nunca fallback silencioso para mock.
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar usuários.')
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
  const [selectedUsuario, setSelectedUsuario] = useState<UsuarioView | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'matricula', label: 'Matrícula', placeholder: 'Ex: US001' },
    { type: 'text', key: 'nome', label: 'Nome do Usuário', placeholder: 'Nome do usuário...' },
    {
      type: 'lookup', lookupEntity: 'departamentos',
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

  const handleView = (u: UsuarioView) => {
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
      const depNome = deps.find(d => d.id === u.departamentoId)?.nome || '—'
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
      const mat = typeof cells[0] === 'object' && cells[0] !== null && 'label' in cells[0] ? cells[0].label : String(cells[0] ?? '')
      const nome = String(cells[1])
      const dept = String(cells[3])
      const perfil = String(cells[4])
      const status = typeof cells[5] === 'object' && cells[5] !== null && 'label' in cells[5] ? cells[5].label : String(cells[5] ?? '')

      if (filters.matricula && !mat.toLowerCase().includes(filters.matricula.toLowerCase())) return false
      if (filters.nome && !nome.toLowerCase().includes(filters.nome.toLowerCase())) return false
      if (filters.departamento) {
        const depDisplays = resolveLookupDisplays('departamentos', filters.departamento)
        if (!depDisplays.some((d) => dept.toLowerCase().includes(d)) && !dept.toLowerCase().includes(filters.departamento.toLowerCase())) return false
      }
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
        defaultValues={{ status: 'ativo' }}
        onChange={setFilters}
        onClear={() => setFilters({ status: 'ativo' })}
      />

        <ActionBar
          onReload={loadData}
          primaryLabel={canManageUsers ? 'Cadastrar Usuário' : undefined}
          onPrimary={canManageUsers ? () => setCadastroOpen(true) : undefined}
          secondaryLabel="Exportar"
          onSecondary={() => exportarDataTableXlsx('usuarios.xlsx', CABECALHO, filtered, 'Usuários')}
          count={filtered.length}
        />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar os usuários: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable
        headers={['Matrícula', 'Nome', 'E-mail Corporativo', 'Departamento', 'Perfil', 'Status']}
        rows={filtered}
        onEdit={canManageUsers ? handleEdit : undefined}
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
      {canManageUsers && <CadastroModal
        isOpen={cadastroOpen}
        onClose={() => setCadastroOpen(false)}
        perfilOptions={perfilOptions}
        departamentos={deps}
        onOpenLookup={handleOpenLookup}
        onSave={async (data) => {
          await UsuariosService.create(mapUsuarioFormToPayload(data))
          loadData() // Refresh list
        }}
      />}

      {/* Edicao Modal */}
      {canManageUsers && <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        usuario={selectedUsuario}
        departamentoNomeStr={(() => {
          const dep = deps.find(d => d.id === selectedUsuario?.departamentoId)
          return dep ? `${dep.codigo} - ${dep.nome}` : ''
        })()}
        departamentos={deps}
        perfilOptions={perfilOptions}
        onOpenLookup={handleOpenLookup}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await UsuariosService.update(id, mapUsuarioFormToPayload(data))
          loadData() // Refresh list
        }}
      />}

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        usuario={selectedUsuario}
        departamentoNomeStr={(() => {
          const dep = deps.find(d => d.id === selectedUsuario?.departamentoId)
          return dep ? `${dep.codigo} - ${dep.nome}` : ''
        })()}
        onShowHistory={handleShowHistory}
        onEdit={canManageUsers && selectedUsuario ? () => {
          setViewOpen(false)
          setEdicaoOpen(true)
        } : undefined}
      />

      {/* History Modal */}
      {historyOpen && selectedUsuario && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico de Usuário - ${selectedUsuario.matricula}`}
          entity="Usuarios"
          entityId={selectedUsuario.id}
        />
      )}
    </div>
  )
}

export default Usuarios
