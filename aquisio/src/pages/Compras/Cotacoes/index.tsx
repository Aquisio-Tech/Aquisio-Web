import { resolveLookupDisplays, formatSystemCode } from '../../../components/LookupModal/entityRegistry'
import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import { CotacoesService } from '../../../services/apiServices'
import { mapCotacaoToView, type CotacaoView as Cotacao } from '../../../services/viewMappers'
import ComparacaoModal from './components/ComparacaoModal'
import CotacaoDocumento, { type AberturaCotacao } from './documento/CotacaoDocumento'
import IconeCotacoes from '../../../assets/iconeCotacoes.svg'
import IconeFornecedores from '../../../assets/iconeFornecedores.svg'
import IconeBarras from '../../../assets/iconeBarras.svg'
import IconeOrdensCompra from '../../../assets/iconeOrdensCompra.svg'
import { usePermissions } from '../../../hooks/usePermissions'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const STATUS_OPTIONS = [
  { value: 'aberta', label: 'Aberta' },
  { value: 'fechada', label: 'Fechada' },
  { value: 'concluída', label: 'Concluída' },
  { value: 'cancelada', label: 'Cancelada' },
]

const CABECALHO = ['Nº Cotação', 'Comprador Responsável', 'Itens', 'Abertura / Encerramento', 'Convites', 'Respostas', 'Fornecedor Vencedor', 'Cód. Fornecedor', 'Status']

/**
 * Listagem de cotações. O documento abre num modal com cabeçalho, abas
 * (Itens, Convites, Dados) e edição em painel lateral (CotacaoDocumento).
 */
function Cotacoes() {
  const { canCapability } = usePermissions()
  const buyerSelectorEnabled = canCapability('buyer')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<Cotacao[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [abertura, setAbertura] = useState<AberturaCotacao | null>(null)
  const [comparacao, setComparacao] = useState<Cotacao | null>(null)
  const [lookupState, setLookupState] = useState<{ open: boolean; entity: string; cb?: (id: string, display: string) => void }>({
    open: false,
    entity: '',
  })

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
    void loadData()
  }, [])

  const [searchParams, setSearchParams] = useSearchParams()
  useEffect(() => {
    const openId = searchParams.get('open')
    const compararId = searchParams.get('comparar')
    if (openId) {
      setAbertura({ acao: 'ver', id: openId })
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    } else if (compararId) {
      void abrirComparacao(compararId)
      const next = new URLSearchParams(searchParams)
      next.delete('comparar')
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número', placeholder: 'Ex: COT20260001' },
    {
      type: 'lookup', lookupEntity: 'fornecedores', key: 'fornecedor', label: 'Fornecedor', placeholder: 'Buscar fornecedor...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'fornecedores', cb }),
    },
    {
      type: 'lookup', lookupEntity: 'compradores', key: 'comprador', label: 'Comprador', placeholder: 'Buscar comprador...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'compradores', cb }),
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  /** A comparação precisa das propostas, que só vêm no detalhe (a listagem não traz). */
  const abrirComparacao = async (id: string) => {
    try {
      setComparacao(mapCotacaoToView(await CotacoesService.getById(id)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível carregar as propostas.')
    }
  }

  const handleGerarOrdemCompra = async (cotacao: Cotacao) => {
    if (!cotacao.vencedorId) {
      toast('Escolha primeiro o fornecedor vencedor na comparação de propostas.', { icon: 'ℹ️' })
      void abrirComparacao(cotacao.id)
      return
    }
    const toastId = toast.loading('Gerando ordem de compra...')
    try {
      // Endpoint próprio da cotação: copia itens, preços e prazos da proposta vencedora.
      const ordem = await CotacoesService.gerarOrdemCompra(cotacao.id)
      toast.success(`Ordem de compra #${ordem.numero ?? ordem.id} gerada.`, { id: toastId })
      await loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gerar a ordem de compra.', { id: toastId })
    }
  }

  const filtered = useMemo(() => {
    const rows: DataTableRow[] = dbRows.map((c) => {
      const variant = c.status === 'Aberta' ? 'warning' : c.status === 'Fechada' ? 'info' : c.status === 'Concluída' ? 'success' : c.status === 'Cancelada' ? 'error' : 'neutral'
      const temVencedor = Boolean(c.vencedorId)
      return {
        id: c.id,
        cells: [
          { type: 'link', label: c.codigo, onClick: () => setAbertura({ acao: 'ver', id: c.id }) },
          c.comprador || '—',
          { type: 'link', label: `${c.totalItens ?? (c.itens ?? []).length} item(ns)`, onClick: () => setAbertura({ acao: 'itens', id: c.id }) },
          c.periodo || '—',
          { type: 'link', label: c.convidados, onClick: () => setAbertura({ acao: 'convites', id: c.id }) },
          c.respostas,
          c.vencedor,
          temVencedor ? formatSystemCode('fornecedores', { id: c.vencedorId }) : '—',
          { type: 'status', label: c.status, variant },
        ],
      }
    })

    return rows.filter((row) => {
      const c = dbRows.find((r) => r.id === row.id)
      if (!c) return false
      if (filters.numero && !c.codigo.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.comprador) {
        const displays = resolveLookupDisplays('compradores', filters.comprador)
        const comprador = (c.comprador ?? '').toLowerCase()
        if (!displays.some((d) => comprador.includes(d)) && !comprador.includes(filters.comprador.toLowerCase())) return false
      }
      if (filters.fornecedor) {
        const displays = resolveLookupDisplays('fornecedores', filters.fornecedor)
        const venc = c.vencedor.toLowerCase()
        if (!displays.some((d) => venc.includes(d)) && !venc.includes(filters.fornecedor.toLowerCase())) return false
      }
      if (filters.status && !c.status.toLowerCase().startsWith(filters.status.toLowerCase())) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Cotações" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Nova Cotação"
        onPrimary={() => setAbertura({ acao: 'criar' })}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('cotacoes.xlsx', CABECALHO, filtered, 'Cotações')}
        count={filtered.length}
      />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as cotações: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable
        headers={CABECALHO}
        rows={filtered}
        onEdit={(id) => setAbertura({ acao: 'editar', id })}
        actions={[
          { icon: IconeCotacoes, title: 'Itens da cotação', onClick: (id) => setAbertura({ acao: 'itens', id }) },
          { icon: IconeFornecedores, title: 'Convites dos fornecedores', onClick: (id) => setAbertura({ acao: 'convites', id }) },
          { icon: IconeBarras, title: 'Comparar propostas', onClick: (id) => void abrirComparacao(id) },
          {
            icon: IconeOrdensCompra,
            title: 'Gerar ordem de compra',
            onClick: (id) => {
              const c = dbRows.find((row) => row.id === id)
              if (c) void handleGerarOrdemCompra(c)
            },
          },
        ]}
      />

      <CotacaoDocumento
        abertura={abertura}
        podeEscolherComprador={buyerSelectorEnabled}
        onFechar={() => setAbertura(null)}
        onAlterado={() => void loadData()}
        onComparar={(id) => void abrirComparacao(id)}
      />

      <ComparacaoModal isOpen={comparacao !== null} onClose={() => setComparacao(null)} cotacao={comparacao} />

      {lookupState.open && (
        <LookupModal
          isOpen
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display) => {
            lookupState.cb?.(id, display)
            setLookupState({ ...lookupState, open: false })
          }}
          entity={lookupState.entity}
        />
      )}
    </div>
  )
}

export default Cotacoes
