import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import AutorizacaoModal from './components/AutorizacaoModal'

import IconeAutorizarOC from '../../../assets/iconeAutorizarOC.svg'
import { OrdensCompraService } from '../../../services/apiServices'
import { mapOrdemCompraToView, type OrdemCompraView as OrdemCompra } from '../../../services/viewMappers'

const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto' },
  { value: 'autorizado', label: 'Autorizado' },
]

function ComprasAutorizacoes() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<OrdemCompra[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedOrdem, setSelectedOrdem] = useState<OrdemCompra | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await OrdensCompraService.list()
      setDbRows(items.map(mapOrdemCompraToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar ordens de compra.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const [lookupOpen, setLookupOpen] = useState(false)
  const [lookupCb, setLookupCb] = useState<((v: string, d: string) => void) | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: OC-2026-088' },
    {
      type: 'lookup',
      key: 'fornecedor',
      label: 'Fornecedor',
      placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => {
        setLookupCb(() => cb)
        setLookupOpen(true)
      },
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const handleOpenOrdem = (oc: OrdemCompra) => {
    setSelectedOrdem(oc)
    setIsModalOpen(true)
  }

  const handleAprovar = async (id: string, obs: string) => {
    await OrdensCompraService.update(id, {
      status: 'autorizado',
      data_autorizacao: new Date().toISOString().split('T')[0],
      observacao: obs.trim() ? obs.trim() : undefined,
    })
    setFeedbackMsg({ text: 'Ordem de compra autorizada com sucesso!', type: 'success' })
    await loadData()
  }

  const handleRejeitar = async (id: string, obs: string) => {
    await OrdensCompraService.update(id, {
      status: 'cancelado',
      observacao: obs.trim(),
    })
    setFeedbackMsg({ text: 'Ordem de compra rejeitada/cancelada com sucesso.', type: 'success' })
    await loadData()
  }

  const handleAutorizarSelecionadas = async () => {
    if (selectedIds.length === 0) {
      setFeedbackMsg({ text: 'Selecione pelo menos uma ordem de compra para autorizar.', type: 'error' })
      return
    }

    const ocsParaAutorizar = dbRows.filter((oc) => selectedIds.includes(oc.id) && oc.status.toLowerCase() === 'aberto')

    if (ocsParaAutorizar.length === 0) {
      setFeedbackMsg({ text: 'Nenhuma das ordens selecionadas está com status Aberto para autorização.', type: 'error' })
      return
    }

    try {
      setLoading(true)
      for (const oc of ocsParaAutorizar) {
        await OrdensCompraService.update(oc.id, {
          status: 'autorizado',
          data_autorizacao: new Date().toISOString().split('T')[0],
        })
      }
      setSelectedIds([])
      setFeedbackMsg({ text: `${ocsParaAutorizar.length} ordem(ns) de compra autorizada(s) com sucesso!`, type: 'success' })
      await loadData()
    } catch (err: any) {
      setFeedbackMsg({ text: err.message || 'Erro ao autorizar ordens selecionadas.', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const handleExportar = () => {
    if (filtered.length === 0) return
    const headers = ['Número', 'Fornecedor', 'Emissão', 'Valor Total', 'Status']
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
    link.setAttribute('download', `autorizacoes_ordens_compra_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows
      .filter((oc) => oc.status.toLowerCase() === 'aberto' || oc.status.toLowerCase() === 'autorizado')
      .map((oc) => {
        let variant: any = 'neutral'
        if (oc.status.toLowerCase() === 'aberto') variant = 'warning'
        if (oc.status.toLowerCase() === 'autorizado') variant = 'info'

        return {
          id: oc.id,
          cells: [
            { type: 'link', label: oc.codigo, onClick: () => handleOpenOrdem(oc) },
            oc.fornecedor,
            oc.data,
            oc.valor,
            { type: 'status', label: oc.status, variant },
          ],
        }
      })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0])
      const forn = String(row.cells[1])
      const status = typeof row.cells[4] === 'object' && 'label' in row.cells[4] ? row.cells[4].label : String(row.cells[4])

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.fornecedor && !forn.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false
      if (filters.status && !status.toLowerCase().includes(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Autorizações de Ordens de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Autorizar Selecionadas"
        primaryIcon={IconeAutorizarOC}
        onPrimary={handleAutorizarSelecionadas}
        secondaryLabel="Exportar"
        onSecondary={handleExportar}
        count={filtered.length}
      />

      {feedbackMsg && (
        <div
          role="status"
          style={{
            margin: '12px 0',
            padding: '12px 16px',
            borderRadius: 'var(--radius-control)',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: feedbackMsg.type === 'success' ? '#f0fdf4' : 'var(--color-error-surface)',
            border: `1px solid ${feedbackMsg.type === 'success' ? '#86efac' : 'var(--color-error-border)'}`,
            color: feedbackMsg.type === 'success' ? '#166534' : 'var(--color-error)',
          }}
        >
          <span>{feedbackMsg.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 600 }}
          >
            ✕
          </button>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          style={{
            margin: '12px 0',
            padding: '12px 16px',
            border: '1px solid var(--color-error-border)',
            borderRadius: 'var(--radius-control)',
            background: 'var(--color-error-surface)',
            color: 'var(--color-error)',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span>Não foi possível carregar as ordens de compra: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable
        headers={['Número', 'Fornecedor', 'Emissão', 'Valor Total', 'Status']}
        rows={filtered}
        hasCheckbox
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
      />

      <AutorizacaoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedOrdem(null)
        }}
        ordemCompra={selectedOrdem}
        onAprovar={handleAprovar}
        onRejeitar={handleRejeitar}
      />

      <LookupModal
        title="Buscar Fornecedor"
        entity="fornecedores"
        isOpen={lookupOpen}
        onClose={() => setLookupOpen(false)}
        onSelect={(id, display) => {
          lookupCb?.(id, display)
          setLookupOpen(false)
        }}
      />
    </div>
  )
}

export default ComprasAutorizacoes
