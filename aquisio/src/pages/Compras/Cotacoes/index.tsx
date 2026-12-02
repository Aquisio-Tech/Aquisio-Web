import { resolveLookupDisplays, formatSystemCode } from '../../../components/LookupModal/entityRegistry'
import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import Modal from '../../../components/Modal'
import ConfirmDialog from '../../../components/ConfirmDialog'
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
  const [consolidarOpen, setConsolidarOpen] = useState(false)
  const [consolidarFornecedorId, setConsolidarFornecedorId] = useState<number | null>(null)
  const [consolidarIds, setConsolidarIds] = useState<number[]>([])
  const [consolidando, setConsolidando] = useState(false)
  const [confirmarOrdem, setConfirmarOrdem] = useState<Cotacao | null>(null)
  const [gerandoOrdem, setGerandoOrdem] = useState(false)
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
      const codigoOc = ordem.codigo ? ordem.codigo.replace(/-/g, '') : formatSystemCode('ordens', ordem)
      toast.success(`Ordem de compra ${codigoOc} gerada.`, { id: toastId })
      await loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gerar a ordem de compra.', { id: toastId })
    }
  }

  const solicitarGerarOrdemCompra = (cotacao: Cotacao) => {
    if (!cotacao.vencedorId) {
      toast('Escolha primeiro o fornecedor vencedor na comparação de propostas.', { icon: 'ℹ️' })
      void abrirComparacao(cotacao.id)
      return
    }
    setConfirmarOrdem(cotacao)
  }

  // Grupos de 2+ cotações com o MESMO fornecedor vencedor ainda sem Ordem de Compra
  const gruposConsolidaveis = useMemo(() => {
    const mapa = new Map<number, { fornecedorId: number; fornecedorNome: string; cotacoes: Cotacao[] }>()
    for (const c of dbRows) {
      if (!c.vencedorId || c.ordemCompraId || c.status === 'Cancelada') continue
      const atual = mapa.get(c.vencedorId) ?? { fornecedorId: c.vencedorId, fornecedorNome: c.vencedor, cotacoes: [] }
      atual.cotacoes.push(c)
      mapa.set(c.vencedorId, atual)
    }
    return Array.from(mapa.values()).filter((g) => g.cotacoes.length >= 2)
  }, [dbRows])

  const abrirModalConsolidacao = () => {
    const primeiro = gruposConsolidaveis[0]
    if (!primeiro) return
    setConsolidarFornecedorId(primeiro.fornecedorId)
    setConsolidarIds(primeiro.cotacoes.map((c) => Number(c.id)))
    setConsolidarOpen(true)
  }

  const confirmarConsolidacao = async () => {
    if (consolidarIds.length < 2) {
      toast.error('Selecione pelo menos 2 cotações do mesmo fornecedor para consolidar.')
      return
    }
    setConsolidando(true)
    const toastId = toast.loading('Consolidando cotações em uma única Ordem de Compra...')
    try {
      const ordem = await CotacoesService.gerarOrdemCompraLote(consolidarIds)
      const codigoOc = ordem.codigo ? ordem.codigo.replace(/-/g, '') : formatSystemCode('ordens', ordem)
      toast.success(`Ordem de compra consolidada ${codigoOc} gerada com ${consolidarIds.length} cotações.`, { id: toastId })
      setConsolidarOpen(false)
      await loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao consolidar cotações em OC.', { id: toastId })
    } finally {
      setConsolidando(false)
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

      {gruposConsolidaveis.length > 0 && (
        <div
          style={{
            margin: '10px 0 12px',
            padding: '10px 14px',
            border: '1px solid var(--color-info-border, #bfdbfe)',
            borderRadius: 'var(--radius-control)',
            background: 'var(--color-info-surface, #eff6ff)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            fontSize: '13px',
          }}
        >
          <span style={{ color: 'var(--color-text)' }}>
            Há <strong>{gruposConsolidaveis.reduce((s, g) => s + g.cotacoes.length, 0)} cotações</strong> com mesmo fornecedor vencedor prontas para consolidar em uma única Ordem de Compra.
          </span>
          <button type="button" className="btn-primary" onClick={abrirModalConsolidacao}>
            Consolidar Cotações em OC
          </button>
        </div>
      )}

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
              if (c) solicitarGerarOrdemCompra(c)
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

      <ComparacaoModal
        isOpen={comparacao !== null}
        onClose={() => setComparacao(null)}
        cotacao={comparacao}
        onWinnerUpdated={() => {
          void loadData()
          if (comparacao) void abrirComparacao(comparacao.id)
        }}
        onGerarOrdemCompra={async (cot) => {
          await handleGerarOrdemCompra(cot)
          setComparacao(null)
        }}
      />

      <Modal
        isOpen={consolidarOpen}
        onClose={() => setConsolidarOpen(false)}
        icon={IconeOrdensCompra}
        title="Consolidar Cotações em Ordem de Compra"
        primaryLabel={consolidando ? 'Consolidando...' : `Gerar OC Consolidada (${consolidarIds.length})`}
        onPrimary={() => void confirmarConsolidacao()}
        secondaryLabel="Cancelar"
        onSecondary={() => setConsolidarOpen(false)}
        isLoading={consolidando}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {gruposConsolidaveis.length > 1 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {gruposConsolidaveis.map((g) => (
                <button
                  key={g.fornecedorId}
                  type="button"
                  className={consolidarFornecedorId === g.fornecedorId ? 'btn-primary' : 'btn-secondary'}
                  onClick={() => {
                    setConsolidarFornecedorId(g.fornecedorId)
                    setConsolidarIds(g.cotacoes.map((c) => Number(c.id)))
                  }}
                >
                  {g.fornecedorNome} ({g.cotacoes.length})
                </button>
              ))}
            </div>
          )}
          {(() => {
            const grupo = gruposConsolidaveis.find((g) => g.fornecedorId === consolidarFornecedorId) ?? gruposConsolidaveis[0]
            if (!grupo) return null
            return (
              <div>
                <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                  Selecione as cotações vencidas por <strong>{grupo.fornecedorNome}</strong> que deseja agrupar na mesma Ordem de Compra:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {grupo.cotacoes.map((c) => {
                    const numId = Number(c.id)
                    const checked = consolidarIds.includes(numId)
                    return (
                      <label
                        key={c.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '10px 12px',
                          border: '1px solid var(--color-border)',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setConsolidarIds((prev) => (prev.includes(numId) ? prev.filter((x) => x !== numId) : [...prev, numId]))
                            }
                          />
                          <strong>{c.codigo}</strong>
                          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                            {c.totalItens ?? 0} item(ns) · {c.periodo}
                          </span>
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-primary)' }}>{c.vencedor}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            )
          })()}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmarOrdem !== null}
        title={confirmarOrdem ? `Gerar ordem de compra da ${confirmarOrdem.codigo}?` : 'Gerar ordem de compra?'}
        message={`Será emitida uma Ordem de Compra em aberto para ${confirmarOrdem?.vencedor || 'o fornecedor vencedor'} com a proposta vencedora, aguardando autorização.`}
        confirmLabel="Gerar ordem de compra"
        cancelLabel="Voltar"
        isLoading={gerandoOrdem}
        onConfirm={async () => {
          if (!confirmarOrdem) return
          setGerandoOrdem(true)
          try {
            await handleGerarOrdemCompra(confirmarOrdem)
            setConfirmarOrdem(null)
          } finally {
            setGerandoOrdem(false)
          }
        }}
        onCancel={() => !gerandoOrdem && setConfirmarOrdem(null)}
      />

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
