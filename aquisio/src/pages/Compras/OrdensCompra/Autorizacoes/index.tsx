import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../../components/FilterPanel'
import ActionBar from '../../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../../components/DataTable'
import LookupModal from '../../../../components/LookupModal'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { OrdensCompraService } from '../../../../services/apiServices'
import { mapOrdemCompraToView, type OrdemCompraView as OrdemCompra } from '../../../../services/viewMappers'
import AutorizacaoModal from './components/AutorizacaoModal'
import { exportarDataTableXlsx } from '../../../../utils/exportarPlanilha'

const CABECALHO = ['Nº Ordem', 'Fornecedor', 'Cód. Fornecedor', 'Data', 'Valor Total', 'Status']

function OrdensCompraAutorizacoes() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<OrdemCompra[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await OrdensCompraService.list()
      setDbRows(items.map(mapOrdemCompraToView))
      window.dispatchEvent(new Event('aquisio:notif-update'))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar ordens de compra.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const [searchParams, setSearchParams] = useSearchParams()
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [authOpen, setAuthOpen] = useState(false)
  const [selectedOC, setSelectedOC] = useState<OrdemCompra | null>(null)

  useEffect(() => {
    const openId = searchParams.get('open')
    if (openId && dbRows.length > 0) {
      const oc = dbRows.find((row) => row.id === openId)
      if (oc) {
        setSelectedOC(oc)
        setAuthOpen(true)
      }
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, dbRows, setSearchParams])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número da OC', placeholder: 'Ex: OC20260001' },
    {
      type: 'lookup', lookupEntity: 'fornecedores',
      key: 'fornecedor',
      label: 'Fornecedor',
      placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'fornecedores', cb })
      },
    },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const handleEdit = (id: string) => {
    const oc = dbRows.find(row => row.id === id)
    if (oc) {
      setSelectedOC(oc)
      setAuthOpen(true)
    }
  }

  const [feedback, setFeedback] = useState<{ open: boolean; title: string; message: string }>({
    open: false,
    title: '',
    message: '',
  })

  const handleAprovar = async (id: string, obs: string) => {
    await OrdensCompraService.update(id, {
      status: 'autorizado',
      ...(obs.trim() ? { observacao: obs.trim(), motivo_cancelamento: obs.trim() } : {}),
    } as any)
    setFeedback({
      open: true,
      title: 'Ordem de Compra Autorizada!',
      message: 'A ordem de compra foi autorizada com sucesso e está liberada para envio ao fornecedor.',
    })
    loadData()
  }

  const handleRejeitar = async (id: string, obs: string) => {
    await OrdensCompraService.update(id, {
      status: 'cancelado',
      observacao: obs.trim(),
      motivo_cancelamento: obs.trim(),
    } as any)
    setFeedback({
      open: true,
      title: 'Ordem de Compra Rejeitada',
      message: 'A ordem de compra foi rejeitada e cancelada.',
    })
    loadData()
  }

  const filtered = useMemo(() => {
    // Somente Emitida aparece na fila de autorização
    const allRowsAsDataTableRow: DataTableRow[] = dbRows
      .filter(oc => oc.status === 'Aberto')
      .map(oc => {
      return {
        id: oc.id,
        cells: [
          { type: 'link', label: oc.codigo, onClick: () => handleEdit(oc.id) },
          oc.fornecedor,
          oc.fornecedorCodigo || '—',
          oc.data,
          oc.valor,
          { type: 'status', label: oc.status, variant: 'warning' }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
      const forn = String(row.cells[1])

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.fornecedor && !forn.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Autorização de Ordens de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar
        onReload={loadData}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('autorizacoes-ordens-compra.xlsx', CABECALHO, filtered, 'Autorizações OC')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as ordens de compra: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable headers={['Nº Ordem', 'Fornecedor', 'Cód. Fornecedor', 'Data', 'Valor Total', 'Status']} rows={filtered} onEdit={handleEdit} />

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
        ordem={selectedOC}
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

export default OrdensCompraAutorizacoes
