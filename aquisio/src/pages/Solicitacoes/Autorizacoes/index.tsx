import { useState, useMemo, useEffect } from 'react'
import toast from 'react-hot-toast'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry'
import HistoryModal from '../../../components/HistoryModal'
import SuccessFeedbackModal from '../../../components/FeedbackModal'
import { SolicitacoesService } from '../../../services/apiServices'
import { mapSolicitacaoToView, type SolicitacaoView as Solicitacao } from '../../../services/viewMappers'
import IconeAutorizarSol from '../../../assets/iconeAutorizarSol.svg'
import AutorizacaoModal from './components/AutorizacaoModal'

function SolicitacoesAutorizacoes() {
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
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [authOpen, setAuthOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedSol, setSelectedSol] = useState<Solicitacao | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: SOL-2026-001' },
    {
      type: 'lookup', lookupEntity: 'departamentos',
      key: 'departamento',
      label: 'Departamento',
      placeholder: 'Buscar departamento...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'departamentos', cb })
      },
    },
    {
      type: 'lookup',
      key: 'solicitante',
      label: 'Solicitante',
      placeholder: 'Buscar solicitante...',
      lookupEntity: 'usuarios',
      onLookup: (_value, cb) => {
        setLookupState({ open: true, entity: 'usuarios', cb })
      },
    },
  ]

  const handleEdit = async (id: string) => {
    try {
      const full = await SolicitacoesService.getById(id)
      setSelectedSol(mapSolicitacaoToView(full))
    } catch {
      const s = dbRows.find(row => row.id === id)
      if (s) setSelectedSol(s)
    }
    setAuthOpen(true)
  }

  const [feedback, setFeedback] = useState<{ open: boolean; title: string; message: string }>({
    open: false,
    title: '',
    message: '',
  })

  const handleAprovar = async (id: string, _obs: string) => {
    try {
      await SolicitacoesService.update(id, {
        status: 'autorizado',
        data_autorizacao: new Date().toISOString().split('T')[0],
      })
      setFeedback({
        open: true,
        title: 'Solicitação Autorizada!',
        message: 'A solicitação foi autorizada com sucesso e está liberada para cotação.',
      })
      loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao autorizar solicitação')
    }
  }

  const handleRejeitar = async (id: string, _obs: string) => {
    try {
      await SolicitacoesService.update(id, { status: 'cancelado' })
      setFeedback({
        open: true,
        title: 'Solicitação Rejeitada',
        message: 'A solicitação foi rejeitada e seu status alterado para cancelado.',
      })
      loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao rejeitar solicitação')
    }
  }

  const handleAutorizarSelecionadas = async () => {
    if (selectedIds.length === 0) {
      toast.error('Selecione pelo menos uma solicitação para autorizar.')
      return
    }

    const solicitacoesParaAutorizar = dbRows.filter(
      (solicitacao) => selectedIds.includes(solicitacao.id) && solicitacao.status.toLowerCase() === 'aberto',
    )

    if (solicitacoesParaAutorizar.length === 0) {
      toast.error('Nenhuma das solicitações selecionadas está com status Aberto para autorização.')
      return
    }

    try {
      setLoading(true)
      for (const solicitacao of solicitacoesParaAutorizar) {
        await SolicitacoesService.update(solicitacao.id, {
          status: 'autorizado',
          data_autorizacao: new Date().toISOString().split('T')[0],
        })
      }
      setSelectedIds([])
      toast.success(`${solicitacoesParaAutorizar.length} solicitação(ões) autorizada(s) com sucesso!`)
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao autorizar solicitações selecionadas.')
    } finally {
      setLoading(false)
    }
  }

  const filtered = useMemo(() => {
    // Apenas status aberto e autorizado para mostrar na fila
    const allRowsAsDataTableRow: DataTableRow[] = dbRows
      .filter(sol => sol.status === 'Aberto' || sol.status === 'Autorizado')
      .map(sol => {
      let variant: any = 'neutral'
      if (sol.status === 'Aberto') variant = 'warning'
      if (sol.status === 'Autorizado') variant = 'info'

      return {
        id: sol.id,
        cells: [
          { type: 'link', label: sol.codigo, onClick: () => handleEdit(sol.id) },
          sol.departamento,
          sol.solicitante,
          sol.data,
          { type: 'status', label: sol.status, variant }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const depto = String(row.cells[1])
      const solic = String(row.cells[2])

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.departamento) {
        const deptoDisplays = resolveLookupDisplays('departamentos', filters.departamento)
        if (!deptoDisplays.some((d) => depto.toLowerCase().includes(d))) return false
      }
      if (filters.solicitante) {
        const solicDisplays = resolveLookupDisplays('usuarios', filters.solicitante)
        if (!solicDisplays.some((s) => solic.toLowerCase().includes(s))) return false
      }
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Autorização de Solicitações" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Autorizar Selecionadas"
        primaryIcon={false}
        onPrimary={handleAutorizarSelecionadas}
        secondaryLabel="Exportar"
        onSecondary={() => {
          if (filtered.length === 0) return
          const headers = ['Número', 'Departamento', 'Solicitante', 'Data', 'Status']
          const csvRows = [headers.join(';')]
          filtered.forEach((r) => {
            const rowValues = r.cells.map((c) => {
              if (typeof c === 'object' && c !== null && 'label' in c) return `"${c.label}"`
              return `"${c || ''}"`
            })
            csvRows.push(rowValues.join(';'))
          })
          const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.setAttribute('download', `autorizacoes_solicitacoes_${new Date().toISOString().split('T')[0]}.csv`)
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        }}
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
        headers={['Número', 'Departamento', 'Solicitante', 'Data', 'Status']}
        rows={filtered}
        hasCheckbox
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        actions={[
          {
            icon: IconeAutorizarSol,
            title: 'Analisar e Autorizar',
            onClick: handleEdit,
          },
        ]}
      />

      {/* Global Lookup */}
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

      {/* Auth Modal */}
      <AutorizacaoModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        solicitacao={selectedSol}
        onAprovar={handleAprovar}
        onRejeitar={handleRejeitar}
      />

      <SuccessFeedbackModal
        isOpen={feedback.open}
        onClose={() => setFeedback(prev => ({ ...prev, open: false }))}
        title={feedback.title}
        message={feedback.message}
      />
    </div>
  )
}

export default SolicitacoesAutorizacoes
