import { resolveLookupDisplays } from '../../../../components/LookupModal/entityRegistry'
import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import PageHeader from '../../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../../components/FilterPanel'
import ActionBar from '../../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../../components/DataTable'
import LookupModal from '../../../../components/LookupModal'
import IconeOrdensCompra from '../../../../assets/iconeOrdensCompra.svg'
import IconePDF from '../../../../assets/iconePDF.svg'
import { OrdensCompraService, type OrdemCompra as OrdemCompraApi } from '../../../../services/apiServices'
import { mapOrdemCompraToView, type OrdemCompraView as OrdemCompra } from '../../../../services/viewMappers'
import OrdemDocumento, { type AberturaOrdem } from './documento/OrdemDocumento'
import { baixarOrdemPdf } from './documento/ordemAdapter'
import { exportarDataTableXlsx } from '../../../../utils/exportarPlanilha'

// Os valores batem com os rótulos da coluna Status (antes eram "Emitida", "Aprovada"... e o filtro nunca encontrava nada).
const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto' },
  { value: 'autorizado', label: 'Autorizado' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'parcialmente', label: 'Parcialmente Atendido' },
  { value: 'em_andamento', label: 'Em Andamento (Aberto / Aut. / Enviado)' },
  { value: 'aguardando_nf', label: 'Aguardando NF-e' },
  { value: 'concluído', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' },
]

const CABECALHO = ['Nº Ordem', 'Comprador', 'Fornecedor', 'Cód. Forn.', 'Itens', 'Data', 'Valor', 'Status']

/**
 * Listagem de ordens de compra. O documento abre num modal com cabeçalho, abas
 * (Itens, Dados) e edição em painel lateral (OrdemDocumento).
 */
function OrdensCompraListagem() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<OrdemCompra[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [abertura, setAbertura] = useState<AberturaOrdem | null>(null)
  const [lookupState, setLookupState] = useState<{ open: boolean; entity: string; cb?: (id: string, display: string) => void }>({
    open: false,
    entity: '',
  })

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
    void loadData()
  }, [])

  const [searchParams, setSearchParams] = useSearchParams()
  useEffect(() => {
    const openId = searchParams.get('open')
    if (openId) {
      setAbertura({ acao: 'ver', id: openId, base: null })
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const abrir = (acao: 'ver' | 'editar' | 'itens', id: string) => {
    const linha = dbRows.find((row) => row.id === id)
    setAbertura({ acao, id, base: (linha?.rawOrdem as OrdemCompraApi | undefined) ?? null })
  }

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número da OC', placeholder: 'Ex: OC20260001' },
    {
      type: 'lookup', lookupEntity: 'fornecedores', key: 'fornecedor', label: 'Fornecedor', placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => setLookupState({ open: true, entity: 'fornecedores', cb }),
    },
    {
      type: 'lookup', lookupEntity: 'compradores', key: 'comprador', label: 'Comprador', placeholder: 'Buscar comprador...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'compradores', cb }),
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const filtered = useMemo(() => {
    const rows: DataTableRow[] = dbRows.map((oc) => {
      const variant = oc.status === 'Aberto' ? 'warning' : oc.status === 'Concluído' ? 'success' : oc.status === 'Cancelado' ? 'error' : 'info'
      const itensCount = (oc.itens ?? []).filter((i) => (i as { status?: string }).status !== 'cancelado').length
      return {
        id: oc.id,
        cells: [
          { type: 'link', label: oc.codigo, onClick: () => abrir('ver', oc.id) },
          oc.comprador || '—',
          oc.fornecedor,
          oc.fornecedorCodigo || '—',
          { type: 'link', label: `${itensCount} item(ns)`, onClick: () => abrir('itens', oc.id) },
          oc.data,
          oc.valor,
          { type: 'status', label: oc.status, variant },
        ],
      }
    })

    return rows.filter((row) => {
      const oc = dbRows.find((r) => r.id === row.id)
      if (!oc) return false
      if (filters.numero && !oc.codigo.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.comprador) {
        const displays = resolveLookupDisplays('compradores', filters.comprador)
        const comprador = (oc.comprador ?? '').toLowerCase()
        if (!displays.some((d) => comprador.includes(d)) && !comprador.includes(filters.comprador.toLowerCase())) return false
      }
      if (filters.fornecedor) {
        const displays = resolveLookupDisplays('fornecedores', filters.fornecedor)
        const forn = oc.fornecedor.toLowerCase()
        if (!displays.some((d) => forn.includes(d)) && !forn.includes(filters.fornecedor.toLowerCase())) return false
      }
      if (filters.status) {
        const stLower = oc.status.toLowerCase()
        if (filters.status === 'em_andamento') {
          if (!['aberto', 'autorizado', 'enviado'].some((s) => stLower.startsWith(s))) return false
        } else if (filters.status === 'aguardando_nf') {
          if (!['autorizado', 'enviado', 'parcialmente'].some((s) => stLower.startsWith(s))) return false
        } else if (!stLower.startsWith(filters.status.toLowerCase())) {
          return false
        }
      }
      return true
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `abrir` só lê dbRows, já listado
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Ordens de Compra" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Nova OC"
        onPrimary={() => setAbertura({ acao: 'criar' })}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('ordens-de-compra.xlsx', CABECALHO, filtered, 'Ordens de Compra')}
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

      <DataTable
        headers={CABECALHO}
        rows={filtered}
        onEdit={(id) => abrir('editar', id)}
        actions={[
          { icon: IconeOrdensCompra, title: 'Itens da ordem', onClick: (id) => abrir('itens', id) },
          {
            icon: IconePDF,
            title: 'Exportar PDF da OC',
            onClick: (id) => {
              const oc = dbRows.find((row) => row.id === id)
              const tid = toast.loading('Gerando PDF da ordem...')
              void baixarOrdemPdf(id, oc?.codigo)
                .then(() => toast.success('PDF gerado com sucesso.', { id: tid }))
                .catch((err) => toast.error(err instanceof Error ? err.message : 'Falha ao gerar PDF.', { id: tid }))
            },
          },
        ]}
      />

      <OrdemDocumento abertura={abertura} onFechar={() => setAbertura(null)} onAlterado={() => void loadData()} />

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

export default OrdensCompraListagem
