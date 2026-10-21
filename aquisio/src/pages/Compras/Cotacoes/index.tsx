import { resolveLookupDisplays, formatSystemCode } from '../../../components/LookupModal/entityRegistry';
import { useState, useMemo, useEffect } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { CotacoesService, OrdensCompraService } from '../../../services/apiServices'
import { mapCotacaoToView, type CotacaoView as Cotacao } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import ComparacaoModal from './components/ComparacaoModal'
import CotacaoItensTabelaModal from './components/CotacaoItensTabelaModal'
import IconeCotacoes from '../../../assets/iconeCotacoes.svg'
import IconeBarras from '../../../assets/iconeBarras.svg'
import IconeOrdensCompra from '../../../assets/iconeOrdensCompra.svg'
import toast from 'react-hot-toast'
import { usePermissions } from '../../../hooks/usePermissions'

const STATUS_OPTIONS = [
  { value: 'aberta', label: 'Aberta' },
  { value: 'fechada', label: 'Fechada' },
  { value: 'concluída', label: 'Concluída' },
  { value: 'cancelada', label: 'Cancelada' },
]

function Cotacoes() {
  const { canCapability } = usePermissions()
  const buyerSelectorEnabled = canCapability('buyer')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<Cotacao[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await CotacoesService.list()
      setDbRows(items.map(mapCotacaoToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar cotações.')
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
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [comparacaoOpen, setComparacaoOpen] = useState(false)
  const [selectedCot, setSelectedCot] = useState<Cotacao | null>(null)
  const [itensModalOpen, setItensModalOpen] = useState(false)
  const [selectedCotForItens, setSelectedCotForItens] = useState<Cotacao | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: COT-2026-041' },
    {
      type: 'lookup', lookupEntity: 'fornecedores', key: 'fornecedor', label: 'Fornecedor', placeholder: 'Buscar fornecedor...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'fornecedores', cb })
    },
    {
      type: 'lookup', lookupEntity: 'solicitacoes', key: 'solicitacao', label: 'Solicitação', placeholder: 'Buscar solicitação...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'solicitacoes', cb })
    },
    {
      type: 'lookup', lookupEntity: 'compradores', key: 'comprador', label: 'Comprador', placeholder: 'Buscar comprador...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'compradores', cb })
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const handleView = (c: Cotacao) => {
    setSelectedCot(c)
    setViewOpen(true)
  }

  const handleEdit = (id: string) => {
    const c = dbRows.find(row => row.id === id)
    if (c) {
      setSelectedCot(c)
      setEdicaoOpen(true)
    }
  }

  const handleShowHistory = () => {
    setViewOpen(false)
    setHistoryOpen(true)
  }

  const handleOpenItens = async (id: string) => {
    const cotacao = dbRows.find((row) => row.id === id)
    if (!cotacao) return
    setSelectedCotForItens(cotacao)
    setItensModalOpen(true)
    try {
      setSelectedCotForItens(mapCotacaoToView(await CotacoesService.getById(id)))
    } catch {
      // Keep the list response visible when the detail request fails.
    }
  }

  const handleGerarOrdemCompra = async (cotacao: Cotacao) => {
    if (!cotacao.vencedorId) {
      setSelectedCot(cotacao)
      setComparacaoOpen(true)
      toast('Selecione primeiro o fornecedor vencedor no Mapa de Comparação.', { icon: 'ℹ️' })
      return
    }
    const toastId = toast.loading('Gerando Ordem de Compra a partir da Cotação...')
    try {
      const raw = cotacao.rawCotacao
      const ordem = await OrdensCompraService.create({
        cotacao_id: Number(cotacao.id),
        solicitacao_produto_id: raw?.solicitacao_produto_id ? Number(raw.solicitacao_produto_id) : undefined,
        comprador_responsavel_id: raw?.comprador_responsavel_id ? Number(raw.comprador_responsavel_id) : undefined,
        fornecedor_id: cotacao.vencedorId,
      } as any)
      toast.success(`Ordem de Compra #${ordem.numero ?? ordem.id} gerada com sucesso!`, { id: toastId })
      await loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gerar Ordem de Compra.', { id: toastId })
    }
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb, isMulti: false })
  }

  const handleOpenLookupMulti = (entity: string, selectedItems: {id: string, display: string}[], multiCb: (items: any[]) => void) => {
    setLookupState({ open: true, entity, multiCb, isMulti: true, selectedItems })
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(c => {
      let variant: any = 'neutral'
      if (c.status === 'Aberta') variant = 'warning'
      if (c.status === 'Fechada') variant = 'info'
      if (c.status === 'Concluída') variant = 'success'
      if (c.status === 'Cancelada') variant = 'error'

      return {
        id: c.id,
        cells: [
          { type: 'link', label: c.codigo, onClick: () => handleView(c) },
          c.comprador || '—',
          { type: 'link', label: `${c.totalItens ?? (c.itens ?? []).length} item(ns)`, onClick: () => handleOpenItens(c.id) },
           c.periodo || '—',
          c.convidados,
          c.respostas,
          c.vencedor,
          c.vencedor && c.vencedor !== '—' ? 'F-001' : '—',
           { type: 'status', label: c.status, variant }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? row.cells[0].label : String(row.cells[0] ?? '')
       const comprador = String(row.cells[1])
       const venc = String(row.cells[6])
       const status = typeof row.cells[8] === 'object' && row.cells[8] !== null && 'label' in row.cells[8] ? row.cells[8].label : String(row.cells[8] ?? '')

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.comprador) {
        const compDisplays = resolveLookupDisplays('compradores', filters.comprador);
        if (!compDisplays.some(d => comprador.toLowerCase().includes(d)) && !comprador.toLowerCase().includes(filters.comprador.toLowerCase())) return false;
      }
      if (filters.fornecedor) {
        const fornDisplays = resolveLookupDisplays('fornecedores', filters.fornecedor);
        if (!fornDisplays.some(d => venc.toLowerCase().includes(d)) && !venc.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false;
      }
      if (filters.status && !status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Cotações" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar onReload={loadData} primaryLabel="Nova Cotação" onPrimary={() => setCadastroOpen(true)} secondaryLabel="Exportar" onSecondary={() => {}} count={filtered.length} />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as cotações: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

       <DataTable
         headers={['Nº Cotação', 'Comprador Responsável', 'Itens', 'Abertura / Encerramento', 'Enviadas', 'Respostas', 'Fornecedor Vencedor', 'Cód. Fornecedor', 'Status']}
        rows={filtered} 
        onEdit={handleEdit}
        actions={[
          {
            icon: IconeCotacoes,
            title: 'Gerenciar Itens da Cotação',
            onClick: (id) => void handleOpenItens(id),
          },
          { icon: IconeBarras, title: 'Comparar Propostas', onClick: (id) => {
            const c = dbRows.find((row) => row.id === id)
            if (c) { setSelectedCot(c); setComparacaoOpen(true) }
          } },
          { icon: IconeOrdensCompra, title: 'Gerar Ordem de Compra', onClick: (id) => {
            const c = dbRows.find((row) => row.id === id)
            if (c) void handleGerarOrdemCompra(c)
          } },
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
        buyerSelectorEnabled={buyerSelectorEnabled}
        onSave={async (data) => {
          const created = await CotacoesService.create(data)
          await loadData()
          if (created?.id) {
            try {
              const full = await CotacoesService.getById(created.id)
              setSelectedCotForItens(mapCotacaoToView(full))
            } catch {
              setSelectedCotForItens(mapCotacaoToView(created))
            }
            setItensModalOpen(true)
            toast.success('Capa criada com sucesso! Agora importe os itens das solicitações autorizadas.')
          }
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        cotacao={selectedCot}
        onOpenLookup={handleOpenLookup}
        onOpenLookupMulti={handleOpenLookupMulti}
        onSave={async (id, data) => {
          await CotacoesService.update(id, data)
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        cotacao={selectedCot}
        onShowHistory={handleShowHistory}
      />

      {itensModalOpen && selectedCotForItens && (
        <CotacaoItensTabelaModal
          isOpen={itensModalOpen}
          onClose={() => { setItensModalOpen(false); setSelectedCotForItens(null) }}
          cotacao={selectedCotForItens}
          itens={selectedCotForItens.itens ?? []}
          onSaveItem={async (items) => {
            const payloadItens = items.map((item) => ({
              solicitacao_produto_item_id: Number(item.solicitacao_produto_item_id || item.solicitacaoItemId || item.id),
              produto_id: Number(item.produto_id || item.produtoId),
              quantidade_solicitada: Number(item.quantidade_solicitada || item.quantidade || 1),
              condicao_pagamento_sugerida_id: item.condicao_pagamento_sugerida_id ? Number(item.condicao_pagamento_sugerida_id) : undefined,
              prazo_entrega_sugerido: item.prazo_entrega_sugerido ? Number(item.prazo_entrega_sugerido) : undefined,
            }))
            const updated = await CotacoesService.update(selectedCotForItens.id, { itens: payloadItens })
            setSelectedCotForItens(mapCotacaoToView(updated))
            await loadData()
          }}
          onOpenLookup={handleOpenLookup}
          onHistory={() => { setSelectedCot(selectedCotForItens); setHistoryOpen(true) }}
        />
      )}

      {/* History Modal */}
      {historyOpen && selectedCot && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico - ${selectedCot.codigo}`}
          entity="Cotacoes"
          entityId={selectedCot.id}
        />
      )}

      <ComparacaoModal
        isOpen={comparacaoOpen}
        onClose={() => setComparacaoOpen(false)}
        cotacao={selectedCot}
      />
    </div>
  )
}

export default Cotacoes
