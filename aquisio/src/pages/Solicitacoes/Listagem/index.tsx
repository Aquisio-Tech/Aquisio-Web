import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry'
import IconeSolicitacoes from '../../../assets/iconeSolicitacoes.svg'
import { SolicitacoesService } from '../../../services/apiServices'
import { mapSolicitacaoToView, mapSolicitacaoFormToPayload, type SolicitacaoView as Solicitacao } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import SolicitacaoDocumento, { type AberturaSolicitacao } from './documento/SolicitacaoDocumento'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Número', 'Departamento', 'Solicitante', 'Itens', 'Data', 'Status']

const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto' },
  { value: 'autorizado', label: 'Autorizado' },
  { value: 'em_cotacao', label: 'Em Cotação' },
  { value: 'em_andamento', label: 'Em Andamento (Ativas)' },
  { value: 'concluido', label: 'Concluído' },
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
  const [searchParams, setSearchParams] = useSearchParams()
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [abertura, setAbertura] = useState<AberturaSolicitacao | null>(null)

  useEffect(() => {
    const openId = searchParams.get('open')
    const novo = searchParams.get('novo')
    if (openId) {
      setAbertura({ acao: 'ver', id: openId })
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    } else if (novo === '1') {
      setCadastroOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: SOL20260001' },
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

  const abrir = (acao: 'ver' | 'editar' | 'itens', id: string) => {
    setAbertura({ acao, id })
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string, row?: any) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(sol => {
      let variant: any = 'neutral'
      if (sol.status === 'Aberto') variant = 'warning'
      if (sol.status === 'Autorizado' || sol.status === 'Em Cotação') variant = 'info'
      if (sol.status === 'Concluído') variant = 'success'
      if (sol.status === 'Cancelado') variant = 'error'

      const itensCount = sol.itens?.length || 0

      return {
        id: sol.id,
        cells: [
          { type: 'link', label: sol.codigo, onClick: () => abrir('ver', sol.id) },
          sol.departamento,
          sol.solicitante,
          { type: 'link', label: `${itensCount} item(ns)`, onClick: () => abrir('itens', sol.id) },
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
      if (filters.status) {
        const stLower = status.toLowerCase()
        if (filters.status === 'em_andamento') {
          if (!['aberto', 'autorizado', 'em cotação'].includes(stLower)) return false
        } else {
          const stNorm = filters.status
            .toLowerCase()
            .replace('em_cotacao', 'em cotação')
            .replace('concluido', 'concluído')
          if (!stLower.startsWith(stNorm)) return false
        }
      }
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
        onSecondary={() => exportarDataTableXlsx('solicitacoes.xlsx', CABECALHO, filtered, 'Solicitações')}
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

      <DataTable
        headers={CABECALHO}
        rows={filtered}
        onEdit={(id) => abrir('editar', id)}
        actions={[
          { icon: IconeSolicitacoes, title: 'Itens da solicitação', onClick: (id) => abrir('itens', id) },
        ]}
      />

      {/* Global Lookup */}
      {lookupState.open && (
        <LookupModal
          isOpen={lookupState.open}
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display, row) => {
            lookupState.cb?.(id, display, row)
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

      <SolicitacaoDocumento
        abertura={abertura}
        onFechar={() => setAbertura(null)}
        onAlterado={() => void loadData()}
      />
    </div>
  )
}

export default SolicitacoesListagem
